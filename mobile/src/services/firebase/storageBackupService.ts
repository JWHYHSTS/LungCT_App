import { NativeModules } from 'react-native';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';
import { auth, firebaseStorage } from './firebaseConfig';
import { readFileAsBase64, writeBase64ToLocalFile } from '../storage/fileUtil';
import type { CTImageEntity, ExportedPdfEntity } from '../storage/types';

export const FIREBASE_STORAGE_BUCKET = 'lungct1.firebasestorage.app';
export const MAX_CT_IMAGE_BACKUP_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_BACKUP_BYTES = 25 * 1024 * 1024;

interface NativeStorageBridge {
  uploadFileToFirebaseStorage?: (
    localFilePath: string,
    bucket: string,
    objectPath: string,
    contentType: string,
    idToken: string,
  ) => Promise<{ status: number; byteSize: number; objectPath: string }>;
  downloadFileFromFirebaseStorage?: (
    bucket: string,
    objectPath: string,
    subDir: string,
    fileName: string,
    idToken: string,
  ) => Promise<string>;
  deleteFileFromFirebaseStorage?: (
    bucket: string,
    objectPath: string,
    idToken: string,
  ) => Promise<boolean>;
}

function getNativeStorageBridge(): NativeStorageBridge | undefined {
  return (NativeModules.LungCtPipelineModule || NativeModules.LungCtPipeline) as
    NativeStorageBridge | undefined;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_LOOKUP = (() => {
  const table = new Uint8Array(256);
  table.fill(255);
  for (let i = 0; i < B64_CHARS.length; i += 1) {
    table[B64_CHARS.charCodeAt(i)] = i;
  }
  return table;
})();

/**
 * Giải mã Base64 thuần TypeScript sang Uint8Array (tương thích Hermes Android & Node/Jest).
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  if (!clean) return new Uint8Array(0);

  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;

  const byteLen = Math.floor((clean.length * 3) / 4) - padding;
  const out = new Uint8Array(Math.max(0, byteLen));

  let outIdx = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = B64_LOOKUP[clean.charCodeAt(i)];
    const c2 = B64_LOOKUP[clean.charCodeAt(i + 1)];
    const c3 = clean[i + 2] === '=' ? 0 : B64_LOOKUP[clean.charCodeAt(i + 2)];
    const c4 = clean[i + 3] === '=' ? 0 : B64_LOOKUP[clean.charCodeAt(i + 3)];
    if (c1 === 255 || c2 === 255) continue;

    const triple = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;
    if (outIdx < out.length) out[outIdx++] = (triple >> 16) & 0xff;
    if (outIdx < out.length) out[outIdx++] = (triple >> 8) & 0xff;
    if (outIdx < out.length) out[outIdx++] = triple & 0xff;
  }
  return out;
}

/**
 * Mã hóa Uint8Array thuần TypeScript sang chuỗi Base64.
 */
export function uint8ArrayToBase64(bytes: Uint8Array): string {
  if (!bytes || bytes.length === 0) return '';
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const hasB2 = i + 1 < bytes.length;
    const hasB3 = i + 2 < bytes.length;
    const b2 = hasB2 ? bytes[i + 1] : 0;
    const b3 = hasB3 ? bytes[i + 2] : 0;

    const triple = (b1 << 16) | (b2 << 8) | b3;
    chunks.push(
      B64_CHARS[(triple >> 18) & 0x3f] +
        B64_CHARS[(triple >> 12) & 0x3f] +
        (hasB2 ? B64_CHARS[(triple >> 6) & 0x3f] : '=') +
        (hasB3 ? B64_CHARS[triple & 0x3f] : '='),
    );
  }
  return chunks.join('');
}

function sanitizePathSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function buildImageStoragePath(
  ownerId: string,
  caseId: string,
  imageId: string,
  mimeType: 'image/jpeg' | 'image/png',
): string {
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';
  return `doctors/${sanitizePathSegment(ownerId)}/cases/${sanitizePathSegment(caseId)}/images/${sanitizePathSegment(imageId)}.${ext}`;
}

export function buildPdfStoragePath(ownerId: string, caseId: string, pdfId: string): string {
  return `doctors/${sanitizePathSegment(ownerId)}/cases/${sanitizePathSegment(caseId)}/reports/${sanitizePathSegment(pdfId)}.pdf`;
}

export interface CloudBackupUploadResult {
  success: boolean;
  cloudStoragePath?: string;
  byteSize?: number;
  error?: string;
}

export interface CloudBackupRestoreResult {
  success: boolean;
  localUri?: string;
  error?: string;
}

