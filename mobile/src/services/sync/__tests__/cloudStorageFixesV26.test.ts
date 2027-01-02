import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import * as Print from 'expo-print';
import { deleteDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { getBytes, getMetadata, uploadBytes } from 'firebase/storage';
import { localStorageService } from '../../storage';
import { PatientRepository } from '../../storage/patientRepository';
import { CaseRepository } from '../../storage/caseRepository';
import { wipeLocalDeviceDataForUser } from '../../firebase/accountDeletionService';
import { SyncEngine } from '../syncEngine';
import { PdfReportService } from '../../pdf/pdfReportService';
import {
  restoreFileFromCloudBackup,
  uint8ArrayToBase64,
  uploadCTImageBackup,
} from '../../firebase/storageBackupService';
import * as storageBackupService from '../../firebase/storageBackupService';
import * as fileUtil from '../../storage/fileUtil';
import viLocale from '../../../i18n/vi.json';
import enLocale from '../../../i18n/en.json';

const memoryStore: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => memoryStore[key] || null),
  setItem: jest.fn(async (key: string, value: string) => {
    memoryStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete memoryStore[key];
  }),
  multiRemove: jest.fn(async (keys: string[]) => {
    keys.forEach((k) => delete memoryStore[k]);
  }),
  clear: jest.fn(async () => {
    Object.keys(memoryStore).forEach((k) => delete memoryStore[k]);
  }),
}));

jest.mock('expo-network', () => ({
  NetworkStateType: {
    NONE: 'NONE',
    UNKNOWN: 'UNKNOWN',
    CELLULAR: 'CELLULAR',
    WIFI: 'WIFI',
  },
  getNetworkStateAsync: jest.fn(async () => ({
    isConnected: true,
    isInternetReachable: true,
    type: 'WIFI',
  })),
}));

jest.mock('expo-print', () => ({
  printToFileAsync: jest.fn(),
  printAsync: jest.fn(),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, name) => ({ path: name })),
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  query: jest.fn((colRef) => colRef),
  where: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(),
}));

jest.mock('firebase/storage', () => ({
  ref: jest.fn((_storage, p: string) => ({ fullPath: p })),
  uploadBytes: jest.fn(),
  getBytes: jest.fn(),
  getMetadata: jest.fn(),
  deleteObject: jest.fn(),
}));

jest.mock('../../firebase/firebaseConfig', () => ({
  firestore: {},
  firebaseStorage: {},
  auth: {},
}));

const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

