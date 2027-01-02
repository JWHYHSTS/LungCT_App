import { NativeModules } from 'react-native';
import { deleteObject, getBytes, getMetadata, ref, uploadBytes } from 'firebase/storage';
import { auth, firebaseStorage } from './firebaseConfig';
import {
  getLocalFileMetadata,
  readFileAsBase64,
  writeBase64ToLocalFile,
} from '../storage/fileUtil';
import type { CTImageEntity, ExportedPdfEntity } from '../storage/types';

export const FIREBASE_STORAGE_BUCKET = 'lungct1.firebasestorage.app';
export const MAX_CT_IMAGE_BACKUP_BYTES = 20 * 1024 * 1024;
export const MAX_PDF_BACKUP_BYTES = 25 * 1024 * 1024;
export const EMPTY_STRING_SHA256 =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

interface NativeStorageBridge {
  uploadFileToFirebaseStorage?: (
    localFilePath: string,
    bucket: string,
    objectPath: string,
    contentType: string,
    idToken: string,
  ) => Promise<{ status: number; byteSize: number; sha256?: string; objectPath: string }>;
  getFirebaseStorageObjectMetadata?: (
    bucket: string,
    objectPath: string,
    idToken: string,
  ) => Promise<{ exists: boolean; byteSize: number; contentType?: string; md5Hash?: string }>;
  downloadFileFromFirebaseStorage?: (
    bucket: string,
    objectPath: string,
    subDir: string,
    fileName: string,
    idToken: string,
    expectedSha256: string,
    expectedByteSize: number,
  ) => Promise<string>;
  deleteFileFromFirebaseStorage?: (
    bucket: string,
    objectPath: string,
    idToken: string,
  ) => Promise<boolean>;
}

function getNativeStorageBridge(): NativeStorageBridge | undefined {
  return (NativeModules.LungCtPipelineModule || NativeModules.LungCtPipeline) as
    | NativeStorageBridge
    | undefined;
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

function computeSha256HexSync(bytes: Uint8Array): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(bytes).digest('hex');
  } catch {
    return '';
  }
}

export function isValidNonEmptySha256(hash?: string | null): boolean {
  if (!hash) return false;
  const clean = hash.trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(clean) && clean !== EMPTY_STRING_SHA256;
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
  sha256?: string;
  alreadyExists?: boolean;
  error?: string;
}

export interface CloudBackupRestoreOptions {
  expectedSha256?: string;
  expectedByteSize?: number;
}

export interface CloudBackupRestoreResult {
  success: boolean;
  localUri?: string;
  byteSize?: number;
  sha256?: string;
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

function isLikelyPermissionOrNoOverwriteError(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'storage/unauthorized' ||
    msg.includes('HTTP 403') ||
    msg.includes('HTTP 412') ||
    msg.toLowerCase().includes('permission denied')
  );
}

/**
 * Kiểm tra đối tượng đã tồn tại sẵn trên Cloud Storage hay chưa (xử lý khi rules chặn ghi đè
 * đối với tệp đã tải lên thành công ở phiên trước nhưng app chưa kịp lưu trạng thái).
 */
async function verifyAlreadyUploadedObject(
  storagePath: string,
  expectedLocalByteSize: number,
  idToken?: string | null,
): Promise<{ exists: boolean; byteSize: number }> {
  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.getFirebaseStorageObjectMetadata && idToken) {
      const meta = await nativeBridge.getFirebaseStorageObjectMetadata(
        FIREBASE_STORAGE_BUCKET,
        storagePath,
        idToken,
      );
      if (meta?.exists && meta.byteSize > 0) {
        if (expectedLocalByteSize <= 0 || Math.round(meta.byteSize) === expectedLocalByteSize) {
          return { exists: true, byteSize: Math.round(meta.byteSize) };
        }
      }
      return { exists: false, byteSize: 0 };
    }

    const storageRef = ref(firebaseStorage, storagePath);
    const meta = await getMetadata(storageRef);
    const remoteSize = typeof meta?.size === 'number' ? meta.size : 0;
    if (remoteSize > 0 && (expectedLocalByteSize <= 0 || remoteSize === expectedLocalByteSize)) {
      return { exists: true, byteSize: remoteSize };
    }
  } catch {
    // 404 hoặc bị khóa tài khoản (403 khi đọc metadata) -> coi như không hợp lệ
  }
  return { exists: false, byteSize: 0 };
}

