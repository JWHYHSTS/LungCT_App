import { NativeModules } from 'react-native';

const PipelineModule = NativeModules.LungCtPipelineModule || NativeModules.LungCtPipeline;

/**
 * Tiện ích xóa tệp an toàn trong bộ nhớ thiết bị Android.
 * - Gọi Native Module LungCtPipelineModule.deleteLocalFile (C++/Java File.delete)
 * - Tự động bỏ qua lỗi và không bao giờ ném Exception gây gián đoạn UI.
 */
export async function deletePhysicalFile(filePath?: string | null): Promise<boolean> {
  if (!filePath) return false;
  try {
    if (PipelineModule?.deleteLocalFile) {
      return await PipelineModule.deleteLocalFile(filePath);
    }
  } catch (err) {
    console.warn('[deletePhysicalFile] Không thể xóa tệp vật lý:', err);
  }
  return false;
}

/**
 * Đọc tệp cục bộ sang chuỗi Base64 qua Native Module (hoặc Node fs trong môi trường test).
 * Phục vụ nhúng ảnh trực tiếp vào HTML xuất báo cáo PDF để WebView không bị chặn bởi file:// scheme.
 */
export async function readFileAsBase64(filePath?: string | null): Promise<string> {
  if (!filePath) return '';
  try {
    if (PipelineModule?.readFileAsBase64) {
      return await PipelineModule.readFileAsBase64(filePath);
    }
    // Fallback cho môi trường Node / Jest testing
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs');
      const cleanPath = filePath.startsWith('file://') ? filePath.substring(7) : filePath;
      if (fs.existsSync(cleanPath)) {
        return fs.readFileSync(cleanPath).toString('base64');
      }
    } catch {
      // ignore
    }
  } catch (err) {
    console.warn('[readFileAsBase64] Không thể đọc tệp sang Base64:', err);
  }
  return '';
}

/**
 * Sao chép tệp PDF từ cache tạm thời sang vùng lưu trữ vĩnh viễn (dicom_reports)
 */
export async function persistPdfFile(cacheUri: string, targetFileName: string): Promise<string> {
  if (!cacheUri) return '';
  try {
    if (PipelineModule?.persistPdfFile) {
      return await PipelineModule.persistPdfFile(cacheUri, targetFileName);
    }
  } catch (err) {
    console.warn('[persistPdfFile] Không thể lưu tệp PDF vào dicom_reports:', err);
  }
  return cacheUri;
}

/**
 * Kiểm tra tệp cục bộ có tồn tại trên thiết bị hay không (hỗ trợ cả Android native và Node/Jest).
 */
export async function localFileExists(filePath?: string | null): Promise<boolean> {
  if (!filePath) return false;
  try {
    if (PipelineModule?.fileExists) {
      return Boolean(await PipelineModule.fileExists(filePath));
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs');
      const cleanPath = filePath.startsWith('file://') ? filePath.substring(7) : filePath;
      return fs.existsSync(cleanPath) && fs.statSync(cleanPath).size > 0;
    } catch {
      return false;
    }
  } catch {
    return false;
  }
}

export interface LocalFileMetadata {
  exists: boolean;
  byteSize: number;
  sha256: string;
}

/**
 * Đọc dung lượng thật (byteSize) và mã băm SHA-256 của tệp cục bộ qua Native Kotlin hoặc Node fs.
 */
export async function getLocalFileMetadata(filePath?: string | null): Promise<LocalFileMetadata> {
  if (!filePath) return { exists: false, byteSize: 0, sha256: '' };
  try {
    if (PipelineModule?.getLocalFileMetadata) {
      const meta = await PipelineModule.getLocalFileMetadata(filePath);
      return {
        exists: Boolean(meta?.exists),
        byteSize: typeof meta?.byteSize === 'number' ? Math.round(meta.byteSize) : 0,
        sha256: typeof meta?.sha256 === 'string' ? meta.sha256 : '',
      };
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const crypto = require('crypto');
      const cleanPath = filePath.startsWith('file://') ? filePath.substring(7) : filePath;
      if (fs.existsSync(cleanPath)) {
        const stat = fs.statSync(cleanPath);
        const buf = fs.readFileSync(cleanPath);
        const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
        return { exists: stat.size > 0, byteSize: stat.size, sha256 };
      }
    } catch {
      // ignore in environments without fs/crypto
    }
  } catch (err) {
    console.warn('[getLocalFileMetadata] Lỗi đọc metadata tệp:', err);
  }
  return { exists: false, byteSize: 0, sha256: '' };
}

/**
 * Định dạng dung lượng byte thật thành chuỗi hiển thị gọn (B / KB / MB).
 */
export function formatByteSize(byteSize: number): string {
  if (!Number.isFinite(byteSize) || byteSize <= 0) {
    return '0 KB';
  }
  if (byteSize < 1024) {
    return `${Math.round(byteSize)} B`;
  }
  const kb = byteSize / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Ghi tệp khôi phục từ chuỗi Base64 (tải từ Firebase Cloud Storage) vào vùng sandbox nội bộ ứng dụng.
 */
export async function writeBase64ToLocalFile(
  subDir: string,
  fileName: string,
  base64Data: string,
): Promise<string> {
  if (!fileName || !base64Data) return '';
  try {
    if (PipelineModule?.writeBase64ToLocalFile) {
      return await PipelineModule.writeBase64ToLocalFile(subDir, fileName, base64Data);
    }
  } catch (err) {
    console.warn('[writeBase64ToLocalFile] Lỗi ghi tệp khôi phục:', err);
  }
  return '';
}