async function getCurrentFirebaseIdToken(): Promise<string | null> {
  try {
    const currentUser = auth?.currentUser;
    if (!currentUser || typeof currentUser.getIdToken !== 'function') {
      return null;
    }
    return await currentUser.getIdToken();
  } catch {
    return null;
  }
}

/**
 * Sao lưu tệp ảnh CT lát cắt 2D lên Firebase Cloud Storage của chính bác sĩ sở hữu.
 * - Trên Android thật: sử dụng native streaming (HttpURLConnection + Firebase ID Token)
 *   để tránh giới hạn Blob/ArrayBuffer của Hermes và tối ưu RAM.
 * - Chỉ phục vụ sao lưu hồ sơ khi trực tuyến; AI & Grad-CAM vẫn 100% On-Device.
 */
export async function uploadCTImageBackup(
  ownerId: string,
  image: CTImageEntity,
): Promise<CloudBackupUploadResult> {
  if (!ownerId || !image.caseId || !image.imageId) {
    return { success: false, error: 'Thiếu thông tin định danh ảnh CT cần sao lưu.' };
  }
  if (!image.localFileRef || image.localFileRef.startsWith('mock://')) {
    return { success: false, error: 'Không có tệp ảnh CT cục bộ hợp lệ để sao lưu.' };
  }

  const storagePath =
    image.cloudStoragePath ||
    buildImageStoragePath(ownerId, image.caseId, image.imageId, image.mimeType);

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.uploadFileToFirebaseStorage) {
      const idToken = await getCurrentFirebaseIdToken();
      if (!idToken) {
        return {
          success: false,
          error: 'Phiên xác thực Firebase chưa sẵn sàng để sao lưu lên Cloud Storage.',
        };
      }
      const res = await nativeBridge.uploadFileToFirebaseStorage(
        image.localFileRef,
        FIREBASE_STORAGE_BUCKET,
        storagePath,
        image.mimeType,
        idToken,
      );
      return {
        success: true,
        cloudStoragePath: storagePath,
        byteSize: Math.round(res?.byteSize || image.byteSize || 0),
      };
    }

    // Fallback cho môi trường Node / Jest unit tests
    const base64 = await readFileAsBase64(image.localFileRef);
    if (!base64) {
      return { success: false, error: 'Không thể đọc tệp ảnh CT cục bộ từ bộ nhớ thiết bị.' };
    }
    const bytes = base64ToUint8Array(base64);
    if (bytes.byteLength === 0) {
      return { success: false, error: 'Tệp ảnh CT rỗng hoặc không giải mã được.' };
    }
    if (bytes.byteLength > MAX_CT_IMAGE_BACKUP_BYTES) {
      return {
        success: false,
        error: 'Dung lượng ảnh CT vượt quá giới hạn 20 MB của Cloud Storage.',
      };
    }

    const storageRef = ref(firebaseStorage, storagePath);
    await uploadBytes(storageRef, bytes, {
      contentType: image.mimeType,
      customMetadata: {
        ownerId,
        caseId: image.caseId,
        imageId: image.imageId,
        sha256: image.sha256 || '',
        originalFileName: image.originalFileName || '',
      },
    });

    return {
      success: true,
      cloudStoragePath: storagePath,
      byteSize: bytes.byteLength,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const friendly = msg.includes('HTTP 403')
      ? 'Chưa được cấp quyền ghi Cloud Storage (403). Vui lòng Publish storage.rules trên Firebase Console.'
      : `Lỗi sao lưu ảnh CT lên Cloud Storage: ${msg}`;
    return { success: false, error: friendly };
  }
}

/**
 * Sao lưu tệp báo cáo PDF đã xuất cục bộ lên Firebase Cloud Storage của chính bác sĩ sở hữu.
 */
