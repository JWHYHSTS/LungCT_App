import { deleteObject, getBytes, uploadBytes } from 'firebase/storage';
import {
  base64ToUint8Array,
  buildImageStoragePath,
  buildPdfStoragePath,
  deleteCloudBackupFile,
  restoreFileFromCloudBackup,
  uint8ArrayToBase64,
  uploadCTImageBackup,
  uploadPdfReportBackup,
} from '../storageBackupService';
import * as fileUtil from '../../storage/fileUtil';
import type { CTImageEntity, ExportedPdfEntity } from '../../storage/types';

jest.mock('firebase/storage', () => ({
  ref: jest.fn((_storage, path: string) => ({ fullPath: path })),
  uploadBytes: jest.fn(),
  getBytes: jest.fn(),
  deleteObject: jest.fn(),
}));

jest.mock('../firebaseConfig', () => ({
  firebaseStorage: {},
  firestore: {},
  auth: {},
}));

describe('Firebase Cloud Storage Backup Service (Blaze)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('1. Pure-TS Base64 encode/decode round-trip chính xác mọi độ dài byte', () => {
    const original = new Uint8Array([0, 1, 2, 127, 128, 254, 255, 65, 66, 67]);
    const b64 = uint8ArrayToBase64(original);
    const decoded = base64ToUint8Array(b64);
    expect(Array.from(decoded)).toEqual(Array.from(original));
  });

  test('2. Sinh đường dẫn Cloud Storage cô lập chặt theo UID bác sĩ', () => {
    expect(buildImageStoragePath('doc-1', 'case-9', 'img-3', 'image/png')).toBe(
      'doctors/doc-1/cases/case-9/images/img-3.png',
    );
    expect(buildPdfStoragePath('doc-1', 'case-9', 'pdf-7')).toBe(
      'doctors/doc-1/cases/case-9/reports/pdf-7.pdf',
    );
  });

  test('3. Sao lưu ảnh CT hợp lệ lên Firebase Cloud Storage đúng MIME type và metadata', async () => {
    const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    jest.spyOn(fileUtil, 'readFileAsBase64').mockResolvedValueOnce(uint8ArrayToBase64(sampleBytes));
    (uploadBytes as jest.Mock).mockResolvedValueOnce({ metadata: { fullPath: 'ok' } });

    const img: CTImageEntity = {
      imageId: 'img-101',
      caseId: 'case-1',
      ownerId: 'doc-uid-1',
      imageVersion: 1,
      orderIndex: 1,
      source: 'LIBRARY',
      mimeType: 'image/png',
      width: 512,
      height: 512,
      byteSize: 8,
      sha256: 'abc123',
      localFileRef: '/sandbox/img-101.png',
      originalFileName: 'slice1.png',
      state: 'ACTIVE',
      createdAt: '2026-12-29T00:00:00.000Z',
    };

    const res = await uploadCTImageBackup('doc-uid-1', img);
    expect(res.success).toBe(true);
    expect(res.cloudStoragePath).toBe('doctors/doc-uid-1/cases/case-1/images/img-101.png');
    expect(res.byteSize).toBe(8);
    expect(uploadBytes).toHaveBeenCalledTimes(1);
    const uploadMeta = (uploadBytes as jest.Mock).mock.calls[0][2];
    expect(uploadMeta.contentType).toBe('image/png');
    expect(uploadMeta.customMetadata.ownerId).toBe('doc-uid-1');
  });

  test('4. Sao lưu báo cáo PDF thành công lên Cloud Storage', async () => {
    const pdfBytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]); // %PDF-1.4
    jest.spyOn(fileUtil, 'readFileAsBase64').mockResolvedValueOnce(uint8ArrayToBase64(pdfBytes));
    (uploadBytes as jest.Mock).mockResolvedValueOnce({});

    const report: ExportedPdfEntity = {
      id: 'pdf-1',
      caseId: 'case-1',
      ownerId: 'doc-uid-1',
      fileName: 'BaoCao_CA-01.pdf',
      fileUri: 'file:///sandbox/dicom_reports/BaoCao_CA-01.pdf',
      createdAt: '2026-12-29',
      fileSize: '1.2 MB',
      language: 'vi',
      hasGradCam: true,
    };

    const res = await uploadPdfReportBackup('doc-uid-1', report);
    expect(res.success).toBe(true);
    expect(res.cloudStoragePath).toBe('doctors/doc-uid-1/cases/case-1/reports/pdf-1.pdf');
    expect((uploadBytes as jest.Mock).mock.calls[0][2].contentType).toBe('application/pdf');
  });

  test('5. Khôi phục tệp từ Cloud Storage về sandbox cục bộ', async () => {
    const sample = new Uint8Array([1, 2, 3, 4, 5]);
    (getBytes as jest.Mock).mockResolvedValueOnce(sample.buffer);
    jest
      .spyOn(fileUtil, 'writeBase64ToLocalFile')
      .mockResolvedValueOnce('file:///sandbox/restored_ct_images/img-1.png');

    const res = await restoreFileFromCloudBackup(
      'doctors/doc-1/cases/case-1/images/img-1.png',
      'restored_ct_images',
      'img-1.png',
    );
    expect(res.success).toBe(true);
    expect(res.localUri).toBe('file:///sandbox/restored_ct_images/img-1.png');
  });

  test('6. Xóa tệp trên Cloud Storage idempotent khi tệp không tồn tại (storage/object-not-found)', async () => {
    (deleteObject as jest.Mock).mockRejectedValueOnce({ code: 'storage/object-not-found' });
    const res = await deleteCloudBackupFile('doctors/doc-1/cases/case-1/images/missing.png');
    expect(res.success).toBe(true);
  });
});
