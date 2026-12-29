/**
 * REPOSITORY QUẢN LÝ DỮ LIỆU CA BỆNH CỤC BỘ (CASE REPOSITORY)
 *
 * Cầu nối kiến trúc:
 * 1. Đảm nhận kết nối giữa UI Ca bệnh (DoctorCasesScreen, CaseDetailScreen, PatientDetailScreen)
 *    và `localStorageService` (Encrypted Storage AES-256-GCM / Android Keystore).
 * 2. Cung cấp API tương thích 2 chiều giữa định dạng Entity lưu trữ (`CaseEntity`)
 *    và kiểu hiển thị UI (`MockCase`).
 * 3. Hỗ trợ tự động Seed dữ liệu ca bệnh ban đầu từ Mock Store nếu bác sĩ chưa có ca nào,
 *    đảm bảo trải nghiệm ngoại tuyến và dữ liệu hiển thị tức thì.
 * 4. Đồng bộ 2 chiều với Mock Store in-memory để giữ trải nghiệm mượt mà, đồng thời ghi bền vững
 *    xuống đĩa có mã hóa để khi đóng/mở lại app (`am force-stop` & `am start`) dữ liệu không bị mất.
 * 5. Phát sự kiện thay đổi dữ liệu để các màn hình lắng nghe (listener pattern).
 */

import { localStorageService } from './index';
import { getLocalFileMetadata } from './fileUtil';
import {
  CaseEntity,
  PatientEntity,
  CTImageEntity,
  AIPredictionResultEntity,
  ExportedPdfEntity,
  SliceAnnotationEntity,
  AIFeedbackEntity,
} from './types';
import type { SaveAIFeedbackInput } from './storageInterface';
import {
  MockCase,
  getMockCases,
  findCaseById as findMockCaseById,
  updateCaseNotes as updateMockCaseNotes,
  completeCase as completeMockCase,
  trashCase as trashMockCase,
  restoreCase as restoreMockCase,
  hardDeleteCase as hardDeleteMockCase,
  removeMockCaseImage,
  createMockCaseForPatient,
  MockPatient,
} from '../../mocks/doctorMocks';

type CaseChangeListener = () => void;
const listeners: Set<CaseChangeListener> = new Set();

export function subscribeCaseRepository(listener: CaseChangeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyCaseListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.warn('[CaseRepository] Lỗi listener:', err);
    }
  });
}

/**
 * Chuyển đổi từ CaseEntity sang MockCase dùng trên UI
 */