export async function uploadPdfReportBackup(
  ownerId: string,
  report: ExportedPdfEntity,
): Promise<CloudBackupUploadResult> {
  if (!ownerId || !report.caseId || !report.id) {
    return { success: false, error: 'Thiếu thông tin định danh báo cáo PDF cần sao lưu.' };
  }
  if (!report.fileUri) {
    return { success: false, error: 'Không có đường dẫn tệp PDF cục bộ để sao lưu.' };
  }

  const storagePath =
    report.cloudStoragePath || buildPdfStoragePath(ownerId, report.caseId, report.id);

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.uploadFileToFirebaseStorage) {
      const idToken = await getCurrentFirebaseIdToken();
      if (!idToken) {
        return {
          success: false,
          error: 'Phiên xác thực Firebase chưa sẵn sàng để sao lưu báo cáo PDF.',
        };
      }
      const res = await nativeBridge.uploadFileToFirebaseStorage(
        report.fileUri,
        FIREBASE_STORAGE_BUCKET,
        storagePath,
        'application/pdf',
        idToken,
      );
      return {
        success: true,
        cloudStoragePath: storagePath,
        byteSize: Math.round(res?.byteSize || 0),
      };
    }

    const base64 = await readFileAsBase64(report.fileUri);
    if (!base64) {
      return { success: false, error: 'Không thể đọc tệp báo cáo PDF từ bộ nhớ thiết bị.' };
    }
    const bytes = base64ToUint8Array(base64);
    if (bytes.byteLength === 0) {
      return { success: false, error: 'Tệp báo cáo PDF rỗng.' };
    }
    if (bytes.byteLength > MAX_PDF_BACKUP_BYTES) {
      return {
        success: false,
        error: 'Dung lượng tệp PDF vượt quá giới hạn 25 MB của Cloud Storage.',
      };
    }

    const storageRef = ref(firebaseStorage, storagePath);
    await uploadBytes(storageRef, bytes, {
      contentType: 'application/pdf',
      customMetadata: {
        ownerId,
        caseId: report.caseId,
        pdfId: report.id,
        fileName: report.fileName,
        language: report.language,
      },
    });

    return {
      success: true,
      cloudStoragePath: storagePath,
      byteSize: bytes.byteLength,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const friendly = msg.includes('HTTP 403')
      ? 'Chưa được cấp quyền ghi Cloud Storage (403). Vui lòng Publish storage.rules trên Firebase Console.'
      : `Lỗi sao lưu báo cáo PDF lên Cloud Storage: ${msg}`;
    return { success: false, error: friendly };
  }
}

/**
 * Tải khôi phục tệp ảnh CT hoặc PDF từ Firebase Cloud Storage về vùng sandbox cục bộ của ứng dụng.
 */
export async function restoreFileFromCloudBackup(
  cloudStoragePath: string,
  subDir: 'restored_ct_images' | 'dicom_reports',
  targetFileName: string,
): Promise<CloudBackupRestoreResult> {
  if (!cloudStoragePath || !targetFileName) {
    return { success: false, error: 'Thiếu đường dẫn Cloud Storage hoặc tên tệp đích.' };
  }

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.downloadFileFromFirebaseStorage) {
      const idToken = await getCurrentFirebaseIdToken();
      if (!idToken) {
        return { success: false, error: 'Phiên xác thực Firebase chưa sẵn sàng để khôi phục tệp.' };
      }
      const localUri = await nativeBridge.downloadFileFromFirebaseStorage(
        FIREBASE_STORAGE_BUCKET,
        cloudStoragePath,
        subDir,
        targetFileName,
        idToken,
      );
      return { success: true, localUri };
    }

    const storageRef = ref(firebaseStorage, cloudStoragePath);
    const arrayBuffer = await getBytes(storageRef);
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.byteLength === 0) {
      return { success: false, error: 'Tệp tải về từ Cloud Storage bị rỗng.' };
    }

    const base64 = uint8ArrayToBase64(bytes);
    const localUri = await writeBase64ToLocalFile(subDir, targetFileName, base64);
    if (!localUri) {
      return {
        success: false,
        error: 'Không thể lưu tệp khôi phục vào bộ nhớ nội bộ thiết bị.',
      };
    }

    return { success: true, localUri };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Không thể khôi phục tệp từ Cloud Storage: ${msg}` };
  }
}

/**
 * Xóa vĩnh viễn tệp sao lưu trên Firebase Cloud Storage (idempotent: 404 / object-not-found vẫn coi là thành công).
 */
export async function deleteCloudBackupFile(
  cloudStoragePath?: string | null,
): Promise<{ success: boolean; error?: string }> {
  if (!cloudStoragePath) {
    return { success: true };
  }

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.deleteFileFromFirebaseStorage) {
      const idToken = await getCurrentFirebaseIdToken();
      if (!idToken) {
        return { success: false, error: 'Phiên xác thực Firebase chưa sẵn sàng để xóa tệp Cloud.' };
      }
      await nativeBridge.deleteFileFromFirebaseStorage(
        FIREBASE_STORAGE_BUCKET,
        cloudStoragePath,
        idToken,
      );
      return { success: true };
    }

    const storageRef = ref(firebaseStorage, cloudStoragePath);
    await deleteObject(storageRef);
    return { success: true };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    if (code === 'storage/object-not-found' || msg.includes('object-not-found')) {
      return { success: true };
    }
    return { success: false, error: `Lỗi xóa tệp sao lưu trên Cloud Storage: ${msg}` };
  }
}
