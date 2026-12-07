import AsyncStorage from '@react-native-async-storage/async-storage';
import { CaseRepository, entityToMockCase } from '../caseRepository';
import type { AIPredictionResultEntity, CaseEntity, CTImageEntity } from '../types';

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

describe('Multi-slice clinical priority & Doctor Manual Slice Annotations (MEM-01 / UI-10)', () => {
  const ownerId = 'doc-multislice-test';

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('entityToMockCase ưu tiên cảnh báo Ác tính khi ca đa lát cắt có >= 1 lát cắt Malignant', () => {
    const caseEntity: CaseEntity = {
      caseId: 'case-multi-1',
      ownerId,
      patientId: 'pat-1',
      caseCode: 'CA-2026-009999',
      scanDate: '2026-12-07',
      status: 'DRAFT',
      isPartial: false,
      revision: 1,
      syncState: 'pending',
      createdAt: '2026-12-07T00:00:00.000Z',
      updatedAt: '2026-12-07T00:00:00.000Z',
    };

    const ctImages: CTImageEntity[] = [
      {
        imageId: 'img-1',
        caseId: 'case-multi-1',
        ownerId,
        imageVersion: 1,
        orderIndex: 0,
        source: 'LIBRARY',
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        byteSize: 120000,
        sha256: 'a'.repeat(64),
        localFileRef: '/data/ct_1.jpg',
        state: 'ACTIVE',
        createdAt: '2026-12-07T00:00:00.000Z',
      },
      {
        imageId: 'img-2',
        caseId: 'case-multi-1',
        ownerId,
        imageVersion: 1,
        orderIndex: 1,
        source: 'LIBRARY',
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        byteSize: 120000,
        sha256: 'b'.repeat(64),
        localFileRef: '/data/ct_2.jpg',
        state: 'ACTIVE',
        createdAt: '2026-12-07T00:01:00.000Z',
      },
      {
        imageId: 'img-3',
        caseId: 'case-multi-1',
        ownerId,
        imageVersion: 1,
        orderIndex: 2,
        source: 'LIBRARY',
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        byteSize: 120000,
        sha256: 'c'.repeat(64),
        localFileRef: '/data/ct_3.jpg',
        state: 'ACTIVE',
        createdAt: '2026-12-07T00:02:00.000Z',
      },
    ];

    const predictions: AIPredictionResultEntity[] = [
      {
        resultId: 'res-1',
        imageId: 'img-1',
        imageVersion: 1,
        classificationStatus: 'PASS',
        scores: [0.02, 0.01, 0.97],
        label: 'NORMAL',
        explanationStatus: 'PASS',
        modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
        preprocessingVersion: '1',
        executionSource: 'LOCAL',
        mode: 'REAL',
        startedAt: '2026-12-07T00:00:00.000Z',
        finishedAt: '2026-12-07T00:00:01.000Z',
        durationMs: 1200,
        state: 'CURRENT',
      },
      {
        resultId: 'res-2',
        imageId: 'img-2',
        imageVersion: 1,
        classificationStatus: 'PASS',
        scores: [0.03, 0.96, 0.01],
        label: 'MALIGNANT',
        explanationStatus: 'PASS',
        modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
        preprocessingVersion: '1',
        executionSource: 'LOCAL',
        mode: 'REAL',
        startedAt: '2026-12-07T00:01:00.000Z',
        finishedAt: '2026-12-07T00:01:01.000Z',
        durationMs: 1300,
        state: 'CURRENT',
      },
      {
        resultId: 'res-3',
        imageId: 'img-3',
        imageVersion: 1,
        classificationStatus: 'PASS',
        scores: [0.91, 0.05, 0.04],
        label: 'BENIGN',
        explanationStatus: 'PASS',
        modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
        preprocessingVersion: '1',
        executionSource: 'LOCAL',
        mode: 'REAL',
        startedAt: '2026-12-07T00:02:00.000Z',
        finishedAt: '2026-12-07T00:02:01.000Z',
        durationMs: 1250,
        state: 'CURRENT',
      },
    ];

    const mapped = entityToMockCase(caseEntity, null, ctImages, predictions);
    expect(mapped.images).toHaveLength(3);
    expect(mapped.aiLabelSummary).toBe('Ác tính');
    expect(mapped.aiScore).toBeCloseTo(0.96, 4);
    expect(mapped.isMock).toBe(false);
  });

  test('lưu, đọc và xóa ghi chú thủ công của bác sĩ theo từng lát cắt CT có mã hóa', async () => {
    const added = await CaseRepository.addSliceAnnotation(
      ownerId,
      'slice-img-45',
      0.42,
      0.58,
      'Nốt mờ kính thùy trên phải ~8mm',
    );
    expect(added.id).toBeTruthy();
    expect(added.xRatio).toBeCloseTo(0.42, 4);
    expect(added.yRatio).toBeCloseTo(0.58, 4);

    const list = await CaseRepository.getSliceAnnotations(ownerId, 'slice-img-45');
    expect(list).toHaveLength(1);
    expect(list[0].note).toBe('Nốt mờ kính thùy trên phải ~8mm');

    const deleted = await CaseRepository.deleteSliceAnnotation(ownerId, added.id);
    expect(deleted).toBe(true);

    const afterDelete = await CaseRepository.getSliceAnnotations(ownerId, 'slice-img-45');
    expect(afterDelete).toHaveLength(0);
  });
});