export function entityToMockCase(
  entity: CaseEntity,
  patient?: PatientEntity | null,
  ctImages?: CTImageEntity[],
  predictions?: AIPredictionResultEntity[],
  feedbacks?: AIFeedbackEntity[],
): MockCase {
  // Lấy thêm thông tin ảnh nếu có sẵn từ mock store (để hiển thị lát cắt trong phiên)
  const mockExisting = findMockCaseById(entity.caseId);
  let images: MockCase['images'] = mockExisting ? [...mockExisting.images] : [];

  if (ctImages && ctImages.length > 0) {
    const predMap = new Map<string, AIPredictionResultEntity>();
    if (predictions) {
      predictions.forEach((p) => {
        if (p.state === 'CURRENT') predMap.set(p.imageId, p);
      });
    }

    const fbMap = new Map<string, AIFeedbackEntity>();
    if (feedbacks) {
      feedbacks.forEach((fb) => {
        fbMap.set(`${fb.imageId}::${fb.resultId}`, fb);
      });
    }

    images = ctImages.map((img, idx) => {
      const pred = predMap.get(img.imageId);
      const fb = pred ? fbMap.get(`${img.imageId}::${pred.resultId}`) : undefined;
      const uriStr = img.localFileRef.startsWith('/')
        ? `file://${img.localFileRef}`
        : img.localFileRef;
      const aiClass = pred
        ? pred.label === 'BENIGN'
          ? 'Benign'
          : pred.label === 'MALIGNANT'
            ? 'Malignant'
            : 'Normal'
        : undefined;

      return {
        id: img.imageId,
        index: idx + 1,
        sliceNumber: 30 + (idx + 1),
        source: img.source === 'CAMERA' ? 'camera' : 'gallery',
        status: pred
          ? pred.explanationStatus === 'PASS' || pred.camRef
            ? 'pass'
            : pred.explanationStatus === 'ZERO_CAM'
              ? 'pass'
              : 'passNoCam'
          : 'pending',
        uri: uriStr,
        filePath: img.localFileRef,
        originalFileName: img.originalFileName,
        aiClass,
        scores:
          pred && Array.isArray(pred.scores) && pred.scores.length >= 3
            ? {
                benign: pred.scores[0],
                malignant: pred.scores[1],
                normal: pred.scores[2],
              }
            : undefined,
        hasGradCam: Boolean(pred && (pred.explanationStatus === 'PASS' || pred.camRef)),
        gradcamUri: pred?.camRef,
        gradcamStatus: pred?.explanationStatus,
        lungMaskUri: pred?.lungMaskUri,
        suspiciousOverlayUri: pred?.suspiciousOverlayUri,
        triPanelUri: pred?.triPanelUri,
        suspiciousCount: pred?.suspiciousCount,
        lungHotRatio: pred?.lungHotRatio,
        decisionReason: pred?.decisionReason,
        suspiciousRegions: pred?.suspiciousRegionsJson
          ? (() => {
              try {
                return JSON.parse(pred.suspiciousRegionsJson!);
              } catch {
                return undefined;
              }
            })()
          : undefined,
        durationMs: pred?.durationMs,
        mockWatermark: undefined,
        resultId: pred?.resultId,
        imageVersion: img.imageVersion,
        modelVersion: pred?.modelVersion,
        hasFeedback: Boolean(fb),
        feedbackStatus: fb?.classificationFeedback,
      };
    });
  }

  // Định dạng ngày chụp DD/MM/YYYY
  let captureDateStr = entity.scanDate;
  if (entity.scanDate && entity.scanDate.includes('-')) {
    const parts = entity.scanDate.split('-');
    if (parts.length === 3) {
      captureDateStr = `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }

  const patientName = patient
    ? patient.fullName
    : mockExisting
      ? mockExisting.patientName
      : 'Bệnh nhân';
  const patientCode = patient
    ? patient.patientCode
    : mockExisting
      ? mockExisting.patientCode
      : 'BN-UNKNOWN';

  // Tổng hợp chẩn đoán toàn ca đa lát cắt (Multi-slice clinical priority):
  // Nếu có >= 1 lát cắt Ác tính -> ưu tiên cảnh báo 'Ác tính'; kế đến 'Lành tính'; cuối cùng 'Bình thường'.
  let computedLabelSummary: MockCase['aiLabelSummary'] = mockExisting?.aiLabelSummary;
  let computedAiScore: number | undefined = mockExisting?.aiScore;

  const analyzedImages = images.filter((img) => Boolean(img.aiClass && img.scores));
  if (analyzedImages.length > 0) {
    const malignantSlices = analyzedImages.filter((img) => img.aiClass === 'Malignant');
    const benignSlices = analyzedImages.filter((img) => img.aiClass === 'Benign');
    const normalSlices = analyzedImages.filter((img) => img.aiClass === 'Normal');

    if (malignantSlices.length > 0) {
      computedLabelSummary = 'Ác tính';
      computedAiScore = Math.max(...malignantSlices.map((img) => img.scores?.malignant ?? 0));
    } else if (benignSlices.length > 0) {
      computedLabelSummary = 'Lành tính';
      computedAiScore = Math.max(...benignSlices.map((img) => img.scores?.benign ?? 0));
    } else if (normalSlices.length > 0) {
      computedLabelSummary = 'Bình thường';
      computedAiScore = Math.max(...normalSlices.map((img) => img.scores?.normal ?? 0));
    }
  }

  return {
    id: entity.caseId,
    caseCode: entity.caseCode,
    patientId: entity.patientId,
    patientName,
    patientCode,
    captureDate: captureDateStr,
    status: entity.status === 'COMPLETED' ? 'COMPLETED' : entity.isPartial ? 'PARTIAL' : 'DRAFT',
    imageCount: images.length > 0 ? images.length : mockExisting?.imageCount || 0,
    aiLabelSummary: computedLabelSummary,
    aiScore: computedAiScore,
    isPartial: entity.isPartial,
    syncStatus: entity.syncState,
    notes: entity.doctorComment || entity.clinicalNote || mockExisting?.notes || '',
    notesSavedAt: entity.updatedAt
      ? entity.updatedAt.substring(0, 16).replace('T', ' ')
      : mockExisting?.notesSavedAt,
    images,
    isTrashed: entity.status === 'TRASHED',
    trashedAt: entity.trashedAt,
    isMock: entity.ownerId === 'usr-doc-01',
  };
}

export class CaseRepository {
  private static isInitialized = false;

  public static async ensureReady(ownerId: string): Promise<void> {
    if (!this.isInitialized) {
      await localStorageService.initialize();
      await localStorageService.migrateSchemaIfNeeded(ownerId);
      this.isInitialized = true;
    }

    // Chỉ seed dữ liệu mẫu cho tài khoản test mock cục bộ 'usr-doc-01'.
    // Tuyệt đối không tự động seed vào tài khoản thật của bác sĩ (Firebase UID).
    if (ownerId === 'usr-doc-01') {
      const existing = await localStorageService.getCases(ownerId, undefined, true);
      if (existing.length === 0) {
        const initialMockCases = getMockCases();
        for (const c of initialMockCases) {
          try {
            let scanDate = new Date().toISOString().substring(0, 10);
            if (c.captureDate && c.captureDate.includes('/')) {
              const p = c.captureDate.split('/');
              if (p.length === 3) {
                scanDate = `${p[2]}-${p[1]}-${p[0]}`;
              }
            }

            const created = await localStorageService.createCase(ownerId, {
              patientId: c.patientId,
              scanDate,
              clinicalNote: c.notes,
              doctorComment: c.notes,
            });

            if (c.status === 'COMPLETED') {
              await localStorageService.completeCase(ownerId, created.caseId);
            }
          } catch {
            // Bỏ qua lỗi seed phụ
          }
        }
      }
    }
  }

  /**
   * Lấy toàn bộ danh sách ca bệnh cho bác sĩ
   */
  public static async getCasesForUI(
    ownerId: string,
    patientId?: string,
    includeTrashed: boolean = false,
  ): Promise<MockCase[]> {
    await this.ensureReady(ownerId);
    const entities = await localStorageService.getCases(ownerId, patientId, includeTrashed);
    const patients = await localStorageService.getPatients(ownerId, true);
    const patientMap = new Map<string, PatientEntity>();
    patients.forEach((p) => patientMap.set(p.patientId, p));

    const predictions = await localStorageService.getAllPredictionsForOwner(ownerId);
    const feedbacks = await localStorageService.getAllAIFeedbacksForOwner(ownerId);

    const casesWithImages: MockCase[] = [];
    for (const entity of entities) {
      const patient = patientMap.get(entity.patientId);
      const ctImages = await localStorageService.getImagesByCaseId(ownerId, entity.caseId);
      casesWithImages.push(entityToMockCase(entity, patient, ctImages, predictions, feedbacks));
    }
    return casesWithImages;
  }

  /**
   * Lấy chi tiết ca bệnh theo ID
   */
  public static async getCaseById(ownerId: string, caseId: string): Promise<MockCase | null> {
    await this.ensureReady(ownerId);
    const entity = await localStorageService.getCaseById(ownerId, caseId);
    if (!entity) {
      // Fallback về mock store nếu chưa kịp migrate
      const fallback = findMockCaseById(caseId);
      return fallback || null;
    }

    const patient = await localStorageService.getPatientById(ownerId, entity.patientId);
    const ctImages = await localStorageService.getImagesByCaseId(ownerId, caseId);
    const predictions = await localStorageService.getAllPredictionsForOwner(ownerId);
    const feedbacks = await localStorageService.getAIFeedbacksByCaseId(ownerId, caseId);
    return entityToMockCase(entity, patient, ctImages, predictions, feedbacks);
  }

  /**
   * Tạo ca bệnh mới cho bệnh nhân và lưu trữ mã hóa
   */
  public static async createCase(
    ownerId: string,
    patient: MockPatient,
    scanDateStr?: string,
  ): Promise<MockCase> {
    await this.ensureReady(ownerId);

    const now = new Date();
    const scanDate = scanDateStr || now.toISOString().substring(0, 10);

    const created = await localStorageService.createCase(ownerId, {
      patientId: patient.id,
      scanDate,
      clinicalNote: '',
      doctorComment: '',
    });

    // Đồng bộ đồng thời vào Mock Store in-memory để giữ UI trơn tru
    createMockCaseForPatient(patient);

    notifyCaseListeners();
    return entityToMockCase(created, null);
  }

  /**
   * Cập nhật ghi chú / nhận xét của bác sĩ cho ca bệnh.
   * Không báo thành công giả nếu thao tác ghi vào kho mã hóa thật thất bại.
   */
  public static async updateCaseNotes(
    ownerId: string,
    caseId: string,
    notes: string,
  ): Promise<boolean> {
    await this.ensureReady(ownerId);

    const existing = await localStorageService.getCaseById(ownerId, caseId);
    if (!existing) {
      if (ownerId === 'usr-doc-01' && findMockCaseById(caseId)) {
        updateMockCaseNotes(caseId, notes);
        notifyCaseListeners();
        return true;
      }
      throw new Error('Không tìm thấy ca bệnh trong kho lưu trữ mã hóa.');
    }

    await localStorageService.updateCaseNotes(ownerId, caseId, {
      doctorComment: notes,
      clinicalNote: notes,
    });

    try {
      updateMockCaseNotes(caseId, notes);
    } catch {
      // Bỏ qua đồng bộ phụ mock RAM
    }

    notifyCaseListeners();
    return true;
  }

  /**
   * Hoàn tất ca bệnh
   */
  public static async completeCase(
    ownerId: string,
    caseId: string,
  ): Promise<{ success: boolean; reason?: string }> {
    await this.ensureReady(ownerId);

    // 1. Kiểm tra tồn tại trong SQLite storage
    const caseEntity = await localStorageService.getCaseById(ownerId, caseId);
    if (!caseEntity) {
      // Nếu không có trong storage thì thử kiểm tra mock store
      const mockTarget = findMockCaseById(caseId);
      if (!mockTarget) {
        return { success: false, reason: 'Không tìm thấy ca bệnh.' };
      }
      return completeMockCase(caseId);
    }

    // 2. BR-CASE-01: Yêu cầu ít nhất 1 ảnh CT đính kèm
    const images = await localStorageService.getImagesByCaseId(ownerId, caseId);
    if (!images || images.length === 0) {
      return {
        success: false,
        reason: 'Cần ít nhất 1 ảnh để hoàn tất ca bệnh (BR-CASE-01).',
      };
    }

    // 3. Hoàn tất trong kho lưu trữ mã hóa SQLite
    try {
      await localStorageService.completeCase(ownerId, caseId);
    } catch (err: any) {
      console.warn('[CaseRepository] Lỗi hoàn tất trong kho lưu trữ mã hóa:', err);
      return {
        success: false,
        reason: err?.message || 'Lỗi lưu trạng thái hoàn tất.',
      };
    }

    // 4. Đồng bộ mềm vào mock store nếu ca này cũng đang có trong RAM
    try {
      completeMockCase(caseId);
    } catch {
      // ignore
    }

    notifyCaseListeners();
    return { success: true };
  }

  public static async getExistingImageFingerprints(
    ownerId: string,
    caseId: string,
  ): Promise<{ hashes: Set<string>; nameSizes: Set<string> }> {
    await this.ensureReady(ownerId);
    const existing = await localStorageService.getImagesByCaseId(ownerId, caseId);
    const hashes = new Set<string>();
    const nameSizes = new Set<string>();
    const emptySha = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    existing.forEach((img) => {
      if (img.sha256 && img.sha256 !== emptySha) {
        hashes.add(img.sha256.toLowerCase());
      }
      if (img.originalFileName && img.byteSize > 0) {
        nameSizes.add(`${img.originalFileName.trim().toLowerCase()}::${Math.round(img.byteSize)}`);
      }
    });
    return { hashes, nameSizes };
  }

  /**
   * Đính kèm ảnh CT vào ca bệnh trong vùng lưu trữ an toàn của ứng dụng
   */
  public static async attachCTImage(
    ownerId: string,
    caseId: string,
    imageData: {
      source: 'LIBRARY' | 'CAMERA';
      mimeType: 'image/jpeg' | 'image/png';
      localFileRef: string;
      originalFileName?: string;
      byteSize?: number;
      width?: number;
      height?: number;
      sha256?: string;
    },
  ): Promise<CTImageEntity> {
    await this.ensureReady(ownerId);

    const existingImages = await localStorageService.getImagesByCaseId(ownerId, caseId);
    const orderIndex = existingImages.length + 1;

    let resolvedByteSize = typeof imageData.byteSize === 'number' ? imageData.byteSize : 0;
    let resolvedSha256 = imageData.sha256 || '';
    if ((!resolvedSha256 || resolvedByteSize <= 0) && imageData.localFileRef) {
      const meta = await getLocalFileMetadata(imageData.localFileRef);
      if (meta.exists) {
        if (resolvedByteSize <= 0) resolvedByteSize = meta.byteSize;
        if (!resolvedSha256) resolvedSha256 = meta.sha256;
      }
    }

    const saved = await localStorageService.saveCTImage(ownerId, {
      caseId,
      ownerId,
      imageVersion: 1,
      orderIndex,
      source: imageData.source,
      mimeType: imageData.mimeType,
      width: imageData.width || 512,
      height: imageData.height || 512,
      byteSize: resolvedByteSize,
      sha256: resolvedSha256,
      localFileRef: imageData.localFileRef,
      originalFileName: imageData.originalFileName,
      state: 'ACTIVE',
    });

    notifyCaseListeners();
    return saved;
  }

  /**
   * Lưu kết quả chẩn đoán On-Device AI cho ảnh CT
   */
  public static async saveAIResult(
    ownerId: string,
    imageId: string,
    result: {
      scores: [number, number, number];
      label: 'BENIGN' | 'MALIGNANT' | 'NORMAL';
      durationMs: number;
      modelVersion?: string;
      mode?: 'REAL' | 'MOCK';
      gradcamUri?: string;
      gradcamStatus?: 'PENDING' | 'PASS' | 'ZERO_CAM' | 'UNAVAILABLE' | 'FAIL';
      lungMaskUri?: string;
      suspiciousOverlayUri?: string;
      triPanelUri?: string;
      suspiciousRegions?: any[];
      suspiciousCount?: number;
      lungHotRatio?: number;
      decisionReason?: string;
    },
  ): Promise<AIPredictionResultEntity> {
    await this.ensureReady(ownerId);

    const explanationStatus = result.gradcamStatus || (result.gradcamUri ? 'PASS' : 'UNAVAILABLE');

    const saved = await localStorageService.savePredictionResult(ownerId, {
      imageId,
      imageVersion: 1,
      classificationStatus: 'PASS',
      scores: result.scores,
      label: result.label,
      explanationStatus,
      camRef: result.gradcamUri,
      targetLayer: 'conv5_block3_out',
      lungMaskUri: result.lungMaskUri,
      suspiciousOverlayUri: result.suspiciousOverlayUri,
      triPanelUri: result.triPanelUri,
      suspiciousRegionsJson: result.suspiciousRegions
        ? JSON.stringify(result.suspiciousRegions)
        : undefined,
      suspiciousCount: result.suspiciousCount,
      lungHotRatio: result.lungHotRatio,
      decisionReason: result.decisionReason,
      modelVersion: result.modelVersion || 'Adaptive_ViT_FP32_v1',
      preprocessingVersion: 'Nearest_Float32_v1',
      executionSource: 'LOCAL',
      mode: result.mode || 'REAL',
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: result.durationMs,
      state: 'CURRENT',
    });

    notifyCaseListeners();
    return saved;
  }

  /**
   * Xóa mềm ca bệnh (chuyển vào thùng rác).
   * Trả về kết quả thực từ kho lưu trữ mã hóa, không báo thành công giả theo mock store.
   */
  public static async trashCase(ownerId: string, caseId: string): Promise<boolean> {
    await this.ensureReady(ownerId);

    const storageSuccess = await localStorageService.trashCase(ownerId, caseId);
    if (!storageSuccess) {
      return false;
    }

    try {
      trashMockCase(caseId);
    } catch {
      // ignore RAM mirror
    }
    notifyCaseListeners();
    return true;
  }

  /**
   * CHÍNH SÁCH 4A: Khôi phục ca bệnh từ thùng rác.
   * Tự động khôi phục bệnh nhân cha nếu bệnh nhân cha đang trong thùng rác.
   */
  public static async restoreCase(ownerId: string, caseId: string): Promise<boolean> {
    await this.ensureReady(ownerId);

    const storageSuccess = await localStorageService.restoreCase(ownerId, caseId);
    if (!storageSuccess) {
      return false;
    }

    try {
      restoreMockCase(caseId);
    } catch {
      // ignore RAM mirror
    }
    notifyCaseListeners();
    return true;
  }

  /**
   * Khôi phục nhiều ca bệnh cùng lúc từ thùng rác.
   */
  public static async restoreMultipleCases(
    ownerId: string,
    caseIds: string[],
  ): Promise<{ restoredCount: number; failedIds: string[] }> {
    await this.ensureReady(ownerId);
    let restoredCount = 0;
    const failedIds: string[] = [];

    for (const caseId of caseIds) {
      try {
        const ok = await localStorageService.restoreCase(ownerId, caseId);
        if (ok) {
          restoredCount += 1;
          try {
            restoreMockCase(caseId);
          } catch {
            // ignore
          }
        } else {
          failedIds.push(caseId);
        }
      } catch {
        failedIds.push(caseId);
      }
    }

    if (restoredCount > 0) {
      notifyCaseListeners();
    }
    return { restoredCount, failedIds };
  }

  /**
   * Xóa vĩnh viễn ca bệnh (Hard Delete):
   * Xóa hồ sơ, giải phóng toàn bộ file vật lý (ảnh CT, Grad-CAM, báo cáo PDF), ghi chú lát cắt,
   * xóa bản ghi SQLite và tạo tombstone đồng bộ xóa lên đám mây.
   */
  public static async hardDeleteCase(ownerId: string, caseId: string): Promise<boolean> {
    await this.ensureReady(ownerId);

    const storageSuccess = await localStorageService.hardDeleteCase(ownerId, caseId);
    if (!storageSuccess) {
      return false;
    }

    try {
      hardDeleteMockCase(caseId);
    } catch {
      // ignore RAM mirror
    }
    notifyCaseListeners();
    return true;
  }

  /**
   * Dọn sạch toàn bộ thùng rác ca bệnh (Empty Case Trash):
   * Xóa vĩnh viễn tất cả ca bệnh đang ở trạng thái TRASHED.
   */
  public static async emptyTrash(
    ownerId: string,
  ): Promise<{ casesCount: number; failedIds: string[] }> {
    await this.ensureReady(ownerId);
    const trashedCases = await localStorageService.getCases(ownerId, undefined, true);
    const targets = trashedCases.filter((c) => c.status === 'TRASHED');

    let deletedCount = 0;
    const failedIds: string[] = [];
    for (const c of targets) {
      try {
        const ok = await localStorageService.hardDeleteCase(ownerId, c.caseId);
        if (ok) {
          deletedCount += 1;
        } else {
          failedIds.push(c.caseId);
        }
      } catch (err) {
        console.warn(`[CaseRepository] Lỗi dọn thùng rác ca ${c.caseId}:`, err);
        failedIds.push(c.caseId);
      }
      try {
        hardDeleteMockCase(c.caseId);
      } catch {
        // ignore
      }
    }

    if (deletedCount > 0) {
      notifyCaseListeners();
    }
    return { casesCount: deletedCount, failedIds };
  }

  /**
   * CHÍNH SÁCH 1A & 2A: Xóa lát cắt ảnh CT khỏi ca bệnh
   * Chặn không cho xóa nếu ca bệnh đã Hoàn tất (COMPLETED).
   */
  public static async removeCTImage(
    ownerId: string,
    caseId: string,
    imageId: string,
  ): Promise<{ success: boolean; reason?: string }> {
    await this.ensureReady(ownerId);

    const caseEntity = await localStorageService.getCaseById(ownerId, caseId);
    if (caseEntity && caseEntity.status === 'COMPLETED') {
      return {
        success: false,
        reason: 'Không thể xóa ảnh của ca bệnh đã hoàn tất (Chính sách 1A).',
      };
    }

    try {
      await localStorageService.removeCTImage(ownerId, imageId);
    } catch (err: any) {
      console.warn('[CaseRepository] Lỗi xóa ảnh trong storage:', err);
    }

    removeMockCaseImage(caseId, imageId);
    notifyCaseListeners();
    return { success: true };
  }

  /**
   * CHÍNH SÁCH 3A: Quản lý và lưu trữ báo cáo PDF bền vững theo từng ca
   */
  public static async saveExportedPdf(
    ownerId: string,
    caseId: string,
    pdf: {
      id: string;
      fileName: string;
      fileUri: string;
      createdAt: string;
      fileSize: string;
      byteSize?: number;
      sha256?: string;
      language: 'vi' | 'en';
      hasGradCam: boolean;
    },
    version?: string,
  ): Promise<ExportedPdfEntity> {
    await this.ensureReady(ownerId);
    const entity: ExportedPdfEntity = {
      id: pdf.id,
      caseId,
      ownerId,
      fileName: pdf.fileName,
      fileUri: pdf.fileUri,
      createdAt: pdf.createdAt,
      fileSize: pdf.fileSize,
      byteSize: pdf.byteSize,
      sha256: pdf.sha256,
      language: pdf.language,
      hasGradCam: pdf.hasGradCam,
      version,
    };
    return await localStorageService.saveExportedPdf(ownerId, entity);
  }

  public static async getExportedPdfsByCaseId(
    ownerId: string,
    caseId: string,
  ): Promise<ExportedPdfEntity[]> {
    await this.ensureReady(ownerId);
    return await localStorageService.getExportedPdfsByCaseId(ownerId, caseId);
  }

  public static async deleteExportedPdf(
    ownerId: string,
    pdfId: string,
  ): Promise<string | undefined> {
    await this.ensureReady(ownerId);
    return await localStorageService.deleteExportedPdf(ownerId, pdfId);
  }

  public static async markExportedPdfCloudBackedUp(
    ownerId: string,
    pdfId: string,
    cloudStoragePath: string,
    backedUpAt: string,
    metadata?: { byteSize?: number; sha256?: string },
  ): Promise<boolean> {
    await this.ensureReady(ownerId);
    return await localStorageService.markExportedPdfCloudBackedUp(
      ownerId,
      pdfId,
      cloudStoragePath,
      backedUpAt,
      metadata,
    );
  }

  /**
   * UI-10: Quản lý ghi chú & đánh dấu thủ công của bác sĩ trên từng lát cắt CT
   */
  public static async getSliceAnnotations(
    ownerId: string,
    imageId: string,
  ): Promise<SliceAnnotationEntity[]> {
    await this.ensureReady(ownerId);
    return await localStorageService.getSliceAnnotations(ownerId, imageId);
  }

  public static async addSliceAnnotation(
    ownerId: string,
    imageId: string,
    xRatio: number,
    yRatio: number,
    note: string,
  ): Promise<SliceAnnotationEntity> {
    await this.ensureReady(ownerId);
    const entity: SliceAnnotationEntity = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      imageId,
      ownerId,
      xRatio: Math.max(0.02, Math.min(0.98, xRatio)),
      yRatio: Math.max(0.02, Math.min(0.98, yRatio)),
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    return await localStorageService.saveSliceAnnotation(ownerId, entity);
  }

  public static async deleteSliceAnnotation(
    ownerId: string,
    annotationId: string,
  ): Promise<boolean> {
    await this.ensureReady(ownerId);
    return await localStorageService.deleteSliceAnnotation(ownerId, annotationId);
  }

  /**
   * CN6: Quản lý phản hồi kết quả AI độc lập cho từng lát cắt & phiên bản kết quả AI.
   */
  public static async getAIFeedbackForResult(
    ownerId: string,
    imageId: string,
    resultId: string,
  ): Promise<AIFeedbackEntity | null> {
    await this.ensureReady(ownerId);
    return await localStorageService.getAIFeedbackForResult(ownerId, imageId, resultId);
  }

  public static async getAIFeedbacksByCaseId(
    ownerId: string,
    caseId: string,
  ): Promise<AIFeedbackEntity[]> {
    await this.ensureReady(ownerId);
    return await localStorageService.getAIFeedbacksByCaseId(ownerId, caseId);
  }

  public static async saveAIFeedback(
    ownerId: string,
    input: SaveAIFeedbackInput,
  ): Promise<AIFeedbackEntity> {
    await this.ensureReady(ownerId);
    if (!ownerId) {
      throw new Error('Thiếu mã định danh người dùng để lưu phản hồi AI.');
    }
    if (!input.caseId || !input.imageId || !input.resultId) {
      throw new Error('Thiếu liên kết ca bệnh / ảnh CT / kết quả AI hợp lệ.');
    }
    const saved = await localStorageService.saveAIFeedback(ownerId, input);
    notifyCaseListeners();
    return saved;
  }
}
