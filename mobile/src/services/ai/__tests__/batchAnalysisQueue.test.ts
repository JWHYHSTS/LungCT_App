import {
  annotatePickedImagesForDuplicates,
  BatchQueueProgress,
  runSequentialBatchAnalysis,
} from '../batchAnalysisQueue';
import type { PickedMultiImageItem } from '../onDevicePipeline';

describe('CN3 — Multi-CT Image Duplicate Detection & Sequential Batch Queue', () => {
  test('1. Phát hiện chính xác ảnh trùng với ảnh đã có trong ca và trùng trong cùng đợt chọn (SHA-256)', () => {
    const hashA = 'a'.repeat(64);
    const hashB = 'b'.repeat(64);
    const picked: PickedMultiImageItem[] = [
      {
        uri: 'file:///ct1.jpg',
        filePath: '/ct1.jpg',
        name: 'slice_1.jpg',
        size: 12000,
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        sha256: hashA,
      },
      {
        uri: 'file:///ct2.jpg',
        filePath: '/ct2.jpg',
        name: 'slice_2.jpg',
        size: 15000,
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        sha256: hashB,
      },
      {
        uri: 'file:///ct2_copy.jpg',
        filePath: '/ct2_copy.jpg',
        name: 'slice_2_copy.jpg',
        size: 15000,
        mimeType: 'image/jpeg',
        width: 512,
        height: 512,
        sha256: hashB,
      },
    ];

    const res = annotatePickedImagesForDuplicates(picked, new Set([hashA]));
    expect(res[0].isDuplicateExisting).toBe(true);
    expect(res[0].selected).toBe(false);
    expect(res[1].isDuplicateExisting).toBe(false);
    expect(res[1].isDuplicateInBatch).toBe(false);
    expect(res[1].selected).toBe(true);
    expect(res[2].isDuplicateInBatch).toBe(true);
    expect(res[2].selected).toBe(false);
  });

  test('2. Hàng đợi phân tích chạy TUẦN TỰ (concurrency = 1) và báo cáo tiến độ chính xác', async () => {
    let activeCount = 0;
    let maxConcurrent = 0;
    const snapshots: BatchQueueProgress[] = [];

    const finalState = await runSequentialBatchAnalysis({
      targets: [
        { imageId: 'img-1', sliceIndex: 1, filePath: '/a.jpg' },
        { imageId: 'img-2', sliceIndex: 2, filePath: '/b.jpg' },
        { imageId: 'img-3', sliceIndex: 3, filePath: '/c.jpg' },
      ],
      shouldStop: () => false,
      onProgress: (p) => snapshots.push(p),
      analyzeOne: async () => {
        activeCount += 1;
        maxConcurrent = Math.max(maxConcurrent, activeCount);
        await new Promise((r) => setTimeout(r, 5));
        activeCount -= 1;
      },
    });

    expect(maxConcurrent).toBe(1);
    expect(finalState.succeeded).toBe(3);
    expect(finalState.failed).toBe(0);
    expect(finalState.pending).toBe(0);
    expect(finalState.isRunning).toBe(false);
    expect(snapshots.length).toBeGreaterThanOrEqual(4);
  });

  test('3. Khi một ảnh gặp lỗi, vẫn giữ kết quả ảnh thành công và ghi nhận đúng failedImageIds để thử lại', async () => {
    const finalState = await runSequentialBatchAnalysis({
      targets: [
        { imageId: 'img-ok-1', sliceIndex: 1 },
        { imageId: 'img-fail', sliceIndex: 2 },
        { imageId: 'img-ok-2', sliceIndex: 3 },
      ],
      shouldStop: () => false,
      analyzeOne: async (target) => {
        if (target.imageId === 'img-fail') {
          throw new Error('Lỗi giải mã lát cắt hỏng');
        }
      },
    });

    expect(finalState.succeeded).toBe(2);
    expect(finalState.failed).toBe(1);
    expect(finalState.failedImageIds).toEqual(['img-fail']);
    expect(finalState.errorsByImageId['img-fail']).toContain('hỏng');
  });

  test('4. Dừng hàng đợi an toàn giữa chừng không làm mất ảnh đã phân tích xong', async () => {
    let stopFlag = false;
    const finalState = await runSequentialBatchAnalysis({
      targets: [
        { imageId: 'img-1', sliceIndex: 1 },
        { imageId: 'img-2', sliceIndex: 2 },
        { imageId: 'img-3', sliceIndex: 3 },
      ],
      shouldStop: () => stopFlag,
      analyzeOne: async (target) => {
        if (target.imageId === 'img-1') {
          stopFlag = true;
        }
      },
    });

    expect(finalState.stoppedByUser).toBe(true);
    expect(finalState.succeeded).toBe(1);
    expect(finalState.pending).toBe(2);
    expect(finalState.isRunning).toBe(false);
  });
});
