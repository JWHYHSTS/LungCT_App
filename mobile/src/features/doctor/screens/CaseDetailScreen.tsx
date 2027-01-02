import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  BottomSheet,
  Button,
  Dialog,
  Divider,
  EmptyState,
  IconButton,
  ImageTile,
  ProgressBar,
  StatusBadge,
  TextField,
  TopBar,
} from '../../../ui/components';
import { Icon } from '../../../ui/icons';
import { findCaseById, subscribeDoctorStore, type MockCase } from '../../../mocks';
import { CaseRepository, subscribeCaseRepository } from '../../../services/storage';
import { deletePhysicalFile } from '../../../services/storage/fileUtil';
import { useAuth } from '../../../features/auth';
import {
  InvalidPickedImageItem,
  pickImageFromDevice,
  pickMultipleImagesFromDevice,
  runNativePipelineFromFilePath,
  takePhotoWithCamera,
} from '../../../services/ai/onDevicePipeline';
import {
  AnnotatedMultiPickItem,
  annotatePickedImagesForDuplicates,
  BatchQueueProgress,
  BatchSliceTarget,
  runSequentialBatchAnalysis,
} from '../../../services/ai/batchAnalysisQueue';
import { SyncCenterModal } from '../components/SyncCenterModal';
import { MultiImagePreviewModal } from '../components/MultiImagePreviewModal';

export interface CaseDetailScreenProps {
  caseId: string;
  onBack: () => void;
  onNavigateToImageResult: (caseId: string, imageIndex: number) => void;
  onNavigateToExportPdf: (caseId: string) => void;
}

/**
 * SCR-C02 (15-case-detail): Màn hình Chi tiết ca / Biên tập nháp (Trung tâm xử lý ca).
 * - Đa ngôn ngữ qua useTranslation('doctor_detail').
 * - Đầu ca: Mã ca, Bệnh nhân, Ngày chụp, Trạng thái ca (DRAFT, COMPLETED, PARTIAL).
 * - Thêm ảnh: Mở BottomSheet chọn nguồn (Thư viện / Camera) -> Thêm ảnh giả lập.
 * - Lưới ảnh: Hiển thị các lát cắt qua component ImageTile (tách rõ pass/passNoCam/fail/mock).
 * - Nhận xét: Tự lưu với nhãn "Đã lưu lúc hh:mm", lưu có mã hóa vào kho lưu trữ cục bộ.
 * - Xuất PDF: Điều hướng tới SCR-D01.
 * - Hoàn tất ca: Bị DISABLED kèm lý do rõ ràng khi 0 ảnh hoặc có ảnh RUNNING (BR-CASE-01).
 *   Khi bấm hoàn tất -> Mở Modal xác nhận tổng kết trạng thái từng ảnh (SCR-C05 / MSG-12).
 */