/**
 * Sao lưu tệp ảnh CT lát cắt 2D lên Firebase Cloud Storage của chính bác sĩ sở hữu.
 * Không gửi originalFileName lên customMetadata để tránh rò rỉ PHI.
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

  let localByteSize = image.byteSize || 0;
  let localSha256 = isValidNonEmptySha256(image.sha256) ? image.sha256 : '';
  let cachedIdToken: string | null = null;

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.uploadFileToFirebaseStorage) {
      cachedIdToken = await getCurrentFirebaseIdToken();
      if (!cachedIdToken) {
        return {
          success: false,
          error: 'Phiên xác thực Firebase chưa sẵn sàng để sao lưu lên Cloud Storage.',
        };
      }
      if (localByteSize <= 0 || !localSha256) {
        const meta = await getLocalFileMetadata(image.localFileRef);
        if (meta.exists) {
          localByteSize = meta.byteSize;
          localSha256 = meta.sha256;
        }
      }
      if (localByteSize > MAX_CT_IMAGE_BACKUP_BYTES) {
        return {
          success: false,
          error: 'Dung lượng ảnh CT vượt quá giới hạn 20 MB của Cloud Storage.',
        };
      }
      const res = await nativeBridge.uploadFileToFirebaseStorage(
        image.localFileRef,
        FIREBASE_STORAGE_BUCKET,
        storagePath,
        image.mimeType,
        cachedIdToken,
      );
      return {
        success: true,
        cloudStoragePath: storagePath,
        byteSize: Math.round(res?.byteSize || localByteSize),
        sha256: res?.sha256 || localSha256 || undefined,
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

    localByteSize = bytes.byteLength;
    localSha256 = computeSha256HexSync(bytes) || localSha256;

    const storageRef = ref(firebaseStorage, storagePath);
    await uploadBytes(storageRef, bytes, {
      contentType: image.mimeType,
      customMetadata: {
        ownerId,
        caseId: image.caseId,
        imageId: image.imageId,
        sha256: localSha256,
      },
    });

    return {
      success: true,
      cloudStoragePath: storagePath,
      byteSize: bytes.byteLength,
      sha256: localSha256 || undefined,
    };
  } catch (err: unknown) {
    // Xử lý an toàn lỗi 403 do rules chặn ghi đè khi tệp đã tải lên ở phiên trước
    if (isLikelyPermissionOrNoOverwriteError(err)) {
      const existing = await verifyAlreadyUploadedObject(
        storagePath,
        localByteSize,
        cachedIdToken,
      );
      if (existing.exists) {
        return {
          success: true,
          cloudStoragePath: storagePath,
          byteSize: existing.byteSize || localByteSize,
          sha256: localSha256 || undefined,
          alreadyExists: true,
        };
      }
    }

    const msg = err instanceof Error ? err.message : String(err);
    const friendly = msg.includes('HTTP 403')
      ? 'Không có quyền ghi Cloud Storage (403). Kiểm tra trạng thái tài khoản hoặc storage.rules.'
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

  let localByteSize = report.byteSize || 0;
  let localSha256 = isValidNonEmptySha256(report.sha256) ? report.sha256! : '';
  let cachedIdToken: string | null = null;

  try {
    const nativeBridge = getNativeStorageBridge();
    if (nativeBridge?.uploadFileToFirebaseStorage) {
      cachedIdToken = await getCurrentFirebaseIdToken();
      if (!cachedIdToken) {
        return {
          success: false,
          error: 'Phiên xác thực Firebase chưa sẵn sàng để sao lưu báo cáo PDF.',
        };
      }
      if (localByteSize <= 0 || !localSha256) {
        const meta = await getLocalFileMetadata(report.fileUri);
        if (meta.exists) {
          localByteSize = meta.byteSize;
          localSha256 = meta.sha256;
        }
      }
      if (localByteSize > MAX_PDF_BACKUP_BYTES) {
        return {
          success: false,
          error: 'Dung lượng tệp PDF vượt quá giới hạn 25 MB của Cloud Storage.',
        };
      }
      const res = await nativeBridge.uploadFileToFirebaseStorage(
        report.fileUri,
        FIREBASE_STORAGE_BUCKET,
        storagePath,
        'application/pdf',
        cachedIdToken,
      );
      return {
        success: true,
        cloudStoragePath: storagePath,
        byteSize: Math.round(res?.byteSize || localByteSize),
        sha256: res?.sha256 || localSha256 || undefined,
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

    localByteSize = bytes.byteLength;
    localSha256 = computeSha256HexSync(bytes) || localSha256;

    const storageRef = ref(firebaseStorage, storagePath);
    await uploadBytes(storageRef, bytes, {
      contentType: 'application/pdf',
      customMetadata: {
        ownerId,
        caseId: report.caseId,
        pdfId: report.id,
        language: report.language,
        sha256: localSha256,
      },
    });

    return {
      success: true,
      cloudStoragePath: storagePath,
      byteSize: bytes.byteLength,
      sha256: localSha256 || undefined,
    };
  } catch (err: unknown) {
    if (isLikelyPermissionOrNoOverwriteError(err)) {
      const existing = await verifyAlreadyUploadedObject(
        storagePath,
        localByteSize,
        cachedIdToken,
      );
      if (existing.exists) {
        return {
          success: true,
          cloudStoragePath: storagePath,
          byteSize: existing.byteSize || localByteSize,
          sha256: localSha256 || undefined,
          alreadyExists: true,
        };
      }
    }

    const msg = err instanceof Error ? err.message : String(err);
    const friendly = msg.includes('HTTP 403')
      ? 'Không có quyền ghi Cloud Storage (403). Kiểm tra trạng thái tài khoản hoặc storage.rules.'
      : `Lỗi sao lưu báo cáo PDF lên Cloud Storage: ${msg}`;
    return { success: false, error: friendly };
  }
}

/**
 * Tải khôi phục tệp ảnh CT hoặc PDF từ Firebase Cloud Storage về vùng sandbox cục bộ của ứng dụng.
 * Đối chiếu toàn vẹn bằng SHA-256 (hoặc byteSize với bản sao lưu cũ) trước khi chấp nhận tệp.
 */