describe('v1.0.26 Cloud Storage Regression Suite (8 Bugs TDD)', () => {
  const OWNER = 'doc-v26-uid-001';

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    (PatientRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (CaseRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (setDoc as jest.Mock).mockResolvedValue(undefined);
    (updateDoc as jest.Mock).mockResolvedValue(undefined);
    (deleteDoc as jest.Mock).mockResolvedValue(undefined);
    (getDocs as jest.Mock).mockResolvedValue({ docs: [] });
  });

  test('Lỗi 1: wipeLocalDeviceDataForUser chỉ xóa dữ liệu máy, KHÔNG tạo tombstone và KHÔNG xóa cloud khi đăng nhập lại', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L1',
      fullName: 'Bệnh nhân Lỗi 1',
      dob: '01/01/1980',
      gender: 'Nam',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    const img = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/l1.png',
    });
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      img.imageId,
      `doctors/${OWNER}/cases/${c.id}/images/${img.imageId}.png`,
      '2026-12-29T00:00:00.000Z',
    );

    const delCloudSpy = jest
      .spyOn(storageBackupService, 'deleteCloudBackupFile')
      .mockResolvedValue({ success: true });

    await wipeLocalDeviceDataForUser(OWNER, true);

    expect(await localStorageService.getPendingTombstones(OWNER)).toHaveLength(0);

    await SyncEngine.syncAll(OWNER, true);
    expect(deleteDoc).not.toHaveBeenCalled();
    expect(delCloudSpy).not.toHaveBeenCalled();
  });

  test('Lỗi 2: Sửa ca trên máy chưa tải được ảnh KHÔNG được ghi đè mất cloudImages, cloudReports, imageCount và aiSummary trên Firestore', async () => {
    jest
      .spyOn(storageBackupService, 'restoreFileFromCloudBackup')
      .mockResolvedValue({ success: false, error: 'Network error' });

    const remoteCloudImages = [
      {
        imageId: 'img-remote-1',
        imageVersion: 1,
        orderIndex: 1,
        source: 'LIBRARY',
        mimeType: 'image/png',
        width: 512,
        height: 512,
        byteSize: 4096,
        sha256: 'a'.repeat(64),
        cloudStoragePath: `doctors/${OWNER}/cases/case-l2/images/img-remote-1.png`,
        cloudBackedUpAt: '2026-12-29T00:00:00.000Z',
        createdAt: '2026-12-29T00:00:00.000Z',
      },
    ];
    const remoteCloudReports = [
      {
        id: 'pdf-remote-1',
        fileName: 'BaoCao_CT_CA-L2_vi_20261229.pdf',
        fileSize: '420 KB',
        language: 'vi',
        hasGradCam: true,
        createdAt: '29/12/2026 10:00',
        cloudStoragePath: `doctors/${OWNER}/cases/case-l2/reports/pdf-remote-1.pdf`,
        cloudBackedUpAt: '2026-12-29T00:00:00.000Z',
      },
    ];
    const remoteAiSummary = {
      analyzedCount: 1,
      labelCounts: { benign: 0, malignant: 1, normal: 0 },
      latestLabel: 'MALIGNANT',
      latestScores: [0.05, 0.92, 0.03],
      latestDurationMs: 1800,
      modelVersion: 'Adaptive_ViT_FP32_v1',
    };

    // Máy 2 Pull ca về nhưng tải tệp thất bại
    (getDocs as jest.Mock)
      .mockResolvedValueOnce({ docs: [] }) // patients
      .mockResolvedValueOnce({
        docs: [
          {
            id: 'case-l2',
            data: () => ({
              caseId: 'case-l2',
              caseCode: 'CA-2026-000099',
              patientId: 'pat-l2',
              scanDate: '2026-12-29',
              status: 'COMPLETED',
              revision: 2,
              imageCount: 1,
              cloudImages: remoteCloudImages,
              cloudReports: remoteCloudReports,
              aiSummary: remoteAiSummary,
            }),
          },
        ],
      })
      .mockResolvedValueOnce({ docs: [] }); // feedbacks

    await SyncEngine.syncAll(OWNER, true);

    // Bác sĩ sửa nhận xét trên máy 2 rồi đồng bộ lại
    await localStorageService.updateCaseNotes(OWNER, 'case-l2', {
      doctorComment: 'Nhận xét bổ sung trên máy thứ 2',
    });

    (setDoc as jest.Mock).mockClear();
    (getDocs as jest.Mock).mockResolvedValue({ docs: [] });
    await SyncEngine.syncAll(OWNER, true);

    expect(setDoc).toHaveBeenCalled();
    const casePayload = (setDoc as jest.Mock).mock.calls[0][1];
    expect(casePayload.imageCount).toBe(1);
    expect(casePayload.cloudImages).toHaveLength(1);
    expect(casePayload.cloudImages[0].imageId).toBe('img-remote-1');
    expect(casePayload.cloudReports).toHaveLength(1);
    expect(casePayload.cloudReports[0].id).toBe('pdf-remote-1');
    expect(casePayload.aiSummary.analyzedCount).toBe(1);
    expect(casePayload.aiSummary.latestLabel).toBe('MALIGNANT');
  });

  test('Lỗi 3: Xuất PDF hai lần tạo hai tên tệp khác nhau và tính dung lượng từ tệp thật (không cứng 1.2 MB)', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const os = require('os');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const path = require('path');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lungct-pdf-'));
    const f1 = path.join(tmpDir, 'out1.pdf');
    const f2 = path.join(tmpDir, 'out2.pdf');
    fs.writeFileSync(f1, new Uint8Array(150 * 1024).fill(0x25)); // ~150 KB
    fs.writeFileSync(f2, new Uint8Array(280 * 1024).fill(0x25)); // ~280 KB

    (Print.printToFileAsync as jest.Mock)
      .mockResolvedValueOnce({ uri: `file://${f1}` })
      .mockResolvedValueOnce({ uri: `file://${f2}` });

    const data = {
      caseCode: 'CA-2026-000010',
      patientName: 'Nguyễn Văn C',
      patientId: 'BN-010',
      patientDob: '01/01/1970',
      patientGender: 'Nam',
      captureDate: '29/12/2026',
      doctorName: 'BS Đăng',
      hospitalName: 'BV Demo',
      departmentName: 'CĐHA',
      notes: '',
      conclusion: '',
      aiPrediction: {
        predictedClass: 'Benign' as const,
        confidence: 0.9,
        scores: { benign: 0.9, malignant: 0.05, normal: 0.05 },
        latencyMs: 1200,
        modelName: 'Adaptive AACNN-ViT',
      },
      slices: [],
      language: 'vi' as const,
      includeGradCam: false,
    };

    const r1 = await PdfReportService.exportCasePdf(data);
    const r2 = await PdfReportService.exportCasePdf(data);

    expect(r1.fileName).not.toBe(r2.fileName);
    expect(r1.fileSize).not.toBe('1.2 MB');
    expect(r1.fileSize).toContain('KB');
    expect(r2.fileSize).not.toBe('1.2 MB');

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('Lỗi 4a, 4b, 4c: Xóa ảnh CT, xóa PDF khi offline và tombstone xóa Storage lỗi đều được xếp hàng và thử lại đến khi xong', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L4',
      fullName: 'Bệnh nhân Lỗi 4',
      dob: '01/01/1975',
      gender: 'Nữ',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    const img = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/l4_img.png',
    });
    const imgCloudPath = `doctors/${OWNER}/cases/${c.id}/images/${img.imageId}.png`;
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      img.imageId,
      imgCloudPath,
      '2026-12-29T00:00:00.000Z',
    );

    const pdfCloudPath = `doctors/${OWNER}/cases/${c.id}/reports/pdf-l4.pdf`;
    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-l4',
      caseId: c.id,
      ownerId: OWNER,
      fileName: 'BaoCao_L4.pdf',
      fileUri: '/sandbox/BaoCao_L4.pdf',
      createdAt: '29/12/2026',
      fileSize: '200 KB',
      language: 'vi',
      hasGradCam: false,
      cloudStoragePath: pdfCloudPath,
      cloudBackupState: 'synced',
    });

    // 4a & 4b: Xóa ảnh & xóa PDF khi đang offline
    await localStorageService.removeCTImage(OWNER, img.imageId);
    await localStorageService.deleteExportedPdf(OWNER, 'pdf-l4');

    // 4c: Tạo ca thứ 2, xóa vĩnh viễn tạo tombstone, giả lập lần 1 xóa Storage thất bại
    const c2 = await CaseRepository.createCase(OWNER, p);
    const img2 = await CaseRepository.attachCTImage(OWNER, c2.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/l4_img2.png',
    });
    const img2CloudPath = `doctors/${OWNER}/cases/${c2.id}/images/${img2.imageId}.png`;
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      img2.imageId,
      img2CloudPath,
      '2026-12-29T00:00:00.000Z',
    );
    await localStorageService.hardDeleteCase(OWNER, c2.id);

    const delSpy = jest
      .spyOn(storageBackupService, 'deleteCloudBackupFile')
      .mockImplementation(async (pPath) => {
        if (pPath === img2CloudPath) {
          return { success: false, error: 'Temporary network error' };
        }
        return { success: true };
      });

    // Sync lần 1: ảnh 1 và PDF 1 phải được gửi xóa; tombstone ca 2 CHƯA được đánh dấu xong vì Storage lỗi
    await SyncEngine.syncAll(OWNER, true);
    expect(delSpy).toHaveBeenCalledWith(imgCloudPath);
    expect(delSpy).toHaveBeenCalledWith(pdfCloudPath);
    expect(delSpy).toHaveBeenCalledWith(img2CloudPath);

    // Sync lần 2 (mạng ổn định lại): img2CloudPath phải được thử xóa lại!
    delSpy.mockClear();
    delSpy.mockResolvedValue({ success: true });
    await SyncEngine.syncAll(OWNER, true);
    expect(delSpy).toHaveBeenCalledWith(img2CloudPath);
  });

  test('Lỗi 5: attachCTImage không dùng SHA-256 chuỗi rỗng; khôi phục phát hiện sai SHA-256 / byteSize và từ chối ghi tệp hỏng', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L5',
      fullName: 'Bệnh nhân Lỗi 5',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    const img = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/nonexistent/sample.png',
    });

    expect(img.sha256).not.toBe(EMPTY_SHA256);

    // Giả lập tải tệp bị cắt dở / sai hash
    const corruptBytes = new Uint8Array([1, 2, 3]);
    (getBytes as jest.Mock).mockResolvedValueOnce(corruptBytes.buffer);
    const writeSpy = jest.spyOn(fileUtil, 'writeBase64ToLocalFile');

    const res = await restoreFileFromCloudBackup(
      `doctors/${OWNER}/cases/${c.id}/images/img1.png`,
      'restored_ct_images',
      'img1.png',
      { expectedSha256: 'f'.repeat(64), expectedByteSize: 100 },
    );

    expect(res.success).toBe(false);
    expect(writeSpy).not.toHaveBeenCalled();
  });

  test('Lỗi 6: Mặc định không tự tải lên Cloud Storage khi chưa hỏi ý kiến bác sĩ và tôn trọng chế độ chỉ Wi-Fi', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L6',
      fullName: 'Bệnh nhân Lỗi 6',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/l6.png',
    });

    jest.spyOn(fileUtil, 'localFileExists').mockResolvedValue(true);
    const upImgSpy = jest
      .spyOn(storageBackupService, 'uploadCTImageBackup')
      .mockResolvedValue({ success: true, cloudStoragePath: 'doctors/x/img.png' });

    // 1. Chưa bật sao lưu -> SyncEngine KHÔNG tải ảnh lên
    await SyncEngine.syncAll(OWNER, true);
    expect(upImgSpy).not.toHaveBeenCalled();

    // 2. Bật sao lưu nhưng wifiOnly=true và mạng là CELLULAR -> KHÔNG tải lên
    await AsyncStorage.setItem(
      `@lungct/cloud_backup_pref_${OWNER}`,
      JSON.stringify({
        prompted: true,
        enabled: true,
        wifiOnly: true,
        updatedAt: '2026-12-29T00:00:00.000Z',
      }),
    );
    (Network.getNetworkStateAsync as jest.Mock).mockResolvedValueOnce({
      isConnected: true,
      isInternetReachable: true,
      type: 'CELLULAR',
    });

    await SyncEngine.syncAll(OWNER, true);
    expect(upImgSpy).not.toHaveBeenCalled();
  });

  test('Lỗi 7: Khi upload bị 403 do tệp đã tồn tại (rules chặn ghi đè), app kiểm tra metadata và ghi nhận đã đồng bộ thay vì lỗi mãi', async () => {
    const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    jest.spyOn(fileUtil, 'readFileAsBase64').mockResolvedValueOnce(uint8ArrayToBase64(sampleBytes));
    (uploadBytes as jest.Mock).mockRejectedValueOnce({
      code: 'storage/unauthorized',
      message: 'HTTP 403 Permission denied',
    });
    (getMetadata as jest.Mock).mockResolvedValueOnce({
      size: sampleBytes.byteLength,
      contentType: 'image/png',
    });

    const res = await uploadCTImageBackup(OWNER, {
      imageId: 'img-dup',
      caseId: 'case-7',
      ownerId: OWNER,
      imageVersion: 1,
      orderIndex: 1,
      source: 'LIBRARY',
      mimeType: 'image/png',
      width: 512,
      height: 512,
      byteSize: sampleBytes.byteLength,
      sha256: '',
      localFileRef: '/sandbox/img-dup.png',
      state: 'ACTIVE',
      createdAt: '2026-12-29T00:00:00.000Z',
    });

    expect(res.success).toBe(true);
    expect(res.cloudStoragePath).toBe(`doctors/${OWNER}/cases/case-7/images/img-dup.png`);
  });

  test('Lỗi 8a & 8b: Hướng dẫn i18n phản ánh đúng sao lưu tùy chọn và KHÔNG gửi originalFileName lên Firestore / Storage metadata', async () => {
    // 8a: Không còn khẳng định tuyệt đối ảnh CT luôn chỉ giữ trên thiết bị ở mọi trường hợp
    expect(viLocale.user_guide.step9_details).not.toContain('ảnh CT gốc luôn giữ trên thiết bị');
    expect(enLocale.user_guide.step9_details).not.toContain('raw CT images always remain on-device');
    expect(viLocale.user_guide.step4_details).not.toContain(
      'Ảnh chỉ lưu trong vùng sandbox nội bộ ứng dụng',
    );

    // 8b: SyncEngine không gửi originalFileName lên Firestore
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L8',
      fullName: 'Bệnh nhân Lỗi 8',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    const img = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/l8.png',
      originalFileName: 'Nguyen_Van_A_1970_CT.png',
    });
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      img.imageId,
      `doctors/${OWNER}/cases/${c.id}/images/${img.imageId}.png`,
      '2026-12-29T00:00:00.000Z',
    );

    (setDoc as jest.Mock).mockClear();
    await SyncEngine.syncAll(OWNER, true);

    const caseCalls = (setDoc as jest.Mock).mock.calls.filter((call) =>
      String(call[0]?.path || '').startsWith('cases/'),
    );
    expect(caseCalls.length).toBeGreaterThan(0);
    const pushedCloudImages = caseCalls[0][1].cloudImages;
    expect(pushedCloudImages).toHaveLength(1);
    expect(pushedCloudImages[0]).not.toHaveProperty('originalFileName');
  });

  test('Bổ sung 1: Sinh mã ca bệnh CA-YYYY-NNNNNN tăng đơn điệu, không trùng sau khi xóa vĩnh viễn ca cũ', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-SEQ',
      fullName: 'Bệnh nhân Mã Ca',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const c1 = await CaseRepository.createCase(OWNER, p);
    const c2 = await CaseRepository.createCase(OWNER, p);
    const c3 = await CaseRepository.createCase(OWNER, p);

    expect(c1.caseCode).not.toBe(c2.caseCode);
    expect(c2.caseCode).not.toBe(c3.caseCode);

    // Xóa vĩnh viễn ca 2 -> tạo ca 4 phải ra số 000004 (không trùng với 000003)
    await localStorageService.hardDeleteCase(OWNER, c2.id);
    const c4 = await CaseRepository.createCase(OWNER, p);
    expect(c4.caseCode).not.toBe(c3.caseCode);
    expect(c4.caseCode).toMatch(/^CA-\d{4}-000004-[A-Z0-9]{4}$/);
  });

  test('Bổ sung 2: Khi đánh dấu PDF đã sao lưu Cloud trực tiếp, ca bệnh cha chuyển sang pending để đồng bộ cloudReports lên Firestore', async () => {
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-PDFSYNC',
      fullName: 'Bệnh nhân PDF Sync',
      dob: '01/01/1975',
      gender: 'Nữ',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    await localStorageService.markCaseSynced(OWNER, c.id, 1);

    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-direct-1',
      caseId: c.id,
      ownerId: OWNER,
      fileName: 'BaoCao_Direct_20261229_211000000_abcd.pdf',
      fileUri: '/sandbox/direct.pdf',
      createdAt: '29/12/2026 21:10',
      fileSize: '210 KB',
      byteSize: 215040,
      language: 'vi',
      hasGradCam: true,
    });

    await localStorageService.markExportedPdfCloudBackedUp(
      OWNER,
      'pdf-direct-1',
      `doctors/${OWNER}/cases/${c.id}/reports/pdf-direct-1.pdf`,
      '2026-12-29T14:10:00.000Z',
    );

    const updatedCase = await localStorageService.getCaseById(OWNER, c.id);
    expect(updatedCase?.syncState).toBe('pending');
    expect((updatedCase?.revision || 0) > 1).toBe(true);
  });
});
