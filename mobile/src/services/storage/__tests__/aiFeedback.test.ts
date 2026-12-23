import AsyncStorage from '@react-native-async-storage/async-storage';
import { CaseRepository } from '../caseRepository';
import { PatientRepository } from '../patientRepository';
import { localStorageService } from '../index';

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

describe('CN6: Phản hồi kết quả AI độc lập cho từng lát cắt CT', () => {
  const DOC_1 = 'doc-fb-uid-1';
  const DOC_2 = 'doc-fb-uid-2';

  beforeEach(async () => {
    await AsyncStorage.clear();
    (PatientRepository as unknown as { isInitialized: boolean }).isInitialized = false;
    (CaseRepository as unknown as { isInitialized: boolean }).isInitialized = false;
  });

  test('1. Lưu và chỉnh sửa phản hồi riêng biệt cho từng lát cắt, không ghi đè kết quả AI và ghi chú thủ công', async () => {
    const patient = await PatientRepository.addPatient(DOC_1, {
      code: 'BN-FB-01',
      fullName: 'Nguyễn Phản Hồi',
      dob: '10/10/1970',
      gender: 'Nam',
    });
    const caseObj = await CaseRepository.createCase(DOC_1, patient);

    const img1 = await CaseRepository.attachCTImage(DOC_1, caseObj.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/s1.png',
      originalFileName: 's1.png',
    });
    const img2 = await CaseRepository.attachCTImage(DOC_1, caseObj.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/s2.png',
      originalFileName: 's2.png',
    });

    const pred1 = await CaseRepository.saveAIResult(DOC_1, img1.imageId, {
      scores: [0.05, 0.92, 0.03],
      label: 'MALIGNANT',
      durationMs: 1450,
      modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
      gradcamUri: 'file:///sandbox/cam1.png',
      gradcamStatus: 'PASS',
    });
    const pred2 = await CaseRepository.saveAIResult(DOC_1, img2.imageId, {
      scores: [0.02, 0.01, 0.97],
      label: 'NORMAL',
      durationMs: 1200,
      modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
      gradcamStatus: 'UNAVAILABLE',
    });

    // Ghi chú thủ công độc lập
    await CaseRepository.addSliceAnnotation(DOC_1, img1.imageId, 0.3, 0.4, 'Ghi chú thủ công');

    // Lưu phản hồi cho lát cắt 1
    const fb1 = await CaseRepository.saveAIFeedback(DOC_1, {
      caseId: caseObj.id,
      imageId: img1.imageId,
      imageVersion: 1,
      resultId: pred1.resultId,
      modelVersion: pred1.modelVersion,
      classificationFeedback: 'DISAGREE',
      gradcamFeedback: 'NOT_HELPFUL',
      comment: 'Vùng chú ý Grad-CAM nằm ngoài nhu mô phổi',
    });

    expect(fb1.classificationFeedback).toBe('DISAGREE');
    expect(fb1.gradcamFeedback).toBe('NOT_HELPFUL');
    expect(fb1.syncState).toBe('pending');

    // Lát cắt 2 vẫn chưa có phản hồi (không bị lẫn từ lát cắt 1)
    const fb2 = await CaseRepository.getAIFeedbackForResult(DOC_1, img2.imageId, pred2.resultId);
    expect(fb2).toBeNull();

    // Chỉnh sửa phản hồi lát cắt 1 -> giữ nguyên feedbackId & createdAt, cập nhật nội dung
    const fb1Updated = await CaseRepository.saveAIFeedback(DOC_1, {
      caseId: caseObj.id,
      imageId: img1.imageId,
      imageVersion: 1,
      resultId: pred1.resultId,
      modelVersion: pred1.modelVersion,
      classificationFeedback: 'INSUFFICIENT_INFO',
      gradcamFeedback: 'UNABLE_TO_EVALUATE',
      comment: 'Cần đối chiếu thêm lát cắt kế cận',
    });
    expect(fb1Updated.feedbackId).toBe(fb1.feedbackId);
    expect(fb1Updated.createdAt).toBe(fb1.createdAt);
    expect(fb1Updated.classificationFeedback).toBe('INSUFFICIENT_INFO');

    // Kết quả AI gốc & ghi chú thủ công vẫn giữ nguyên 100%
    const latestPred1 = await localStorageService.getLatestPrediction(DOC_1, img1.imageId);
    expect(latestPred1?.label).toBe('MALIGNANT');
    expect(latestPred1?.scores).toEqual([0.05, 0.92, 0.03]);
    expect(await CaseRepository.getSliceAnnotations(DOC_1, img1.imageId)).toHaveLength(1);

    // Case UI mapping hiển thị đúng trạng thái hasFeedback từng lát cắt
    const uiCase = await CaseRepository.getCaseById(DOC_1, caseObj.id);
    const uiSlice1 = uiCase?.images.find((i) => i.id === img1.imageId);
    const uiSlice2 = uiCase?.images.find((i) => i.id === img2.imageId);
    expect(uiSlice1?.hasFeedback).toBe(true);
    expect(uiSlice1?.feedbackStatus).toBe('INSUFFICIENT_INFO');
    expect(uiSlice2?.hasFeedback).toBe(false);
  });

  test('2. Khi chạy lại AI tạo resultId mới, phản hồi cũ vẫn giữ liên kết với resultId ban đầu', async () => {
    const patient = await PatientRepository.addPatient(DOC_1, {
      code: 'BN-FB-02',
      fullName: 'Trần Phiên Bản',
      dob: '05/05/1980',
      gender: 'Nữ',
    });
    const caseObj = await CaseRepository.createCase(DOC_1, patient);
    const img = await CaseRepository.attachCTImage(DOC_1, caseObj.id, {
      source: 'LIBRARY',
      mimeType: 'image/jpeg',
      localFileRef: '/sandbox/v1.jpg',
    });

    const predV1 = await CaseRepository.saveAIResult(DOC_1, img.imageId, {
      scores: [0.8, 0.15, 0.05],
      label: 'BENIGN',
      durationMs: 1100,
    });
    await CaseRepository.saveAIFeedback(DOC_1, {
      caseId: caseObj.id,
      imageId: img.imageId,
      imageVersion: 1,
      resultId: predV1.resultId,
      modelVersion: predV1.modelVersion,
      classificationFeedback: 'AGREE',
    });

    // Chạy lại AI -> sinh resultId mới
    const predV2 = await CaseRepository.saveAIResult(DOC_1, img.imageId, {
      scores: [0.75, 0.2, 0.05],
      label: 'BENIGN',
      durationMs: 1050,
    });
    expect(predV2.resultId).not.toBe(predV1.resultId);

    // Phản hồi cũ vẫn tồn tại đúng với predV1.resultId
    const oldFb = await CaseRepository.getAIFeedbackForResult(DOC_1, img.imageId, predV1.resultId);
    expect(oldFb?.classificationFeedback).toBe('AGREE');

    // Kết quả mới predV2 chưa có phản hồi (trạng thái "Chưa đánh giá")
    const newFb = await CaseRepository.getAIFeedbackForResult(DOC_1, img.imageId, predV2.resultId);
    expect(newFb).toBeNull();
  });

  test('3. Cô lập dữ liệu phản hồi tuyệt đối giữa các tài khoản bác sĩ khác nhau', async () => {
    const p1 = await PatientRepository.addPatient(DOC_1, {
      code: 'BN-ISO-1',
      fullName: 'BN BS1',
      dob: '01/01/1970',
      gender: 'Nam',
    });
    const c1 = await CaseRepository.createCase(DOC_1, p1);
    const img1 = await CaseRepository.attachCTImage(DOC_1, c1.id, {
      source: 'LIBRARY',
      mimeType: 'image/png',
      localFileRef: '/sandbox/iso.png',
    });
    const pred1 = await CaseRepository.saveAIResult(DOC_1, img1.imageId, {
      scores: [0.1, 0.8, 0.1],
      label: 'MALIGNANT',
      durationMs: 900,
    });

    await CaseRepository.saveAIFeedback(DOC_1, {
      caseId: c1.id,
      imageId: img1.imageId,
      imageVersion: 1,
      resultId: pred1.resultId,
      modelVersion: pred1.modelVersion,
      classificationFeedback: 'AGREE',
    });

    // Bác sĩ 2 không thể đọc phản hồi của Bác sĩ 1
    expect(
      await CaseRepository.getAIFeedbackForResult(DOC_2, img1.imageId, pred1.resultId),
    ).toBeNull();
    expect(await CaseRepository.getAIFeedbacksByCaseId(DOC_2, c1.id)).toHaveLength(0);
  });
});