export async function restoreFileFromCloudBackup(
  cloudStoragePath: string,
  subDir: 'restored_ct_images' | 'dicom_reports',
  targetFileName: string,
  options?: CloudBackupRestoreOptions,
): Promise<CloudBackupRestoreResult> {
  if (!cloudStoragePath || !targetFileName) {
    return { success: false, error: 'Thiếu đường dẫn Cloud Storage hoặc tên tệp đích.' };
  }

  const rawExpectedSha = (options?.expectedSha256 || '').trim().toLowerCase();
  const rawExpectedSize =
    typeof options?.expectedByteSize === 'number' && options.expectedByteSize > 0
      ? Math.round(options.expectedByteSize)
      : 0;
  // Một số bản sao lưu cũ từ v1.0.25 có sha256 của chuỗi rỗng + byteSize mặc định 1024 -> coi như chưa có thông tin đối chiếu
  const isLegacyV25Default = rawExpectedSha === EMPTY_STRING_SHA256 && rawExpectedSize === 1024;
  const expectedSha256 = isValidNonEmptySha256(rawExpectedSha) ? rawExpectedSha : '';
  const expectedByteSize = isLegacyV25Default ? 0 : rawExpectedSize;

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
        expectedSha256,
        expectedByteSize,
      );
      const localMeta = await getLocalFileMetadata(localUri);
      return {
        success: true,
        localUri,
        byteSize: localMeta.exists ? localMeta.byteSize : undefined,
        sha256: localMeta.sha256 || undefined,
      };
    }

    const storageRef = ref(firebaseStorage, cloudStoragePath);
    const arrayBuffer = await getBytes(storageRef);
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.byteLength === 0) {
      return { success: false, error: 'Tệp tải về từ Cloud Storage bị rỗng.' };
    }

    const actualSha256 = computeSha256HexSync(bytes);

    // Đối chiếu toàn vẹn trước khi ghi xuống tệp đích
    if (expectedSha256) {
      if (actualSha256 && actualSha256 !== expectedSha256) {
        return {
          success: false,
          error: 'Mã băm SHA-256 của tệp khôi phục không khớp dữ liệu gốc.',
        };
      }
    } else if (expectedByteSize > 0 && bytes.byteLength !== expectedByteSize) {
      return {
        success: false,
        error: `Dung lượng tệp khôi phục không khớp (${bytes.byteLength} != ${expectedByteSize} bytes).`,
      };
    }

    const base64 = uint8ArrayToBase64(bytes);
    const localUri = await writeBase64ToLocalFile(subDir, targetFileName, base64);
    if (!localUri) {
      return {
        success: false,
        error: 'Không thể lưu tệp khôi phục vào bộ nhớ nội bộ thiết bị.',
      };
    }

    return {
      success: true,
      localUri,
      byteSize: bytes.byteLength,
      sha256: actualSha256 || undefined,
    };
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