export const CaseDetailScreen: React.FC<CaseDetailScreenProps> = ({
  caseId,
  onBack,
  onNavigateToImageResult,
  onNavigateToExportPdf,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user, isOnline } = useAuth();
  const ownerId = user?.id || '';

  const [currentCase, setCurrentCase] = useState<MockCase | undefined>(() => findCaseById(caseId));
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [notesText, setNotesText] = useState(currentCase?.notes ?? '');
  const [notesSaveStatus, setNotesSaveStatus] = useState<string>(
    currentCase?.notesSavedAt
      ? t('doctor_detail.case_notes_saved_prefix', { time: currentCase.notesSavedAt })
      : '',
  );

  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    let isMounted = true;

    const loadFromStorage = async () => {
      try {
        const stored = await CaseRepository.getCaseById(ownerId, caseId);
        if (isMounted && stored) {
          setCurrentCase(stored);
          if (stored.notes !== undefined) {
            setNotesText(stored.notes);
            if (stored.notesSavedAt) {
              setNotesSaveStatus(
                t('doctor_detail.case_notes_saved_prefix', { time: stored.notesSavedAt }),
              );
            }
          }
        }
      } catch (err) {
        console.warn('[CaseDetailScreen] Lỗi nạp ca bệnh từ kho mã hóa:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadFromStorage();

    const unsubRepo = subscribeCaseRepository(() => {
      loadFromStorage();
    });
    const unsubMock = subscribeDoctorStore(() => {
      const updated = findCaseById(caseId);
      if (isMounted && updated) {
        setCurrentCase(updated);
        if (updated.notes !== undefined) {
          setNotesText(updated.notes);
          if (updated.notesSavedAt) {
            setNotesSaveStatus(
              t('doctor_detail.case_notes_saved_prefix', { time: updated.notesSavedAt }),
            );
          }
        }
      }
    });

    return () => {
      isMounted = false;
      unsubRepo();
      unsubMock();
    };
  }, [caseId, ownerId, t]);

  const [showAddImageSheet, setShowAddImageSheet] = useState(false);
  const [showCompleteConfirmModal, setShowCompleteConfirmModal] = useState(false);
  const [showMenuOptionsDialog, setShowMenuOptionsDialog] = useState(false);
  const [showTrashConfirmDialog, setShowTrashConfirmDialog] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<{ id: string; index: number } | null>(null);

  // CN3: Chọn nhiều ảnh & xem trước
  const [multiPreviewVisible, setMultiPreviewVisible] = useState(false);
  const [multiPreviewItems, setMultiPreviewItems] = useState<AnnotatedMultiPickItem[]>([]);
  const [multiInvalidItems, setMultiInvalidItems] = useState<InvalidPickedImageItem[]>([]);
  const [isSavingMulti, setIsSavingMulti] = useState(false);

  // CN3: Hàng đợi phân tích AI tuần tự trên thiết bị
  const batchStopRequestedRef = useRef(false);
  const [batchProgress, setBatchProgress] = useState<BatchQueueProgress | null>(null);
  const [batchFailedIds, setBatchFailedIds] = useState<string[]>([]);

  const [noticeDialog, setNoticeDialog] = useState<{
    visible: boolean;
    title: string;
    body: string;
    onClose?: () => void;
  }>({ visible: false, title: '', body: '' });

  // Đang tải dữ liệu từ kho lưu trữ
  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
        <TopBar title={t('doctor_detail.case_detail_title')} type="stack" onBackPress={onBack} />
      </View>
    );
  }

  // Xử lý khi không tìm thấy ca bệnh sau khi nạp xong
  if (!currentCase) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
        <TopBar title={t('doctor_detail.case_not_found_title')} type="stack" onBackPress={onBack} />
        <View style={[styles.centerBox, { padding: spacing.lg }]}>
          <EmptyState
            title={t('doctor_detail.case_not_found_title')}
            body={t('doctor_detail.case_not_found_body')}
            type="noData"
            actionLabel={t('doctor_detail.case_not_found_back')}
            onActionPress={onBack}
          />
        </View>
      </View>
    );
  }

  const isCompleted = currentCase.status === 'COMPLETED';
  const isTrashed = Boolean(currentCase.isTrashed);

  // Điều kiện hoàn tất ca (BR-CASE-01)
  const isImageEmpty = currentCase.images.length === 0;
  const isBatchRunning = Boolean(batchProgress?.isRunning);
  const isRunning = isBatchRunning || currentCase.images.some((img) => img.status === 'running');
  const canComplete = !isImageEmpty && !isRunning && currentCase.status === 'DRAFT' && !isTrashed;

  const analyzedSliceCount = currentCase.images.filter(
    (img) => img.status === 'pass' || img.status === 'passNoCam',
  ).length;
  const failedSliceCount = currentCase.images.filter(
    (img) => img.status === 'fail' || batchFailedIds.includes(img.id),
  ).length;
  const pendingSliceCount = currentCase.images.filter(
    (img) => img.status === 'pending' && !batchFailedIds.includes(img.id),
  ).length;

  const completeDisabledReason = isImageEmpty
    ? t('doctor_detail.case_complete_disabled_reason')
    : isRunning
      ? t(
          'doctor_detail.case_complete_running_reason',
          'Đang phân tích — chờ xong hoặc dừng trước khi hoàn tất.',
        )
      : isTrashed
        ? t('doctor_detail.case_complete_trashed_reason', 'Ca đang trong thùng rác, chỉ xem được.')
        : currentCase.status !== 'DRAFT'
          ? t('doctor_detail.case_complete_already_reason', 'Ca đã hoàn tất trước đó.')
          : undefined;

  const handleConfirmDeleteImage = async () => {
    if (!imageToDelete || !currentCase) return;
    const { id, index } = imageToDelete;
    setImageToDelete(null);

    const res = await CaseRepository.removeCTImage(ownerId, currentCase.id, id);
    if (!res.success) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_image_delete_error', 'Không thể xóa ảnh'),
        body: res.reason || t('doctor_detail.case_image_delete_error_body', 'Không xóa được ảnh CT.'),
      });
      return;
    }

    setNoticeDialog({
      visible: true,
      title: t('doctor_detail.case_image_deleted_title', 'Đã xóa lát cắt'),
      body: t('doctor_detail.case_image_deleted_body', {
        index,
        defaultValue: `Đã xóa lát cắt #${index} khỏi ca bệnh và giải phóng dung lượng bộ nhớ.`,
      }),
    });
  };

  // Xử lý lưu nhận xét và mã hóa xuống kho lưu trữ
  const handleSaveNotes = async () => {
    await CaseRepository.updateCaseNotes(ownerId, currentCase.id, notesText);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setNotesSaveStatus(t('doctor_detail.case_notes_saved_prefix', { time: timeStr }));
  };

  // Thêm ảnh từ Thư viện / Camera
  const handleSelectImageSource = async (source: 'gallery' | 'camera') => {
    setShowAddImageSheet(false);
    try {
      const picked =
        source === 'camera' ? await takePhotoWithCamera() : await pickImageFromDevice();

      if (picked.canceled || !picked.uri) {
        return;
      }

      // Đính kèm ảnh thực tế vào kho lưu trữ mã hóa SQLite (không dùng mock fallback giả)
      await CaseRepository.attachCTImage(ownerId, currentCase.id, {
        source: source === 'camera' ? 'CAMERA' : 'LIBRARY',
        mimeType: 'image/jpeg',
        localFileRef: picked.filePath || picked.uri,
        originalFileName: picked.name,
        byteSize: picked.size ? Math.round(picked.size) : undefined,
      });

      const refreshed = await CaseRepository.getCaseById(ownerId, currentCase.id);
      if (refreshed) {
        setCurrentCase(refreshed);
      }

      setNoticeDialog({
        visible: true,
        title:
          source === 'camera'
            ? t('doctor_detail.case_photo_taken_title', 'Đã chụp ảnh CT thành công')
            : t('doctor_detail.case_file_loaded_title', 'Đã nạp tệp ảnh thực tế'),
        body: t('doctor_detail.case_image_loaded_body', {
          name: picked.name ?? 'CT_Slice.jpg',
          defaultValue: `Đã nạp tệp: ${picked.name ?? 'CT_Slice.jpg'}.\nẢnh đã được lưu an toàn trong thư mục ứng dụng và sẵn sàng để phân tích On-Device AI.`,
        }),
      });
      return;
    } catch (err: unknown) {
      console.warn(`[CaseDetailScreen] Lỗi ${source === 'camera' ? 'máy ảnh' : 'chọn ảnh'}:`, err);
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_image_load_error_title', 'Không thể nạp ảnh CT'),
        body:
          err instanceof Error && err.message
            ? err.message
            : t(
                'doctor_detail.case_image_load_error_body',
                'Không thể truy cập ảnh từ thiết bị hoặc máy ảnh. Vui lòng kiểm tra quyền ứng dụng và thử lại.',
              ),
      });
    }
  };

  // CN3.1: Chọn nhiều ảnh CT từ thư viện, kiểm tra định dạng/kích thước/trùng lặp và mở xem trước
  const handlePickMultipleImages = async () => {
    setShowAddImageSheet(false);
    try {
      const result = await pickMultipleImagesFromDevice();
      if (result.canceled) return;

      if (result.validImages.length === 0 && result.invalidImages.length > 0) {
        setNoticeDialog({
          visible: true,
          title: t('multi_image.all_invalid_title', 'Không có ảnh hợp lệ'),
          body: result.invalidImages.map((inv) => `• ${inv.name}: ${inv.reason}`).join('\n'),
        });
        return;
      }

      if (result.validImages.length === 0) return;

      const { hashes, nameSizes } = await CaseRepository.getExistingImageFingerprints(
        ownerId,
        currentCase.id,
      );
      const annotated = annotatePickedImagesForDuplicates(result.validImages, hashes, nameSizes);
      setMultiPreviewItems(annotated);
      setMultiInvalidItems(result.invalidImages);
      setMultiPreviewVisible(true);
    } catch (err: unknown) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_image_load_error_title', 'Không thể nạp ảnh CT'),
        body:
          err instanceof Error
            ? err.message
            : 'Không thể mở trình chọn nhiều ảnh. Vui lòng thử lại.',
      });
    }
  };

  const handleToggleMultiItem = (index: number) => {
    setMultiPreviewItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, selected: !item.selected } : item)),
    );
  };

  const handleCancelMultiPreview = async () => {
    const filesToClean = multiPreviewItems.map((it) => it.filePath);
    setMultiPreviewVisible(false);
    setMultiPreviewItems([]);
    setMultiInvalidItems([]);
    for (const f of filesToClean) {
      try {
        await deletePhysicalFile(f);
      } catch {
        // ignore
      }
    }
  };

  const handleConfirmAddMultipleImages = async () => {
    const selected = multiPreviewItems.filter((it) => it.selected);
    const unselected = multiPreviewItems.filter((it) => !it.selected);
    if (selected.length === 0) return;

    setIsSavingMulti(true);
    try {
      let addedCount = 0;
      for (const item of selected) {
        await CaseRepository.attachCTImage(ownerId, currentCase.id, {
          source: 'LIBRARY',
          mimeType: item.mimeType,
          localFileRef: item.filePath,
          originalFileName: item.name,
          byteSize: Math.round(item.size),
          width: item.width,
          height: item.height,
          sha256: item.sha256,
        });
        addedCount += 1;
      }

      // Xóa các tệp tạm bị người dùng bỏ chọn để tránh rác bộ nhớ
      for (const item of unselected) {
        try {
          await deletePhysicalFile(item.filePath);
        } catch {
          // ignore
        }
      }

      const refreshed = await CaseRepository.getCaseById(ownerId, currentCase.id);
      if (refreshed) setCurrentCase(refreshed);

      setMultiPreviewVisible(false);
      setMultiPreviewItems([]);
      setMultiInvalidItems([]);

      const skippedMsg =
        multiInvalidItems.length > 0
          ? `\n(${multiInvalidItems.length} tệp không hợp lệ đã bị loại bỏ trước đó.)`
          : '';
      setNoticeDialog({
        visible: true,
        title: t('multi_image.added_success_title', 'Đã thêm ảnh CT vào ca bệnh'),
        body: t('multi_image.added_success_body', {
          count: addedCount,
          defaultValue: `Đã lưu an toàn ${addedCount} ảnh CT mới vào ca ${currentCase.caseCode}.${skippedMsg}`,
        }),
      });
    } catch (err: unknown) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_image_load_error_title', 'Không thể nạp ảnh CT'),
        body: err instanceof Error ? err.message : 'Lỗi khi lưu danh sách ảnh vào kho mã hóa.',
      });
    } finally {
      setIsSavingMulti(false);
    }
  };

  // CN3.2: Chạy phân tích hàng loạt TUẦN TỰ trên thiết bị (On-Device AI)
  const handleStartBatchAnalysis = async (mode: 'pending' | 'all' | 'failed') => {
    if (isBatchRunning || isTrashed || isCompleted) return;

    const targetImages = currentCase.images.filter((img) => {
      if (mode === 'pending') return img.status === 'pending' || batchFailedIds.includes(img.id);
      if (mode === 'failed') return img.status === 'fail' || batchFailedIds.includes(img.id);
      return true;
    });

    if (targetImages.length === 0) {
      setNoticeDialog({
        visible: true,
        title: t('multi_image.batch_title', 'Phân tích hàng loạt On-Device'),
        body: t(
          'multi_image.batch_nothing_to_run',
          'Không có ảnh phù hợp trong danh sách cần phân tích.',
        ),
      });
      return;
    }

    batchStopRequestedRef.current = false;
    const targets: BatchSliceTarget[] = targetImages.map((img, idx) => ({
      imageId: img.id,
      sliceIndex: img.index || idx + 1,
      filePath: img.filePath,
      uri: img.uri,
    }));

    const finalProgress = await runSequentialBatchAnalysis({
      targets,
      shouldStop: () => batchStopRequestedRef.current,
      onProgress: (p) => setBatchProgress(p),
      analyzeOne: async (target) => {
        const pathToRun = target.filePath || target.uri;
        if (!pathToRun) {
          throw new Error('Không tìm thấy đường dẫn tệp ảnh trên thiết bị.');
        }
        const res = await runNativePipelineFromFilePath(pathToRun);
        const labelUpper =
          res.predictedClass === 'Benign'
            ? 'BENIGN'
            : res.predictedClass === 'Malignant'
              ? 'MALIGNANT'
              : 'NORMAL';

        await CaseRepository.saveAIResult(ownerId, target.imageId, {
          scores: [res.probabilities.Benign, res.probabilities.Malignant, res.probabilities.Normal],
          label: labelUpper,
          durationMs: Math.round(res.latency.totalInferenceMs),
          modelVersion: res.modelVersion,
          mode: 'REAL',
          gradcamUri: res.gradcamUri,
          gradcamStatus: res.gradcamStatus,
          lungMaskUri: res.lungMaskUri,
          suspiciousOverlayUri: res.suspiciousOverlayUri,
          triPanelUri: res.triPanelUri,
          suspiciousRegions: res.suspiciousRegions,
          suspiciousCount: res.suspiciousCount,
          lungHotRatio: res.lungHotRatio,
          decisionReason: res.decisionReason,
        });

        const refreshed = await CaseRepository.getCaseById(ownerId, currentCase.id);
        if (refreshed) setCurrentCase(refreshed);
      },
    });

    setBatchFailedIds(finalProgress.failedImageIds);
    const refreshedFinal = await CaseRepository.getCaseById(ownerId, currentCase.id);
    if (refreshedFinal) setCurrentCase(refreshedFinal);

    const stopNote = finalProgress.stoppedByUser
      ? `\n${t('multi_image.batch_stopped_note', '(Đã dừng hàng đợi an toàn; các kết quả xong vẫn được giữ nguyên.)')}`
      : '';
    setNoticeDialog({
      visible: true,
      title: t('multi_image.batch_done_title', 'Hoàn tất phân tích hàng loạt'),
      body: t('multi_image.batch_done_body', {
        succeeded: finalProgress.succeeded,
        total: finalProgress.total,
        failed: finalProgress.failed,
        pending: finalProgress.pending,
        stopNote,
        defaultValue: `Thành công: ${finalProgress.succeeded}/${finalProgress.total} ảnh · Thất bại: ${finalProgress.failed} · Chưa xử lý: ${finalProgress.pending}.${stopNote}\nKết quả lưu riêng cho từng ảnh CT và chỉ để tham khảo.`,
      }),
    });
  };

  const handleRequestStopBatch = () => {
    batchStopRequestedRef.current = true;
    setBatchProgress((prev) => (prev ? { ...prev, isStopping: true } : prev));
  };

  // Hoàn tất ca bệnh
  const handleConfirmComplete = async () => {
    setShowCompleteConfirmModal(false);
    const res = await CaseRepository.completeCase(ownerId, currentCase.id);
    if (res.success) {
      try {
        const refreshed = await CaseRepository.getCaseById(ownerId, currentCase.id);
        if (refreshed) {
          setCurrentCase(refreshed);
        }
      } catch (e) {
        console.warn('[CaseDetailScreen] Lỗi nạp lại ca sau hoàn tất:', e);
      }
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_completed_success_title', 'Hoàn tất ca bệnh thành công'),
        body: t('doctor_detail.case_completed_success_body', {
          code: currentCase.caseCode,
          defaultValue: `Ca bệnh ${currentCase.caseCode} đã được hoàn tất và lưu trữ an toàn trong kho mã hóa.`,
        }),
      });
    } else {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_completed_fail_title', 'Không thể hoàn tất ca'),
        body: res.reason ?? t('doctor_detail.case_completed_unknown_error', 'Lỗi không xác định.'),
      });
    }
  };

  // Chuyển ca vào thùng rác
  const handleTrashCase = async () => {
    setShowTrashConfirmDialog(false);
    await CaseRepository.trashCase(ownerId, currentCase.id);
    setNoticeDialog({
      visible: true,
      title: t('label.thung_rac'),
      body: t('doctor_detail.case_delete_confirm_body', { code: currentCase.caseCode }),
      onClose: () => {
        setNoticeDialog({ visible: false, title: '', body: '' });
        onBack();
      },
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg.app }]}
    >
      <TopBar
        title={t('doctor_detail.case_detail_title')}
        type="stack"
        onBackPress={onBack}
        rightActions={
          <View style={styles.topBarActions}>
            <IconButton
              name="sync"
              accessibilityLabel="Đồng bộ ca"
              onPress={() => setShowSyncModal(true)}
            />
            <IconButton
              name="more"
              accessibilityLabel={t('doctor_detail.case_menu_title')}
              onPress={() => setShowMenuOptionsDialog(true)}
            />
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner cảnh báo ca bệnh trong thùng rác (Chính sách 4A) */}
        {isTrashed && (
          <Banner
            type="warning"
            title={t(
              'doctor_detail.case_trashed_read_only_banner_title',
              'Ca bệnh trong thùng rác',
            )}
            body={t(
              'doctor_detail.case_trashed_read_only_banner',
              'Ca bệnh này đang ở trong Thùng rác (Chế độ chỉ đọc). Vui lòng khôi phục từ danh sách ca bệnh để tiếp tục chỉnh sửa.',
            )}
            style={{ marginBottom: spacing.md }}
          />
        )}

        {/* Banner thông báo hồ sơ ca bệnh đã hoàn tất - Khóa theo BR-CASE-02 */}
        {isCompleted && !isTrashed && (
          <Banner
            type="info"
            title={t('doctor_detail.case_completed_read_only_banner_title', 'Ca đã hoàn tất')}
            body={t(
              'doctor_detail.case_completed_read_only_banner',
              'Ca đã hoàn tất, chỉ xem được.',
            )}
            style={{ marginBottom: spacing.md }}
          />
        )}

        {/* Thẻ thông tin đầu ca */}
        <View
          style={[
            styles.headerCard,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.lg,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <View style={styles.cardRow}>
            <View style={{ flex: 1 }}>
              <AppText variant="titleM" style={{ color: colors.text.primary }}>
                {currentCase.caseCode}
              </AppText>
              <AppText variant="bodyM" style={{ color: colors.text.link, marginTop: 2 }}>
                {currentCase.patientName} ({currentCase.patientCode})
              </AppText>
            </View>
            <StatusBadge
              label={
                currentCase.status === 'DRAFT'
                  ? t('label.nhap')
                  : currentCase.status === 'COMPLETED'
                    ? t('label.hoan_tat')
                    : t('label.ket_qua_mot_phan')
              }
              tone={
                currentCase.status === 'COMPLETED'
                  ? 'success'
                  : currentCase.status === 'PARTIAL'
                    ? 'warning'
                    : 'neutral'
              }
            />
          </View>

          <Divider style={{ marginVertical: spacing.sm }} />

          <View style={styles.cardMetaRow}>
            <AppText variant="caption" color={colors.text.secondary}>
              {t('doctor_detail.case_capture_date', { date: currentCase.captureDate })}
            </AppText>
            <AppText variant="caption" color={colors.text.secondary}>
              {t('doctor_detail.case_total_images', { count: currentCase.images.length })}
            </AppText>
          </View>
        </View>

        {/* Nút tác vụ chính */}
        <View style={styles.actionButtonsRow}>
          <Button
            label={t('doctor_detail.case_add_image_btn')}
            variant="secondary"
            size="M"
            disabled={isCompleted || isTrashed}
            onPress={() => setShowAddImageSheet(true)}
            style={{ flex: 1, minWidth: 130 }}
          />
          <Button
            label={t('doctor_detail.case_export_pdf_btn')}
            variant="tertiary"
            size="M"
            leadingIcon="pdf-export"
            onPress={() => onNavigateToExportPdf(currentCase.id)}
            style={{ flex: 1, minWidth: 130 }}
          />
        </View>

        {/* Thanh phân tích hàng loạt On-Device AI (CN3.2) */}
        {currentCase.images.length > 0 && !isTrashed && (
          <View
            style={[
              styles.headerCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
                borderRadius: radius.md,
                padding: spacing.md,
                marginTop: spacing.md,
              },
            ]}
          >
            <View style={styles.cardRow}>
              <AppText variant="titleS" style={{ color: colors.text.primary, flex: 1, flexShrink: 1 }}>
                {t('multi_image.batch_title', 'Phân tích hàng loạt On-Device')}
              </AppText>
              <StatusBadge
                label={`${analyzedSliceCount}/${currentCase.images.length} ${t('common.image_unit', 'ảnh')}`}
                tone={analyzedSliceCount === currentCase.images.length ? 'success' : 'neutral'}
              />
            </View>

            <AppText variant="caption" color={colors.text.secondary} style={{ marginTop: 4 }}>
              {t('multi_image.batch_stats_line', {
                succeeded: analyzedSliceCount,
                failed: failedSliceCount,
                pending: pendingSliceCount,
                defaultValue: `Thành công: ${analyzedSliceCount} · Thất bại: ${failedSliceCount} · Chưa xử lý: ${pendingSliceCount} (Xử lý tuần tự từng lát cắt, không tự suy ra chẩn đoán toàn bệnh nhân).`,
              })}
            </AppText>

            {isBatchRunning && batchProgress && (
              <View style={{ marginTop: spacing.sm }}>
                <View style={styles.cardMetaRow}>
                  <AppText variant="labelM" style={{ color: colors.text.link, flex: 1, flexShrink: 1 }}>
                    {batchProgress.isStopping
                      ? t('multi_image.batch_stopping', 'Đang dừng an toàn sau ảnh hiện tại...')
                      : t('multi_image.batch_progress', {
                          current: Math.min(batchProgress.processed + 1, batchProgress.total),
                          total: batchProgress.total,
                          defaultValue: `Đang phân tích ${Math.min(batchProgress.processed + 1, batchProgress.total)}/${batchProgress.total} ảnh...`,
                        })}
                  </AppText>
                  <AppText variant="caption" color={colors.text.secondary} style={{ flexShrink: 0 }}>
                    {Math.round((batchProgress.processed / Math.max(batchProgress.total, 1)) * 100)}
                    %
                  </AppText>
                </View>
                <View style={{ marginTop: 6 }}>
                  <ProgressBar
                    progress={batchProgress.processed / Math.max(batchProgress.total, 1)}
                  />
                </View>
                <View style={{ marginTop: spacing.sm }}>
                  <Button
                    label={t('multi_image.batch_stop_btn', 'Dừng hàng đợi an toàn')}
                    variant="danger"
                    size="M"
                    disabled={batchProgress.isStopping}
                    onPress={handleRequestStopBatch}
                  />
                </View>
              </View>
            )}

            {!isBatchRunning && !isCompleted && (
              <View
                style={{ flexDirection: 'row', gap: 8, marginTop: spacing.sm, flexWrap: 'wrap' }}
              >
                {pendingSliceCount > 0 ? (
                  <Button
                    label={t('multi_image.batch_run_pending', {
                      count: pendingSliceCount,
                      defaultValue: `Phân tích ảnh chưa xử lý (${pendingSliceCount})`,
                    })}
                    variant="primary"
                    size="M"
                    leadingIcon="on-device"
                    onPress={() => handleStartBatchAnalysis('pending')}
                    style={{ flex: 1 }}
                  />
                ) : (
                  <Button
                    label={t('multi_image.batch_run_all', {
                      count: currentCase.images.length,
                      defaultValue: `Phân tích tất cả ảnh (${currentCase.images.length})`,
                    })}
                    variant="secondary"
                    size="M"
                    leadingIcon="on-device"
                    onPress={() => handleStartBatchAnalysis('all')}
                    style={{ flex: 1 }}
                  />
                )}

                {failedSliceCount > 0 && (
                  <Button
                    label={t('multi_image.batch_retry_failed', {
                      count: failedSliceCount,
                      defaultValue: `Thử lại ảnh lỗi (${failedSliceCount})`,
                    })}
                    variant="tertiary"
                    size="M"
                    leadingIcon="retry"
                    onPress={() => handleStartBatchAnalysis('failed')}
                  />
                )}
              </View>
            )}
          </View>
        )}

        {/* Danh sách ảnh lát cắt */}
        <View style={[styles.sectionHeader, { marginTop: spacing.md }]}>
          <AppText variant="titleS" style={{ flexShrink: 1 }}>
            {t('doctor_detail.case_grid_title', { count: currentCase.images.length })}
          </AppText>
          <AppText
            variant="caption"
            color={colors.text.secondary}
            style={{ flexShrink: 1, textAlign: 'right' }}
          >
            {t('doctor_detail.case_grid_hint')}
          </AppText>
        </View>

        {currentCase.images.length === 0 ? (
          <View
            style={[
              styles.emptyImagesBox,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
                borderRadius: radius.md,
                padding: spacing.xl,
              },
            ]}
          >
            <AppText variant="titleS" style={{ color: colors.text.primary, marginBottom: 4 }}>
              {t('doctor_detail.case_empty_images_title')}
            </AppText>
            <AppText
              variant="caption"
              color={colors.text.secondary}
              style={{ textAlign: 'center' }}
            >
              {t('doctor_detail.case_empty_images_body')}
            </AppText>
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {currentCase.images.map((img, idx) => (
              <View key={img.id} style={styles.gridItem}>
                <ImageTile
                  index={idx + 1}
                  status={img.status}
                  aiClass={img.aiClass}
                  thumbnail={img.uri ? { uri: img.uri } : undefined}
                  onPress={() => onNavigateToImageResult(currentCase.id, idx + 1)}
                  style={styles.imageTile}
                />
                {img.hasFeedback && (
                  <View
                    style={[
                      styles.feedbackBadge,
                      {
                        backgroundColor: colors.status.success.fg,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      color={colors.text.inverse}
                      style={{ fontSize: 10, fontWeight: '700' }}
                    >
                      {t('ai_feedback.status_evaluated', 'Đã đánh giá')}
                    </AppText>
                  </View>
                )}
                {!isCompleted && !isTrashed && (
                  <TouchableOpacity
                    style={styles.deleteBadge}
                    onPress={() => setImageToDelete({ id: img.id, index: idx + 1 })}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel={`Xóa lát cắt #${idx + 1}`}
                  >
                    <Icon name="trash" size={13} color={colors.text.inverse} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Nhận xét của Bác sĩ */}
        <View style={[styles.sectionHeader, { marginTop: spacing.lg }]}>
          <AppText variant="titleS" style={{ flexShrink: 1 }}>
            {t('doctor_detail.case_notes_section_title')}
          </AppText>
          <AppText
            variant="caption"
            style={{ color: colors.text.link, flexShrink: 1, textAlign: 'right' }}
          >
            {notesSaveStatus}
          </AppText>
        </View>

        <TextField
          label=""
          value={notesText}
          onChangeText={setNotesText}
          placeholder={t('doctor_detail.case_notes_placeholder')}
          multiline
          numberOfLines={4}
          editable={!isCompleted && !isTrashed}
          helper={
            isCompleted
              ? t(
                  'doctor_detail.case_notes_locked_helper',
                  'Ca đã hoàn tất, không thể sửa nhận xét.',
                )
              : t('doctor_detail.case_notes_helper')
          }
          style={{ marginBottom: spacing.sm }}
        />

        {!isCompleted && !isTrashed && (
          <Button
            label={t('doctor_detail.case_save_notes_btn')}
            variant="tertiary"
            size="M"
            disabled={isCompleted || isTrashed}
            onPress={handleSaveNotes}
            style={{ alignSelf: 'flex-start', marginBottom: spacing.lg }}
          />
        )}

        {/* Nút Hoàn tất ca bệnh (chỉ hiển thị khi ca còn ở trạng thái Nháp) */}
        {!isCompleted && !isTrashed && (
          <View style={{ marginBottom: spacing.xl }}>
            <Button
              label={t('doctor_detail.case_complete_btn')}
              variant="primary"
              size="L"
              disabled={!canComplete}
              onPress={() => setShowCompleteConfirmModal(true)}
            />
            {completeDisabledReason ? (
              <AppText
                variant="caption"
                color={colors.text.secondary}
                style={{ marginTop: spacing.xxs, textAlign: 'center' }}
              >
                {completeDisabledReason}
              </AppText>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* BottomSheet nạp ảnh CT */}
      <BottomSheet
        visible={showAddImageSheet}
        title={t('doctor_detail.case_source_picker_title')}
        onClose={() => setShowAddImageSheet(false)}
      >
        <View style={styles.bottomSheetActions}>
          <Button
            label={t('multi_image.pick_multiple_btn', 'Chọn nhiều ảnh CT từ thư viện')}
            variant="primary"
            leadingIcon="ct-stack"
            onPress={handlePickMultipleImages}
          />
          <Button
            label={t('doctor_detail.case_source_gallery')}
            variant="secondary"
            leadingIcon="image-upload"
            onPress={() => handleSelectImageSource('gallery')}
          />
          <Button
            label={t('doctor_detail.case_source_camera')}
            variant="secondary"
            leadingIcon="camera"
            onPress={() => handleSelectImageSource('camera')}
          />
        </View>
      </BottomSheet>

      <MultiImagePreviewModal
        visible={multiPreviewVisible}
        items={multiPreviewItems}
        invalidItems={multiInvalidItems}
        isSaving={isSavingMulti}
        onToggleItem={handleToggleMultiItem}
        onCancel={handleCancelMultiPreview}
        onConfirm={handleConfirmAddMultipleImages}
      />

      {/* Modal tổng kết hoàn tất ca (SCR-C05 / MSG-12) */}
      <Dialog
        visible={showCompleteConfirmModal}
        type="default"
        title={t('doctor_detail.case_complete_confirm_title')}
        body={t('doctor_detail.case_complete_confirm_body', {
          code: currentCase.caseCode,
          count: currentCase.images.length,
        })}
        confirmLabel={t('doctor_detail.case_complete_confirm_btn')}
        cancelLabel={t('doctor_detail.case_complete_confirm_cancel')}
        onConfirm={handleConfirmComplete}
        onCancel={() => setShowCompleteConfirmModal(false)}
      />

      {/* Menu tùy chọn ... */}
      <Dialog
        visible={showMenuOptionsDialog}
        type="destructive"
        title={t('doctor_detail.case_menu_title')}
        body={t('doctor_detail.case_menu_body')}
        confirmLabel={t('doctor_detail.case_menu_delete')}
        cancelLabel={t('doctor_detail.common_dialog_cancel')}
        stackedActions
        onConfirm={() => {
          setShowMenuOptionsDialog(false);
          setShowTrashConfirmDialog(true);
        }}
        onCancel={() => setShowMenuOptionsDialog(false)}
      />

      {/* Dialog xác nhận chuyển thùng rác */}
      <Dialog
        visible={showTrashConfirmDialog}
        type="destructive"
        title={t('doctor_detail.case_delete_confirm_title')}
        body={t('doctor_detail.case_delete_confirm_body', { code: currentCase.caseCode })}
        confirmLabel={t('label.thung_rac')}
        cancelLabel={t('doctor_detail.common_dialog_cancel')}
        onConfirm={handleTrashCase}
        onCancel={() => setShowTrashConfirmDialog(false)}
      />

      {/* Dialog xác nhận xóa ảnh lát cắt (Chính sách 1A & 2A) */}
      <Dialog
        visible={Boolean(imageToDelete)}
        type="destructive"
        title={t('doctor_detail.case_image_delete_title', 'Xóa lát cắt CT này?')}
        body={t('doctor_detail.case_image_delete_body', {
          index: imageToDelete?.index,
          defaultValue: `Bạn có chắc chắn muốn xóa lát cắt #${imageToDelete?.index}? Kết quả AI tương ứng sẽ bị hủy và tệp ảnh sẽ được giải phóng khỏi bộ nhớ máy.`,
        })}
        confirmLabel={t('common.delete', 'Xóa')}
        cancelLabel={t('doctor_detail.common_dialog_cancel', 'Hủy')}
        onConfirm={handleConfirmDeleteImage}
        onCancel={() => setImageToDelete(null)}
      />

      {/* Thông báo kết quả */}
      <Dialog
        visible={noticeDialog.visible}
        type="default"
        title={noticeDialog.title}
        body={noticeDialog.body}
        confirmLabel={t('doctor_detail.common_dialog_close')}
        cancelLabel={null}
        onConfirm={() => {
          if (noticeDialog.onClose) {
            noticeDialog.onClose();
          } else {
            setNoticeDialog({ visible: false, title: '', body: '' });
          }
        }}
        onCancel={() => {
          if (noticeDialog.onClose) {
            noticeDialog.onClose();
          } else {
            setNoticeDialog({ visible: false, title: '', body: '' });
          }
        }}
      />

      <SyncCenterModal
        visible={showSyncModal}
        ownerId={ownerId}
        isOnline={isOnline}
        onClose={() => setShowSyncModal(false)}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerCard: {
    borderWidth: 1,
  },
  cardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    width: 120,
    maxWidth: 120,
    position: 'relative',
  },
  imageTile: {
    width: 120,
    maxWidth: 120,
  },
  deleteBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(211, 47, 47, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 3,
  },
  feedbackBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    zIndex: 9,
    elevation: 2,
  },
  emptyImagesBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSheetActions: {
    gap: 12,
    paddingVertical: 8,
  },
});
