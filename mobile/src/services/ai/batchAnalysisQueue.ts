import type { PickedMultiImageItem } from './onDevicePipeline';

export interface BatchSliceTarget {
  imageId: string;
  sliceIndex: number;
  filePath?: string;
  uri?: string;
}

export interface BatchQueueProgress {
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  pending: number;
  currentImageId: string | null;
  currentSliceIndex: number | null;
  isRunning: boolean;
  isStopping: boolean;
  stoppedByUser: boolean;
  failedImageIds: string[];
  errorsByImageId: Record<string, string>;
}

export interface AnnotatedMultiPickItem extends PickedMultiImageItem {
  isDuplicateExisting: boolean;
  isDuplicateInBatch: boolean;
  duplicateReason?: string;
  selected: boolean;
}

/**
 * Đánh dấu ảnh trùng lặp theo SHA-256 (hoặc tên + dung lượng khi thiếu SHA-256)
 * so với các ảnh đã có trong ca bệnh và các ảnh cùng đợt chọn.
 */
export function annotatePickedImagesForDuplicates(
  picked: PickedMultiImageItem[],
  existingHashes: Set<string>,
  existingNameSizes?: Set<string>,
): AnnotatedMultiPickItem[] {
  const seenBatchHashes = new Set<string>();
  const seenBatchNameSizes = new Set<string>();

  return picked.map((item) => {
    const hash = (item.sha256 || '').trim().toLowerCase();
    const nameSizeKey = `${item.name.trim().toLowerCase()}::${Math.round(item.size)}`;

    const dupExisting =
      (hash.length === 64 && existingHashes.has(hash)) ||
      Boolean(existingNameSizes && existingNameSizes.has(nameSizeKey));

    const dupBatch =
      (hash.length === 64 && seenBatchHashes.has(hash)) || seenBatchNameSizes.has(nameSizeKey);

    if (hash.length === 64) seenBatchHashes.add(hash);
    seenBatchNameSizes.add(nameSizeKey);

    const duplicateReason = dupExisting
      ? 'Trùng với ảnh đã có trong ca bệnh'
      : dupBatch
        ? 'Trùng lặp trong danh sách vừa chọn'
        : undefined;

    return {
      ...item,
      isDuplicateExisting: dupExisting,
      isDuplicateInBatch: dupBatch,
      duplicateReason,
      // Mặc định bỏ tích ảnh trùng lặp để bác sĩ chủ động quyết định
      selected: !dupExisting && !dupBatch,
    };
  });
}

/**
 * Chạy hàng đợi phân tích AI On-Device TUẦN TỰ từng ảnh (concurrency = 1) để tránh quá tải RAM.
 * - Không xóa kết quả ảnh đã phân tích thành công khi ảnh khác gặp lỗi.
 * - Hỗ trợ dừng an toàn giữa chừng (shouldStop).
 */
export async function runSequentialBatchAnalysis(params: {
  targets: BatchSliceTarget[];
  analyzeOne: (target: BatchSliceTarget) => Promise<void>;
  shouldStop: () => boolean;
  onProgress?: (progress: BatchQueueProgress) => void;
}): Promise<BatchQueueProgress> {
  const { targets, analyzeOne, shouldStop, onProgress } = params;

  const progress: BatchQueueProgress = {
    total: targets.length,
    processed: 0,
    succeeded: 0,
    failed: 0,
    pending: targets.length,
    currentImageId: null,
    currentSliceIndex: null,
    isRunning: targets.length > 0,
    isStopping: false,
    stoppedByUser: false,
    failedImageIds: [],
    errorsByImageId: {},
  };

  const emit = () => {
    if (onProgress) {
      onProgress({
        ...progress,
        failedImageIds: [...progress.failedImageIds],
        errorsByImageId: { ...progress.errorsByImageId },
      });
    }
  };

  emit();

  for (const target of targets) {
    if (shouldStop()) {
      progress.stoppedByUser = true;
      break;
    }

    progress.currentImageId = target.imageId;
    progress.currentSliceIndex = target.sliceIndex;
    emit();

    try {
      await analyzeOne(target);
      progress.succeeded += 1;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      progress.failed += 1;
      progress.failedImageIds.push(target.imageId);
      progress.errorsByImageId[target.imageId] = msg;
    }

    progress.processed += 1;
    progress.pending = Math.max(0, progress.total - progress.processed);

    if (shouldStop() && progress.pending > 0) {
      progress.stoppedByUser = true;
      break;
    }
    emit();
  }

  progress.isRunning = false;
  progress.isStopping = false;
  progress.currentImageId = null;
  progress.currentSliceIndex = null;
  emit();

  return progress;
}
