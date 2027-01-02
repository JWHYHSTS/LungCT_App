import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteDoc, getDocs, setDoc } from 'firebase/firestore';
import { getBytes } from 'firebase/storage';
import { localStorageService } from '../../storage';
import { PatientRepository } from '../../storage/patientRepository';
import { CaseRepository } from '../../storage/caseRepository';
import { SyncEngine } from '../syncEngine';
import * as storageBackupService from '../../firebase/storageBackupService';
import * as fileUtil from '../../storage/fileUtil';

const memoryStore: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => memoryStore[key] || null),
  setItem: jest.fn(async (key: string, value: string) => {
    memoryStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete memoryStore[key];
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

describe('v1.0.27 Bug Fixes TDD Suite', () => {
  const OWNER = 'doc-v27-uid-001';

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
    jest.clearAllMocks();
    (PatientRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (CaseRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (setDoc as jest.Mock).mockResolvedValue(undefined);
    (deleteDoc as jest.Mock).mockResolvedValue(undefined);
    (getDocs as jest.Mock).mockResolvedValue({ docs: [] });
  });

  test('Lỗi 1: Ảnh i2 và PDF r2 đã xóa ở máy A phải bị xóa trên máy B khi Pull và KHÔNG bị đẩy lên lại; ảnh cục bộ chưa sao lưu i3 vẫn được giữ nguyên', async () => {
    // Khởi tạo trạng thái trên Máy B: đang có sẵn ca case-sync-1 với ảnh i1 (synced), i2 (synced), i3 (chưa sao lưu), và PDF r1 (synced), r2 (synced), r3 (chưa sao lưu)
    const p = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L1-V27',
      fullName: 'Bệnh nhân Lỗi 1 v27',
      dob: '01/01/1975',
      gender: 'Nam',
    });
    const c = await CaseRepository.createCase(OWNER, p);
    const i1 = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/i1.png',
    });
    const i2 = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/i2.png',
    });
    const i3LocalOnly = await CaseRepository.attachCTImage(OWNER, c.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/i3_local_unsynced.png',
    });

    await localStorageService.markImageCloudBackedUp(
      OWNER,
      i1.imageId,
      `doctors/${OWNER}/cases/${c.id}/images/${i1.imageId}.png`,
      '2027-01-01T00:00:00.000Z',
    );
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      i2.imageId,
      `doctors/${OWNER}/cases/${c.id}/images/${i2.imageId}.png`,
      '2027-01-01T00:00:00.000Z',
    );

    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-r1',
      caseId: c.id,
      ownerId: OWNER,
      fileName: 'BaoCao_r1_20270101_100000000_aaaa.pdf',
      fileUri: '/sandbox/r1.pdf',
      createdAt: '01/01/2027 10:00',
      fileSize: '180 KB',
      language: 'vi',
      hasGradCam: true,
      cloudStoragePath: `doctors/${OWNER}/cases/${c.id}/reports/pdf-r1.pdf`,
      cloudBackupState: 'synced',
      cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
    });
    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-r2',
      caseId: c.id,
      ownerId: OWNER,
      fileName: 'BaoCao_r2_20270101_100100000_bbbb.pdf',
      fileUri: '/sandbox/r2.pdf',
      createdAt: '01/01/2027 10:01',
      fileSize: '190 KB',
      language: 'vi',
      hasGradCam: true,
      cloudStoragePath: `doctors/${OWNER}/cases/${c.id}/reports/pdf-r2.pdf`,
      cloudBackupState: 'synced',
      cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
    });
    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-r3-local',
      caseId: c.id,
      ownerId: OWNER,
      fileName: 'BaoCao_r3_20270101_100200000_cccc.pdf',
      fileUri: '/sandbox/r3_local.pdf',
      createdAt: '01/01/2027 10:02',
      fileSize: '120 KB',
      language: 'vi',
      hasGradCam: false,
      cloudBackupState: 'pending',
    });
    await localStorageService.markCaseSynced(OWNER, c.id, 10);

    const deleteFileSpy = jest.spyOn(fileUtil, 'deletePhysicalFile').mockResolvedValue(true);
    jest.spyOn(fileUtil, 'localFileExists').mockResolvedValue(true);
    const delCloudSpy = jest
      .spyOn(storageBackupService, 'deleteCloudBackupFile')
      .mockResolvedValue({ success: true });

    // Giả lập Máy A đã xóa i2 và pdf-r2, rồi đồng bộ lên Firestore (revision=12, có removedImageIds=[i2], removedReportIds=[pdf-r2])
    (getDocs as jest.Mock)
      .mockResolvedValueOnce({ docs: [] }) // patients
      .mockResolvedValueOnce({
        docs: [
          {
            id: c.id,
            data: () => ({
              caseId: c.id,
              caseCode: c.caseCode,
              patientId: p.id,
              scanDate: '2027-01-01',
              status: 'DRAFT',
              revision: 12,
              imageCount: 1,
              cloudImages: [
                {
                  imageId: i1.imageId,
                  imageVersion: 1,
                  orderIndex: 1,
                  source: 'LIBRARY',
                  mimeType: 'image/png',
                  width: 512,
                  height: 512,
                  byteSize: 2048,
                  sha256: 'a'.repeat(64),
                  cloudStoragePath: `doctors/${OWNER}/cases/${c.id}/images/${i1.imageId}.png`,
                  cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
                  createdAt: '2027-01-01T00:00:00.000Z',
                },
              ],
              cloudReports: [
                {
                  id: 'pdf-r1',
                  fileName: 'BaoCao_r1_20270101_100000000_aaaa.pdf',
                  fileSize: '180 KB',
                  language: 'vi',
                  hasGradCam: true,
                  createdAt: '01/01/2027 10:00',
                  cloudStoragePath: `doctors/${OWNER}/cases/${c.id}/reports/pdf-r1.pdf`,
                  cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
                },
              ],
              removedImageIds: [i2.imageId],
              removedReportIds: ['pdf-r2'],
            }),
          },
        ],
      })
      .mockResolvedValueOnce({ docs: [] }); // feedbacks

    // Máy B đồng bộ (Pull thay đổi từ Máy A)
    await SyncEngine.syncAll(OWNER, true);

    // 1. Máy B phải đã xóa i2 và pdf-r2 cục bộ, NHƯNG giữ nguyên i1, i3LocalOnly (chưa sao lưu), pdf-r1, pdf-r3-local
    const imgsAfterPull = await localStorageService.getImagesByCaseId(OWNER, c.id);
    expect(imgsAfterPull.map((x) => x.imageId)).toContain(i1.imageId);
    expect(imgsAfterPull.map((x) => x.imageId)).toContain(i3LocalOnly.imageId);
    expect(imgsAfterPull.map((x) => x.imageId)).not.toContain(i2.imageId);

    const pdfsAfterPull = await localStorageService.getExportedPdfsByCaseId(OWNER, c.id);
    expect(pdfsAfterPull.map((x) => x.id)).toContain('pdf-r1');
    expect(pdfsAfterPull.map((x) => x.id)).toContain('pdf-r3-local');
    expect(pdfsAfterPull.map((x) => x.id)).not.toContain('pdf-r2');

    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/i2.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/r2.pdf');
    // Máy B không được đẩy thêm lệnh xóa cloud vì Máy A đã xóa rồi
    expect(await localStorageService.getPendingCloudStorageDeletes(OWNER)).toHaveLength(0);
    expect(delCloudSpy).not.toHaveBeenCalled();

    // 2. Máy B sửa nhận xét rồi đồng bộ lại -> tuyệt đối KHÔNG đẩy i2 hay pdf-r2 lên Firestore
    await localStorageService.updateCaseNotes(OWNER, c.id, {
      doctorComment: 'Máy B cập nhật nhận xét sau khi đồng bộ',
    });
    (setDoc as jest.Mock).mockClear();
    (getDocs as jest.Mock).mockResolvedValue({ docs: [] });

    await SyncEngine.syncAll(OWNER, true);

    const caseCalls = (setDoc as jest.Mock).mock.calls.filter((call) =>
      String(call[0]?.path || '').startsWith('cases/'),
    );
    expect(caseCalls.length).toBeGreaterThan(0);
    const pushedPayload = caseCalls[0][1];
    expect(pushedPayload.cloudImages.map((x: { imageId: string }) => x.imageId)).toEqual([
      i1.imageId,
    ]);
    expect(pushedPayload.cloudReports.map((x: { id: string }) => x.id)).toEqual(['pdf-r1']);
    expect(pushedPayload.removedImageIds).toContain(i2.imageId);
    expect(pushedPayload.removedReportIds).toContain('pdf-r2');
  });

  test('Lỗi 2: Mã ca mới không bị trùng sau khi dọn dữ liệu trên máy hoặc khi 2 máy tạo ca lúc mất mạng', async () => {
    const p1 = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L2-A',
      fullName: 'Bệnh nhân Lỗi 2',
      dob: '01/01/1980',
      gender: 'Nam',
    });
    const cBeforeWipe = await CaseRepository.createCase(OWNER, p1);

    // Kịch bản 2a: Dọn dữ liệu trên máy (chưa đồng bộ về) rồi tạo ca mới -> KHÔNG được trùng mã ca cũ
    await localStorageService.purgeLocalOwnerDataOnly(OWNER);
    const p2 = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L2-B',
      fullName: 'Bệnh nhân sau dọn máy',
      dob: '02/02/1980',
      gender: 'Nữ',
    });
    const cAfterWipe = await CaseRepository.createCase(OWNER, p2);
    expect(cAfterWipe.caseCode).not.toBe(cBeforeWipe.caseCode);
    expect(cAfterWipe.caseCode).toMatch(/^CA-\d{4}-\d{6}-[A-Z0-9]{4}$/);

    // Kịch bản 2b: Giả lập thiết bị thứ 2 hoàn toàn sạch (AsyncStorage trống) tạo ca lúc mất mạng -> hậu tố thiết bị khác nên không trùng
    await AsyncStorage.clear();
    const pDev2 = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L2-DEV2',
      fullName: 'Bệnh nhân máy 2',
      dob: '03/03/1980',
      gender: 'Nam',
    });
    const cDev2 = await CaseRepository.createCase(OWNER, pDev2);
    expect(cDev2.caseCode).toMatch(/^CA-\d{4}-\d{6}-[A-Z0-9]{4}$/);
    expect(cDev2.caseCode).not.toBe(cBeforeWipe.caseCode);
  });

  test('Lỗi 3: purgeSyncedDataOnAccountLocked xóa tệp vật lý CT/Grad-CAM/overlay/PDF và bản ghi PDF của ca đã đồng bộ; giữ lại ca có ảnh hoặc PDF chưa sao lưu xong', async () => {
    const p1 = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L3-1',
      fullName: 'BN Đã Đồng Bộ Hết',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const p2 = await PatientRepository.addPatient(OWNER, {
      code: 'BN-L3-2',
      fullName: 'BN Có Tệp Chưa Sao Lưu',
      dob: '02/02/1975',
      gender: 'Nữ',
    });
    await localStorageService.markPatientSynced(OWNER, p1.id, 10);
    await localStorageService.markPatientSynced(OWNER, p2.id, 10);

    // Ca 1: Đã đồng bộ hoàn toàn cả ca, ảnh CT (kèm Grad-CAM/overlay) và phiếu PDF
    const cSynced = await CaseRepository.createCase(OWNER, p1);
    const imgSynced = await CaseRepository.attachCTImage(OWNER, cSynced.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/synced_ct.png',
    });
    await CaseRepository.saveAIResult(OWNER, imgSynced.imageId, {
      scores: [0.1, 0.85, 0.05],
      label: 'MALIGNANT',
      durationMs: 1200,
      gradcamUri: '/sandbox/synced_cam.png',
      lungMaskUri: '/sandbox/synced_mask.png',
      suspiciousOverlayUri: '/sandbox/synced_ov.png',
      triPanelUri: '/sandbox/synced_tri.png',
    });
    await localStorageService.markImageCloudBackedUp(
      OWNER,
      imgSynced.imageId,
      `doctors/${OWNER}/cases/${cSynced.id}/images/${imgSynced.imageId}.png`,
      '2027-01-01T00:00:00.000Z',
    );
    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-synced-l3',
      caseId: cSynced.id,
      ownerId: OWNER,
      fileName: 'BaoCao_synced_20270101_100000000_aaaa.pdf',
      fileUri: '/sandbox/synced_report.pdf',
      createdAt: '01/01/2027 10:00',
      fileSize: '200 KB',
      language: 'vi',
      hasGradCam: true,
      cloudStoragePath: `doctors/${OWNER}/cases/${cSynced.id}/reports/pdf-synced-l3.pdf`,
      cloudBackupState: 'synced',
      cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
    });
    await localStorageService.markCaseSynced(OWNER, cSynced.id, 10);

    // Ca 2: Bản thân ca là synced nhưng có 1 ảnh chưa sao lưu xong và 1 PDF chưa sao lưu xong -> PHẢI GIỮ LẠI để không mất dữ liệu
    const cUnsyncedMedia = await CaseRepository.createCase(OWNER, p2);
    const imgUnsynced = await CaseRepository.attachCTImage(OWNER, cUnsyncedMedia.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/unsynced_ct.png',
    });
    await localStorageService.saveExportedPdf(OWNER, {
      id: 'pdf-unsynced-l3',
      caseId: cUnsyncedMedia.id,
      ownerId: OWNER,
      fileName: 'BaoCao_unsynced_20270101_100500000_bbbb.pdf',
      fileUri: '/sandbox/unsynced_report.pdf',
      createdAt: '01/01/2027 10:05',
      fileSize: '150 KB',
      language: 'vi',
      hasGradCam: false,
      cloudBackupState: 'pending',
    });
    await localStorageService.markCaseSynced(OWNER, cUnsyncedMedia.id, 10);

    const deleteFileSpy = jest.spyOn(fileUtil, 'deletePhysicalFile').mockResolvedValue(true);

    const res = await localStorageService.purgeSyncedDataOnAccountLocked(OWNER);

    // Ca 1 bị xóa sạch cả bản ghi PDF lẫn tệp vật lý CT, Grad-CAM, mask, overlay, triPanel, PDF
    expect(res.purgedCasesCount).toBe(1);
    expect(res.retainedDraftCasesCount).toBe(1);
    expect(res.purgedPatientsCount).toBe(1);
    expect(res.retainedDraftPatientsCount).toBe(1);

    expect(await localStorageService.getExportedPdfsByCaseId(OWNER, cSynced.id)).toHaveLength(0);
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_ct.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_cam.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_mask.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_ov.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_tri.png');
    expect(deleteFileSpy).toHaveBeenCalledWith('/sandbox/synced_report.pdf');

    // Ca 2 + bệnh nhân p2 + ảnh & PDF chưa sao lưu PHẢI được giữ nguyên
    expect(await localStorageService.getCaseById(OWNER, cUnsyncedMedia.id)).not.toBeNull();
    expect(await localStorageService.getImagesByCaseId(OWNER, cUnsyncedMedia.id)).toHaveLength(1);
    expect(
      (await localStorageService.getImagesByCaseId(OWNER, cUnsyncedMedia.id))[0].imageId,
    ).toBe(imgUnsynced.imageId);
    expect(
      await localStorageService.getExportedPdfsByCaseId(OWNER, cUnsyncedMedia.id),
    ).toHaveLength(1);
    expect(deleteFileSpy).not.toHaveBeenCalledWith('/sandbox/unsynced_ct.png');
    expect(deleteFileSpy).not.toHaveBeenCalledWith('/sandbox/unsynced_report.pdf');
  });

  test('Lỗi 4a: Khôi phục ảnh/PDF từ Cloud Storage thất bại phải trả status error, đếm số ảnh/PDF lỗi và thử lại thành công ở lần đồng bộ sau', async () => {
    const restoreSpy = jest
      .spyOn(storageBackupService, 'restoreFileFromCloudBackup')
      .mockResolvedValue({ success: false, error: 'Mất kết nối giữa chừng' });

    const mockCaseDocs = [
      {
        id: 'case-l4',
        data: () => ({
          caseId: 'case-l4',
          caseCode: 'CA-2027-000010-TEST',
          patientId: 'pat-l4',
          scanDate: '2027-01-01',
          status: 'COMPLETED',
          revision: 3,
          imageCount: 1,
          cloudImages: [
            {
              imageId: 'img-l4-1',
              imageVersion: 1,
              orderIndex: 1,
              source: 'LIBRARY',
              mimeType: 'image/png',
              width: 512,
              height: 512,
              byteSize: 4096,
              sha256: 'b'.repeat(64),
              cloudStoragePath: `doctors/${OWNER}/cases/case-l4/images/img-l4-1.png`,
              cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
              createdAt: '2027-01-01T00:00:00.000Z',
            },
          ],
          cloudReports: [
            {
              id: 'pdf-l4-1',
              fileName: 'BaoCao_l4_20270101_100000000_abcd.pdf',
              fileSize: '180 KB',
              language: 'vi',
              hasGradCam: true,
              createdAt: '01/01/2027 10:00',
              cloudStoragePath: `doctors/${OWNER}/cases/case-l4/reports/pdf-l4-1.pdf`,
              cloudBackedUpAt: '2027-01-01T00:00:00.000Z',
            },
          ],
        }),
      },
    ];

    (getDocs as jest.Mock)
      .mockResolvedValueOnce({ docs: [] }) // patients
      .mockResolvedValueOnce({ docs: mockCaseDocs }) // cases
      .mockResolvedValueOnce({ docs: [] }); // feedbacks

    const firstSummary = await SyncEngine.syncAll(OWNER, true);
    expect(firstSummary.status).toBe('error');
    expect(firstSummary.failedRestoreImages).toBe(1);
    expect(firstSummary.failedRestorePdfs).toBe(1);
    expect(firstSummary.errors.length).toBeGreaterThanOrEqual(2);

    // Lần đồng bộ kế tiếp: mạng ổn định lại -> khôi phục lại cả 2 tệp thành công
    restoreSpy
      .mockResolvedValueOnce({
        success: true,
        localUri: 'file:///sandbox/restored_ct_images/img-l4-1.png',
        byteSize: 4096,
        sha256: 'b'.repeat(64),
      })
      .mockResolvedValueOnce({
        success: true,
        localUri: 'file:///sandbox/dicom_reports/BaoCao_l4_20270101_100000000_abcd.pdf',
        byteSize: 184320,
        sha256: 'c'.repeat(64),
      });
    (getDocs as jest.Mock)
      .mockResolvedValueOnce({ docs: [] })
      .mockResolvedValueOnce({ docs: mockCaseDocs })
      .mockResolvedValueOnce({ docs: [] });

    const secondSummary = await SyncEngine.syncAll(OWNER, true);
    expect(secondSummary.status).toBe('success');
    expect(secondSummary.restoredFiles).toBe(2);
    expect(secondSummary.failedRestoreImages || 0).toBe(0);
    expect(secondSummary.failedRestorePdfs || 0).toBe(0);
  });

  test('Lỗi 4b: Ảnh cũ sao lưu từ v1.0.25 (byteSize=1024 và SHA-256 chuỗi rỗng) vẫn tải về thành công và cập nhật SHA-256/byteSize thật; ảnh có SHA-256 hợp lệ sai vẫn bị từ chối', async () => {
    const legacyRealBytes = new Uint8Array(2048).fill(0x41);
    (getBytes as jest.Mock).mockResolvedValueOnce(legacyRealBytes.buffer);
    jest
      .spyOn(fileUtil, 'writeBase64ToLocalFile')
      .mockResolvedValueOnce('file:///sandbox/restored_ct_images/legacy.png');

    const legacyRes = await storageBackupService.restoreFileFromCloudBackup(
      `doctors/${OWNER}/cases/case-old/images/legacy.png`,
      'restored_ct_images',
      'legacy.png',
      {
        expectedSha256: storageBackupService.EMPTY_STRING_SHA256,
        expectedByteSize: 1024,
      },
    );

    expect(legacyRes.success).toBe(true);
    expect(legacyRes.byteSize).toBe(2048);
    expect(legacyRes.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(legacyRes.sha256).not.toBe(storageBackupService.EMPTY_STRING_SHA256);

    // Ảnh có SHA-256 hợp lệ nhưng tải về sai dữ liệu vẫn phải bị từ chối
    (getBytes as jest.Mock).mockResolvedValueOnce(new Uint8Array([1, 2, 3]).buffer);
    const badShaRes = await storageBackupService.restoreFileFromCloudBackup(
      `doctors/${OWNER}/cases/case-new/images/strict.png`,
      'restored_ct_images',
      'strict.png',
      {
        expectedSha256: 'd'.repeat(64),
        expectedByteSize: 3,
      },
    );
    expect(badShaRes.success).toBe(false);
  });

  test('Lỗi 5: Nội dung arch_overview trong vi.json và en.json phản ánh đúng phân tích cục bộ và sao lưu Cloud Storage khi bác sĩ bật', () => {
    const viLocale = require('../../../i18n/vi.json') as {
      app_info_ai: { arch_overview: string };
    };
    const enLocale = require('../../../i18n/en.json') as {
      app_info_ai: { arch_overview: string };
    };

    expect(viLocale.app_info_ai.arch_overview).toBe(
      'LungCT phân tích ảnh CT trực tiếp trên điện thoại, không gửi ảnh đến máy chủ để phân tích. Khi bác sĩ bật sao lưu, ảnh CT và phiếu PDF được lưu trên Cloud Storage.',
    );
    expect(enLocale.app_info_ai.arch_overview).toContain('Cloud Storage');
    expect(enLocale.app_info_ai.arch_overview).not.toContain('without uploading CT images');
  });
});
