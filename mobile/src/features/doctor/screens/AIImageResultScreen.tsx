import React, { useState, useEffect } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  BottomSheet,
  CTImageView,
  Button,
  Dialog,
  Divider,
  EmptyState,
  HeatmapLegend,
  IconButton,
  ScoreCard,
  Segmented,
  Slider,
  StatusBadge,
  TextField,
  TopBar,
} from '../../../ui/components';
import {
  findCaseById,
  subscribeDoctorStore,
  type MockCase,
  type MockCTImage,
} from '../../../mocks';
import {
  runNativePipelineFromFilePath,
  getAvailableTestImages,
  pickImageFromDevice,
  isInferenceRunning,
  releaseNativeInferenceMemory,
  type AvailableTestImage,
} from '../../../services/ai/onDevicePipeline';
import { PipelinePredictionResult } from '../../../services/ai/types';
import {
  SUSPICIOUS_COLOR_MALIGNANT,
  SUSPICIOUS_COLOR_BENIGN,
  SUSPICIOUS_COLOR_NORMAL,
  ANNOTATION_PIN_COLOR,
  ANNOTATION_PIN_ACTIVE,
  ANNOTATION_PIN_WHITE,
} from '../../../ui/theme/heatmap';
import { CaseRepository, subscribeCaseRepository } from '../../../services/storage';
import type {
  AIFeedbackEntity,
  ClassificationFeedbackStatus,
  GradCamFeedbackStatus,
  SliceAnnotationEntity,
} from '../../../services/storage/types';
import { useAuth } from '../../../features/auth';

export interface AIImageResultScreenProps {
  caseId: string;
  initialImageIndex?: number;
  onBack: () => void;
}

/**
 * SCR-R01 (16-ai-image-result): Màn hình Kết quả ảnh AI và Bản đồ nhiệt Grad-CAM.
 * - Điều khiển chuyển lát cắt trước/sau: "Ảnh X/Y · Nguồn".
 * - CTImageView: Khung xem ảnh lát cắt CT y tế kèm lớp nhiệt Grad-CAM, hỗ trợ pinch-zoom / pan.
 * - HeatmapLegend: Chú giải thang màu nhiệt jet gồm 5 mốc theo BR-AI-05.
 * - Segmented: Chuyển đổi giữa [Ảnh gốc] và [Grad-CAM].
 * - Slider: Điều chỉnh độ phủ Grad-CAM (0-100%, bước 5%, mặc định 40%).
 * - ScoreCard: 3 dòng phân loại chuẩn [Benign, Malignant, Normal] theo Q-15.
 * - Trạng thái đặc biệt:
 *   + FAIL (MSG-10): Không hiển thị ScoreCard và Grad-CAM; hiển thị Banner thông báo lỗi hội tụ.
 *   + passNoCam (MSG-11): Vẫn hiển thị ScoreCard nhưng lớp Grad-CAM báo thiếu và hiển thị thông điệp giải thích.
 *   + mock: Có Watermark "ẢNH GIẢ LẬP" và Banner minh bạch chế độ mô phỏng.
 * - Hỗ trợ chọn tệp ảnh CT trực tiếp từ thiết bị (/sdcard/Download, bộ nhớ app).
 */
export const AIImageResultScreen: React.FC<AIImageResultScreenProps> = ({
  caseId,
  initialImageIndex = 1,
  onBack,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user } = useAuth();
  const ownerId = user?.id || '';

  const [currentCase, setCurrentCase] = useState<MockCase | undefined>(() => findCaseById(caseId));
  const [localImages, setLocalImages] = useState<MockCTImage[]>(currentCase?.images ?? []);
  const [analyzedResults, setAnalyzedResults] = useState<Record<string, PipelinePredictionResult>>(
    {},
  );
  const [currentIndex, setCurrentIndex] = useState<number>(initialImageIndex);

  // Trạng thái phóng to / kéo ảnh & ghi chú thủ công của bác sĩ (UI-10)
  const [isCanvasInteracting, setIsCanvasInteracting] = useState(false);
  const [annotationMode, setAnnotationMode] = useState(false);
  const [sliceAnnotations, setSliceAnnotations] = useState<SliceAnnotationEntity[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [pendingAnnotationPoint, setPendingAnnotationPoint] = useState<{
    xRatio: number;
    yRatio: number;
  } | null>(null);
  const [annotationNoteInput, setAnnotationNoteInput] = useState('');

  // CN6: Trạng thái phản hồi kết quả AI độc lập cho từng lát cắt & phiên bản kết quả AI
  const [existingFeedback, setExistingFeedback] = useState<AIFeedbackEntity | null>(null);
  const [fbClassification, setFbClassification] = useState<ClassificationFeedbackStatus | null>(
    null,
  );
  const [fbGradcam, setFbGradcam] = useState<GradCamFeedbackStatus | undefined>(undefined);
  const [fbComment, setFbComment] = useState('');
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);
  const [fbNotice, setFbNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    const loadCase = async () => {
      try {
        const stored = await CaseRepository.getCaseById(ownerId, caseId);
        if (isMounted && stored) {
          setCurrentCase(stored);
          if (stored.images && stored.images.length > 0) {
            setLocalImages(stored.images);
          }
        }
      } catch (e) {
        console.warn('[AIImageResultScreen] Lỗi tải ca từ storage:', e);
      }
    };
    loadCase();

    const unsubRepo = subscribeCaseRepository(loadCase);
    const unsubMock =
      !ownerId || ownerId === 'usr-doc-01'
        ? subscribeDoctorStore(() => {
            const fallback = findCaseById(caseId);
            if (isMounted && fallback) {
              setCurrentCase(fallback);
              if (fallback.images && fallback.images.length > 0) {
                setLocalImages(fallback.images);
              }
            }
          })
        : () => {};

    return () => {
      isMounted = false;
      unsubRepo();
      unsubMock();
    };
  }, [caseId, ownerId]);

  // Giải phóng bộ nhớ trung gian native khi rời màn hình kết quả lát cắt (MEM-01)
  useEffect(() => {
    return () => {
      releaseNativeInferenceMemory().catch(() => {});
    };
  }, []);

  // Nạp danh sách ghi chú thủ công của bác sĩ cho lát cắt hiện hành (UI-10)
  const resolvedActiveImage =
    localImages.length > 0
      ? localImages[Math.max(0, Math.min(currentIndex - 1, localImages.length - 1))]
      : undefined;
  const resolvedActiveImageId = resolvedActiveImage?.id || '';
  const resolvedActiveResultId = resolvedActiveImage?.resultId || '';

  useEffect(() => {
    if (!resolvedActiveImageId) {
      return;
    }
    let active = true;
    CaseRepository.getSliceAnnotations(ownerId, resolvedActiveImageId)
      .then((list) => {
        if (active) {
          setSliceAnnotations(list);
          setSelectedAnnotationId(null);
        }
      })
      .catch(() => {
        if (active) setSliceAnnotations([]);
      });
    return () => {
      active = false;
    };
  }, [ownerId, resolvedActiveImageId]);

  // Nạp phản hồi kết quả AI đúng theo (imageId, resultId) hiện hành (CN6)
  useEffect(() => {
    let active = true;
    const loadFeedback = async () => {
      if (!ownerId || !resolvedActiveImageId || !resolvedActiveResultId) {
        if (active) {
          setExistingFeedback(null);
          setFbClassification(null);
          setFbGradcam(undefined);
          setFbComment('');
          setFbNotice(null);
        }
        return;
      }
      try {
        const fb = await CaseRepository.getAIFeedbackForResult(
          ownerId,
          resolvedActiveImageId,
          resolvedActiveResultId,
        );
        if (active) {
          setExistingFeedback(fb);
          setFbClassification(fb ? fb.classificationFeedback : null);
          setFbGradcam(fb ? fb.gradcamFeedback : undefined);
          setFbComment(fb?.comment || '');
          setFbNotice(null);
        }
      } catch {
        if (active) {
          setExistingFeedback(null);
          setFbClassification(null);
          setFbGradcam(undefined);
          setFbComment('');
        }
      }
    };
    loadFeedback();
    return () => {
      active = false;
    };
  }, [ownerId, resolvedActiveImageId, resolvedActiveResultId]);

  const applyResultToLocalImages = (
    targetId: string,
    result: PipelinePredictionResult,
    savedResultId?: string,
    savedModelVersion?: string,
  ) => {
    setAnalyzedResults((prev) => ({ ...prev, [targetId]: result }));
    setLocalImages((prev) =>
      prev.map((img) =>
        img.id === targetId
          ? {
              ...img,
              status: result.gradcamAvailable
                ? 'pass'
                : result.gradcamStatus === 'ZERO_CAM'
                  ? 'pass'
                  : 'passNoCam',
              hasGradCam: result.gradcamAvailable,
              gradcamUri: result.gradcamUri,
              gradcamStatus: result.gradcamStatus,
              lungMaskUri: result.lungMaskUri,
              suspiciousOverlayUri: result.suspiciousOverlayUri,
              triPanelUri: result.triPanelUri,
              suspiciousCount: result.suspiciousCount,
              lungHotRatio: result.lungHotRatio,
              decisionReason: result.decisionReason,
              suspiciousRegions: result.suspiciousRegions,
              resultId: savedResultId ?? img.resultId,
              modelVersion: savedModelVersion ?? img.modelVersion ?? 'Adaptive-AACNN-ViT-FP32-v1',
              hasFeedback:
                savedResultId && savedResultId !== img.resultId ? false : img.hasFeedback,
              scores: {
                benign: result.probabilities.Benign,
                malignant: result.probabilities.Malignant,
                normal: result.probabilities.Normal,
              },
              aiClass: (result.predictedClass.charAt(0).toUpperCase() +
                result.predictedClass.slice(1).toLowerCase()) as any,
            }
          : img,
      ),
    );
  };

  const [viewMode, setViewMode] = useState<string>('cam'); // 'orig' | 'cam'
  const [camOpacity, setCamOpacity] = useState<number>(40);

  const [showShareSliceDialog, setShowShareSliceDialog] = useState(false);

  const [noticeDialog, setNoticeDialog] = useState<{
    visible: boolean;
    title: string;
    body: string;
    onClose?: () => void;
  }>({ visible: false, title: '', body: '' });

  const [showDeleteSliceDialog, setShowDeleteSliceDialog] = useState(false);

  const [onDeviceResult, setOnDeviceResult] = useState<PipelinePredictionResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFileLabel, setSelectedFileLabel] = useState<string | null>(null);

  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);

  // BottomSheet chọn tệp từ thiết bị
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [availableFiles, setAvailableFiles] = useState<AvailableTestImage[]>([]);

  const handleOpenFilePicker = async () => {
    const list = await getAvailableTestImages();
    setAvailableFiles(list);
    setShowFilePicker(true);
  };

  const handlePickFromSystemPicker = async () => {
    setShowFilePicker(false);
    try {
      const picked = await pickImageFromDevice();
      if (picked.canceled || !picked.uri) {
        return;
      }

      const fileName = picked.name || 'CT_Slice.jpg';
      setSelectedFileLabel(fileName);
      setSelectedImageUri(picked.uri);
      setOnDeviceResult(null);
      setIsAnalyzing(true);

      const result = await runNativePipelineFromFilePath(picked.uri);
      setOnDeviceResult(result);

      // Lưu kết quả dự đoán vào CaseRepository
      let savedResultId: string | undefined;
      let savedModelVersion: string | undefined;
      try {
        const mappedLabel =
          result.predictedClass.toLowerCase() === 'benign'
            ? 'BENIGN'
            : result.predictedClass.toLowerCase() === 'malignant'
              ? 'MALIGNANT'
              : 'NORMAL';

        const savedPred = await CaseRepository.saveAIResult(ownerId, activeImage.id, {
          scores: [
            result.probabilities.Benign,
            result.probabilities.Malignant,
            result.probabilities.Normal,
          ],
          label: mappedLabel,
          durationMs: result.latency.totalInferenceMs,
          modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
          mode: 'REAL',
          gradcamUri: result.gradcamUri,
          gradcamStatus: result.gradcamStatus,
          lungMaskUri: result.lungMaskUri,
          suspiciousOverlayUri: result.suspiciousOverlayUri,
          triPanelUri: result.triPanelUri,
          suspiciousRegions: result.suspiciousRegions,
          suspiciousCount: result.suspiciousCount,
          lungHotRatio: result.lungHotRatio,
          decisionReason: result.decisionReason,
        });
        savedResultId = savedPred.resultId;
        savedModelVersion = savedPred.modelVersion;
      } catch (saveErr) {
        console.warn('[AIImageResultScreen] Lỗi lưu kết quả AI tệp picked:', saveErr);
      }
      applyResultToLocalImages(activeImage.id, result, savedResultId, savedModelVersion);

      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_device_file_success_title', 'Phân tích tệp thiết bị thành công'),
        body: t('doctor_detail.ai_device_file_success_body', {
          name: fileName,
          cls: result.predictedClass,
          benign: (result.probabilities.Benign * 100).toFixed(4),
          malignant: (result.probabilities.Malignant * 100).toFixed(4),
          normal: (result.probabilities.Normal * 100).toFixed(4),
          vit: result.latency.vitInferenceMs,
          fusion: result.latency.fusionInferenceMs,
        }),
      });
    } catch (err: any) {
      setOnDeviceResult(null);
      setSelectedImageUri(null);
      setSelectedFileLabel(null);
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_error_title', 'Không phân tích được ảnh'),
        body:
          err?.message ||
          t(
            'doctor_detail.ai_error_device_file_msg',
            'Không thể giải mã hoặc suy luận tệp ảnh đã chọn.',
          ),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectFile = async (file: AvailableTestImage) => {
    setShowFilePicker(false);
    setSelectedFileLabel(file.name);
    setSelectedImageUri(file.path.startsWith('/') ? `file://${file.path}` : file.path);
    setOnDeviceResult(null);
    setIsAnalyzing(true);

    try {
      const result = await runNativePipelineFromFilePath(file.path);
      setOnDeviceResult(result);

      // Lưu kết quả dự đoán vào CaseRepository
      let savedResultId: string | undefined;
      let savedModelVersion: string | undefined;
      try {
        const mappedLabel =
          result.predictedClass.toLowerCase() === 'benign'
            ? 'BENIGN'
            : result.predictedClass.toLowerCase() === 'malignant'
              ? 'MALIGNANT'
              : 'NORMAL';

        const savedPred = await CaseRepository.saveAIResult(ownerId, activeImage.id, {
          scores: [
            result.probabilities.Benign,
            result.probabilities.Malignant,
            result.probabilities.Normal,
          ],
          label: mappedLabel,
          durationMs: result.latency.totalInferenceMs,
          modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
          mode: 'REAL',
          gradcamUri: result.gradcamUri,
          gradcamStatus: result.gradcamStatus,
          lungMaskUri: result.lungMaskUri,
          suspiciousOverlayUri: result.suspiciousOverlayUri,
          triPanelUri: result.triPanelUri,
          suspiciousRegions: result.suspiciousRegions,
          suspiciousCount: result.suspiciousCount,
          lungHotRatio: result.lungHotRatio,
          decisionReason: result.decisionReason,
        });
        savedResultId = savedPred.resultId;
        savedModelVersion = savedPred.modelVersion;
      } catch (saveErr) {
        console.warn('[AIImageResultScreen] Lỗi lưu kết quả AI tệp select:', saveErr);
      }
      applyResultToLocalImages(activeImage.id, result, savedResultId, savedModelVersion);

      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_device_file_success_title', 'Phân tích tệp thiết bị thành công'),
        body: t('doctor_detail.ai_device_file_success_body', {
          name: file.name,
          cls: result.predictedClass,
          benign: (result.probabilities.Benign * 100).toFixed(4),
          malignant: (result.probabilities.Malignant * 100).toFixed(4),
          normal: (result.probabilities.Normal * 100).toFixed(4),
          vit: result.latency.vitInferenceMs,
          fusion: result.latency.fusionInferenceMs,
        }),
      });
    } catch (err: any) {
      setOnDeviceResult(null);
      setSelectedImageUri(null);
      setSelectedFileLabel(null);
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_error_title', 'Không phân tích được ảnh'),
        body:
          err?.message ||
          t(
            'doctor_detail.ai_error_device_file_msg',
            'Không thể giải mã hoặc suy luận tệp ảnh đã chọn.',
          ),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Xử lý chạy trực tiếp toàn bộ pipeline ViT ONNX + Fusion TFLite trên thiết bị từ lát cắt hiện tại
  const handleRunRealInference = async () => {
    if (isAnalyzing || isInferenceRunning()) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_busy_title', 'Hệ thống đang bận'),
        body: t(
          'doctor_detail.ai_busy_body',
          'Tiến trình suy luận AI Edge FP32 đang được thực thi. Vui lòng không bấm liên tiếp.',
        ),
      });
      return;
    }

    setIsAnalyzing(true);
    setSelectedFileLabel(null);
    setSelectedImageUri(null);
    try {
      if (isFail) {
        setOnDeviceResult(null);
        throw new Error(
          activeImage.failReason ||
            'Không phân tích được ảnh này. Hãy kiểm tra chất lượng hoặc định dạng ảnh.',
        );
      }

      setOnDeviceResult(null);

      // Ưu tiên tệp ảnh thực tế gắn liền với lát cắt nếu có
      let targetPath: string | undefined = activeImage.filePath || activeImage.uri;
      let targetName: string =
        activeImage.originalFileName || `Lát cắt #${activeImage.sliceNumber}`;

      const files = await getAvailableTestImages();
      let needsFallback =
        !targetPath ||
        (!targetPath.startsWith('/') && !targetPath.startsWith('file://')) ||
        targetPath.startsWith('mock://') ||
        targetPath.startsWith('http');

      if (needsFallback && files.length > 0) {
        // 1. Khớp chính xác tên tệp gốc nếu có
        let matched = files.find(
          (f) =>
            activeImage.originalFileName &&
            f.name.toLowerCase().includes(activeImage.originalFileName.toLowerCase()),
        );
        // 2. Khớp số lát cắt (ví dụ lát cắt 36 khớp với Malignant case 36)
        if (!matched) {
          matched = files.find(
            (f) =>
              f.name.includes(`_${activeImage.sliceNumber}.`) ||
              f.name.includes(`(${activeImage.sliceNumber})`),
          );
        }
        // 3. Fallback xoay vòng qua danh sách tệp kiểm thử
        if (!matched) {
          matched = files[(activeIndex - 1) % files.length];
        }

        if (matched) {
          targetPath = matched.path;
          targetName = matched.name;
        }
      }

      if (!targetPath) {
        throw new Error(
          'Chưa tìm thấy tệp ảnh CT mẫu trên thiết bị (/sdcard/Download hoặc thư mục app). Vui lòng dùng nút "Chọn ảnh từ thiết bị để chạy AI" bên dưới.',
        );
      }

      setSelectedFileLabel(targetName);
      setSelectedImageUri(targetPath.startsWith('/') ? `file://${targetPath}` : targetPath);

      // eslint-disable-next-line react-hooks/purity
      const startRunTimestamp = Date.now();
      const result = await runNativePipelineFromFilePath(targetPath);
      // eslint-disable-next-line react-hooks/purity
      const finishRunTimestamp = Date.now();
      const totalFlowDurationMs = Math.max(0, finishRunTimestamp - startRunTimestamp);
      setOnDeviceResult(result);

      // Lưu kết quả dự đoán vào kho lưu trữ mã hóa cục bộ
      let savedResultId: string | undefined;
      let savedModelVersion: string | undefined;
      try {
        const mappedLabel =
          result.predictedClass.toLowerCase() === 'benign'
            ? 'BENIGN'
            : result.predictedClass.toLowerCase() === 'malignant'
              ? 'MALIGNANT'
              : 'NORMAL';

        const savedPred = await CaseRepository.saveAIResult(ownerId, activeImage.id, {
          scores: [
            result.probabilities.Benign,
            result.probabilities.Malignant,
            result.probabilities.Normal,
          ],
          label: mappedLabel,
          durationMs: totalFlowDurationMs,
          modelVersion: 'Adaptive-AACNN-ViT-FP32-v1',
          mode: 'REAL',
          gradcamUri: result.gradcamUri,
          gradcamStatus: result.gradcamStatus,
          lungMaskUri: result.lungMaskUri,
          suspiciousOverlayUri: result.suspiciousOverlayUri,
          triPanelUri: result.triPanelUri,
          suspiciousRegions: result.suspiciousRegions,
          suspiciousCount: result.suspiciousCount,
          lungHotRatio: result.lungHotRatio,
          decisionReason: result.decisionReason,
        });
        savedResultId = savedPred.resultId;
        savedModelVersion = savedPred.modelVersion;
      } catch (saveErr) {
        console.warn('[AIImageResultScreen] Lỗi ghi kết quả AI vào kho lưu trữ:', saveErr);
      }
      applyResultToLocalImages(activeImage.id, result, savedResultId, savedModelVersion);

      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_run_success_title', 'Phân tích On-Device Hoàn Tất'),
        body: t('doctor_detail.ai_run_success_body', {
          slice: activeImage.sliceNumber,
          cls: result.predictedClass,
          benign: (result.probabilities.Benign * 100).toFixed(4),
          malignant: (result.probabilities.Malignant * 100).toFixed(4),
          normal: (result.probabilities.Normal * 100).toFixed(4),
          vit: result.latency.vitInferenceMs,
          fusion: result.latency.fusionInferenceMs,
        }),
      });
    } catch (err: any) {
      setOnDeviceResult(null);
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_error_title', 'Không phân tích được ảnh'),
        body:
          err?.message ||
          t(
            'doctor_detail.ai_error_default_msg',
            'Không thể thực hiện suy luận on-device cho lát cắt này.',
          ),
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmDeleteSlice = async () => {
    setShowDeleteSliceDialog(false);
    if (!currentCase || !activeImage) return;

    const res = await CaseRepository.removeCTImage(ownerId, currentCase.id, activeImage.id);
    if (!res.success) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.case_image_delete_error', 'Không thể xóa ảnh'),
        body: res.reason || 'Có lỗi xảy ra khi xóa lát cắt.',
      });
      return;
    }

    setNoticeDialog({
      visible: true,
      title: t('doctor_detail.case_image_deleted_title', 'Đã xóa lát cắt'),
      body: t('doctor_detail.case_image_deleted_body', {
        index: currentIndex,
        defaultValue: `Đã xóa lát cắt #${currentIndex} khỏi ca bệnh và giải phóng dung lượng bộ nhớ.`,
      }),
      onClose: onBack,
    });
  };

  // Xử lý khi không tìm thấy ca bệnh hoặc ca không có ảnh
  if (!currentCase || localImages.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
        <TopBar
          title={t('doctor_detail.ai_result_title', 'Kết quả ảnh')}
          type="stack"
          onBackPress={onBack}
        />
        <View style={[styles.centerBox, { padding: spacing.lg }]}>
          <EmptyState
            title={t('doctor_detail.ai_result_empty_title', 'Không có dữ liệu ảnh')}
            body={t(
              'doctor_detail.ai_result_empty_body',
              'Ca bệnh này chưa có ảnh CT hoặc chỉ số ảnh không tồn tại.',
            )}
            type="noData"
            actionLabel={t('doctor_detail.ai_result_back', 'Quay lại chi tiết ca')}
            onActionPress={onBack}
          />
        </View>
      </View>
    );
  }

  // Lấy ảnh đang chọn (đảm bảo index nằm trong giới hạn)
  const activeIndex = Math.max(1, Math.min(localImages.length, currentIndex));
  const activeImage: MockCTImage = localImages[activeIndex - 1] || localImages[0];

  const handlePrev = () => {
    if (activeIndex > 1) {
      const nextIdx = activeIndex - 1;
      const targetImg = localImages[nextIdx - 1];
      setSelectedFileLabel(null);
      setSelectedImageUri(null);
      setOnDeviceResult(targetImg ? analyzedResults[targetImg.id] || null : null);
      setCurrentIndex(nextIdx);
    }
  };

  const handleNext = () => {
    if (activeIndex < localImages.length) {
      const nextIdx = activeIndex + 1;
      const targetImg = localImages[nextIdx - 1];
      setSelectedFileLabel(null);
      setSelectedImageUri(null);
      setOnDeviceResult(targetImg ? analyzedResults[targetImg.id] || null : null);
      setCurrentIndex(nextIdx);
    }
  };

  const isFail = activeImage.status === 'fail';
  const hasCam = onDeviceResult
    ? onDeviceResult.gradcamAvailable
    : Boolean(activeImage.hasGradCam || activeImage.gradcamUri);
  const currentGradcamUri = onDeviceResult?.gradcamUri || activeImage.gradcamUri;
  const currentLungMaskUri = onDeviceResult?.lungMaskUri || activeImage.lungMaskUri;
  const currentSuspiciousOverlayUri =
    onDeviceResult?.suspiciousOverlayUri || activeImage.suspiciousOverlayUri;
  const currentSuspiciousRegions =
    onDeviceResult?.suspiciousRegions || activeImage.suspiciousRegions || [];
  const currentSuspiciousCount =
    onDeviceResult?.suspiciousCount ??
    activeImage.suspiciousCount ??
    currentSuspiciousRegions.length;
  const currentDecisionReason = onDeviceResult?.decisionReason || activeImage.decisionReason;

  const activeImageId = activeImage.id;

  const handleSaveManualAnnotation = async () => {
    if (!pendingAnnotationPoint || !annotationNoteInput.trim()) return;
    try {
      const saved = await CaseRepository.addSliceAnnotation(
        ownerId,
        activeImageId,
        pendingAnnotationPoint.xRatio,
        pendingAnnotationPoint.yRatio,
        annotationNoteInput.trim(),
      );
      setSliceAnnotations((prev) => [...prev, saved]);
      setSelectedAnnotationId(saved.id);
      setPendingAnnotationPoint(null);
      setAnnotationNoteInput('');
      setAnnotationMode(false);
    } catch (err) {
      console.warn('[AIImageResultScreen] Lỗi lưu ghi chú thủ công:', err);
    }
  };

  const handleDeleteManualAnnotation = async (annotationId: string) => {
    try {
      await CaseRepository.deleteSliceAnnotation(ownerId, annotationId);
      setSliceAnnotations((prev) => prev.filter((item) => item.id !== annotationId));
      if (selectedAnnotationId === annotationId) {
        setSelectedAnnotationId(null);
      }
    } catch (err) {
      console.warn('[AIImageResultScreen] Lỗi xóa ghi chú thủ công:', err);
    }
  };

  const isZeroCam =
    onDeviceResult?.gradcamStatus === 'ZERO_CAM' || activeImage.gradcamStatus === 'ZERO_CAM';

  const canEvaluateFeedback = Boolean(
    !isFail &&
    (onDeviceResult || (!selectedImageUri && activeImage.scores)) &&
    activeImage.resultId &&
    ownerId,
  );
  const canEvaluateGradcamFeedback = Boolean(hasCam && !isFail && !isZeroCam);

  const handleSaveAIFeedback = async () => {
    if (!fbClassification) {
      setFbNotice({
        type: 'error',
        text: t(
          'ai_feedback.select_classification_required',
          'Vui lòng chọn trạng thái phản hồi kết quả phân loại trước khi lưu.',
        ),
      });
      return;
    }
    if (!activeImage.resultId) {
      setFbNotice({
        type: 'error',
        text: t(
          'ai_feedback.missing_result_id',
          'Chưa có mã kết quả AI hợp lệ cho lát cắt này. Hãy chạy phân tích AI trước.',
        ),
      });
      return;
    }

    setIsSavingFeedback(true);
    setFbNotice(null);
    try {
      const saved = await CaseRepository.saveAIFeedback(ownerId, {
        caseId: currentCase.id,
        imageId: activeImage.id,
        imageVersion: activeImage.imageVersion || 1,
        resultId: activeImage.resultId,
        modelVersion: activeImage.modelVersion || 'Adaptive-AACNN-ViT-FP32-v1',
        classificationFeedback: fbClassification,
        gradcamFeedback: canEvaluateGradcamFeedback ? fbGradcam : undefined,
        comment: fbComment.trim() || undefined,
      });
      setExistingFeedback(saved);
      setLocalImages((prev) =>
        prev.map((img) =>
          img.id === activeImage.id
            ? {
                ...img,
                hasFeedback: true,
                feedbackStatus: saved.classificationFeedback,
              }
            : img,
        ),
      );
      setFbNotice({
        type: 'info',
        text: existingFeedback
          ? t('ai_feedback.updated_success', 'Đã cập nhật phản hồi kết quả AI cho lát cắt này.')
          : t('ai_feedback.saved_success', 'Đã lưu phản hồi kết quả AI vào kho mã hóa cục bộ.'),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setFbNotice({
        type: 'error',
        text: t('ai_feedback.save_failed', {
          error: msg,
          defaultValue: `Không thể lưu phản hồi kết quả AI: ${msg}`,
        }),
      });
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const isPending = !onDeviceResult && (!activeImage.scores || activeImage.status === 'pending');
  const isNoCam =
    !isPending &&
    !isFail &&
    !hasCam &&
    !isZeroCam &&
    (activeImage.status === 'passNoCam' ||
      onDeviceResult?.gradcamStatus === 'UNAVAILABLE' ||
      onDeviceResult?.gradcamStatus === 'FAIL');
  const showHeatmapLayer = viewMode === 'cam' && hasCam && !isFail;

  const segmentedItems = [
    { key: 'orig', label: t('doctor_detail.ai_mode_orig', 'Ảnh gốc') },
    { key: 'cam', label: t('doctor_detail.ai_mode_cam', 'Grad-CAM') },
    ...(currentSuspiciousOverlayUri || currentSuspiciousCount > 0
      ? [{ key: 'boxes', label: t('doctor_detail.ai_mode_high_impact', 'Vùng ảnh hưởng cao') }]
      : []),
  ];

  const resolveActiveShareUri = (): string | null => {
    const raw =
      viewMode === 'boxes' && currentSuspiciousOverlayUri
        ? currentSuspiciousOverlayUri
        : viewMode === 'cam' && currentGradcamUri
          ? currentGradcamUri
          : selectedImageUri || activeImage.uri || activeImage.filePath || null;
    if (!raw || raw.startsWith('mock://')) return null;
    if (raw.startsWith('/')) return `file://${raw}`;
    return raw;
  };

  const handleConfirmShareSlice = async () => {
    setShowShareSliceDialog(false);
    const shareUri = resolveActiveShareUri();
    if (!shareUri) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.ai_share_notice_title', 'Chia sẻ kết quả ảnh'),
        body: t(
          'doctor_detail.ai_share_no_file',
          'Chưa có tệp ảnh cục bộ hợp lệ để chia sẻ. Vui lòng chọn ảnh CT hoặc chạy phân tích AI trước.',
        ),
      });
      return;
    }
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        throw new Error(
          t('doctor_detail.ai_share_unsupported', 'Thiết bị không hỗ trợ chia sẻ tệp.'),
        );
      }
      await Sharing.shareAsync(shareUri, {
        dialogTitle: t('doctor_detail.ai_share_dialog_title', {
          code: currentCase.caseCode,
          slice: activeImage.sliceNumber,
          defaultValue: `Chia sẻ ảnh lát cắt #${activeImage.sliceNumber} - Ca ${currentCase.caseCode}`,
        }),
      });
    } catch (err: unknown) {
      setNoticeDialog({
        visible: true,
        title: t('doctor_detail.pdf_share_error_title', 'Không thể chia sẻ'),
        body:
          err instanceof Error
            ? err.message
            : t('doctor_detail.ai_share_error_fallback', 'Không thể mở chia sẻ cho ảnh này.'),
      });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('doctor_detail.ai_result_title', 'Kết quả ảnh')}
        type="stack"
        onBackPress={onBack}
        rightActions={
          <IconButton
            name="share"
            accessibilityLabel={t('doctor_detail.ai_share_notice_title', 'Chia sẻ ảnh')}
            onPress={() => setShowShareSliceDialog(true)}
          />
        }
      />

      <ScrollView
        scrollEnabled={!isCanvasInteracting}
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Thanh chuyển ảnh trước/sau */}
        <View style={styles.navBarRow}>
          <IconButton
            name="back"
            disabled={activeIndex <= 1}
            accessibilityLabel={t('doctor_detail.ai_prev_image', 'Ảnh trước')}
            onPress={handlePrev}
          />
          <View style={{ alignItems: 'center' }}>
            <AppText variant="titleS">
              {selectedFileLabel
                ? t('doctor_detail.ai_file_prefix', {
                    name: selectedFileLabel,
                    defaultValue: `Tệp: ${selectedFileLabel}`,
                  })
                : t('doctor_detail.ai_slice_info', {
                    current: activeIndex,
                    total: localImages.length,
                    slice: activeImage.sliceNumber,
                    defaultValue: `Ảnh ${activeIndex}/${localImages.length} · Lát cắt #${activeImage.sliceNumber}`,
                  })}
            </AppText>
            <AppText variant="caption" color={colors.text.secondary}>
              {selectedFileLabel
                ? t('doctor_detail.ai_file_source_label', 'Nguồn: Bộ nhớ thiết bị (Tệp thực)')
                : activeImage.source === 'gallery'
                  ? t('doctor_detail.ai_source_gallery', 'Nguồn: Thư viện ảnh')
                  : t('doctor_detail.ai_source_camera', 'Nguồn: Máy ảnh')}
            </AppText>
          </View>
          <IconButton
            name="chevron-right"
            disabled={activeIndex >= localImages.length}
            accessibilityLabel={t('doctor_detail.ai_next_image', 'Ảnh kế tiếp')}
            onPress={handleNext}
          />
        </View>

        {/* Khung hiển thị ảnh cắt lớp CT */}
        <View style={styles.canvasWrapper}>
          <CTImageView
            key={`${selectedImageUri || activeImage.uri || activeImage.id}_${currentGradcamUri || ''}_${viewMode}`}
            imageSource={
              selectedImageUri
                ? { uri: selectedImageUri }
                : activeImage.uri
                  ? { uri: activeImage.uri }
                  : undefined
            }
            heatmapSource={currentGradcamUri ? { uri: currentGradcamUri } : undefined}
            showHeatmap={showHeatmapLayer}
            heatmapOpacity={camOpacity / 100}
            secondaryOverlaySource={
              viewMode === 'boxes' && currentLungMaskUri ? { uri: currentLungMaskUri } : undefined
            }
            overlaySource={
              viewMode === 'boxes' && currentSuspiciousOverlayUri
                ? { uri: currentSuspiciousOverlayUri }
                : undefined
            }
            size={340}
            annotations={sliceAnnotations}
            annotationMode={annotationMode}
            selectedAnnotationId={selectedAnnotationId}
            onInteractionChange={setIsCanvasInteracting}
            onSelectAnnotation={(id) =>
              setSelectedAnnotationId((prev) => (prev === id ? null : id))
            }
            onAddAnnotationPoint={(xRatio, yRatio) => {
              setPendingAnnotationPoint({ xRatio, yRatio });
              setAnnotationNoteInput('');
            }}
            watermarkText={
              onDeviceResult
                ? t('doctor_detail.ai_watermark_real', 'ON-DEVICE AI THỰC')
                : selectedImageUri || activeImage.uri
                  ? t('doctor_detail.ai_watermark_device_file', 'ẢNH TỪ THIẾT BỊ')
                  : activeImage.mockWatermark
                    ? t('doctor_detail.ai_watermark_mock', 'ẢNH GIẢ LẬP')
                    : undefined
            }
          />
        </View>

        {/* Cảnh báo trạng thái FAIL hoặc ZERO_CAM hoặc Chưa phân tích hoặc Thiếu CAM */}
        {isFail && (
          <View style={{ marginVertical: spacing.sm }}>
            <Banner
              title={t('doctor_detail.ai_banner_fail_title', 'Không phân tích được ảnh')}
              body={
                activeImage.failReason ||
                t(
                  'doctor_detail.ai_banner_fail_body',
                  'Không phân tích được ảnh này. Hãy thử lại hoặc chọn ảnh khác.',
                )
              }
              type="error"
            />
          </View>
        )}

        {isZeroCam && !isFail && (
          <View style={{ marginVertical: spacing.sm }}>
            <Banner
              title={t('doctor_detail.ai_zero_cam_title', 'Không tạo được bản đồ nhiệt nổi bật')}
              body={t(
                'doctor_detail.ai_zero_cam_body',
                'Ảnh này không có vùng nhiệt nổi bật trên bản đồ Grad-CAM.',
              )}
              type="info"
            />
          </View>
        )}

        {isPending && !isFail && (
          <View style={{ marginVertical: spacing.sm }}>
            <Banner
              title={t('doctor_detail.ai_pending_title', 'Chưa phân tích AI')}
              body={t(
                'doctor_detail.ai_pending_body',
                'Ảnh CT này chưa được phân tích. Bấm nút bên dưới để chạy AI trên điện thoại.',
              )}
              type="info"
            />
          </View>
        )}

        {isNoCam && !isFail && !isZeroCam && (
          <View style={{ marginVertical: spacing.sm }}>
            <Banner
              title={t('doctor_detail.ai_banner_nocam_title', 'Không có bản đồ Grad-CAM')}
              body={
                activeImage.status === 'passNoCam' && !onDeviceResult
                  ? t(
                      'doctor_detail.ai_banner_nocam_legacy',
                      'Ảnh này được phân tích trước khi có Grad-CAM. Bấm phân tích lại để tạo bản đồ nhiệt.',
                    )
                  : t(
                      'doctor_detail.ai_banner_nocam_body',
                      'Ảnh này không có bản đồ nhiệt hoặc chưa được tính toán.',
                    )
              }
              type="warning"
            />
          </View>
        )}

        {/* Chú giải thang màu nhiệt (HeatmapLegend) */}
        {viewMode === 'cam' && !isFail && hasCam && (
          <View
            style={[
              styles.legendCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
                borderRadius: radius.md,
                padding: spacing.md,
                marginVertical: spacing.xs,
              },
            ]}
          >
            <HeatmapLegend />
          </View>
        )}

        {/* Chuyển đổi Ảnh gốc / Grad-CAM / Vùng nghi ngờ */}
        {!isFail && (hasCam || currentSuspiciousCount > 0) && (
          <View style={{ marginVertical: spacing.sm }}>
            <Segmented items={segmentedItems} selectedKey={viewMode} onSelect={setViewMode} />
          </View>
        )}

        {/* Thanh công cụ ghi chú thủ công của bác sĩ & hướng dẫn Pinch-to-Zoom (UI-10) */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: annotationMode ? 'rgba(14, 165, 233, 0.12)' : colors.bg.surface,
            borderWidth: 1,
            borderColor: annotationMode ? ANNOTATION_PIN_COLOR : colors.border.default,
            borderRadius: radius.md,
            paddingHorizontal: spacing.sm,
            paddingVertical: 8,
            marginVertical: spacing.xs,
            gap: 8,
          }}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="labelM" color={colors.text.primary}>
              {annotationMode
                ? t('doctor_detail.annotation_active_title', 'Đang bật chấm ghi chú trên ảnh CT')
                : t('doctor_detail.annotation_idle_title', 'Phóng to & Ghi chú thủ công (Bác sĩ)')}
            </AppText>
            <AppText variant="caption" color={colors.text.secondary}>
              {annotationMode
                ? t(
                    'doctor_detail.annotation_active_hint',
                    'Chạm trực tiếp vào vùng tổn thương cần đánh dấu trên ảnh.',
                  )
                : t(
                    'doctor_detail.annotation_idle_hint',
                    'Chụm 2 ngón hoặc dùng nút +/− để zoom · Chạm đúp để đặt lại.',
                  )}
            </AppText>
          </View>
          <TouchableOpacity
            onPress={() => setAnnotationMode((prev) => !prev)}
            style={{
              backgroundColor: annotationMode ? ANNOTATION_PIN_ACTIVE : colors.brand.primary,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: radius.sm,
            }}
          >
            <AppText variant="caption" color={ANNOTATION_PIN_WHITE} style={{ fontWeight: '700' }}>
              {annotationMode
                ? t('doctor_detail.annotation_btn_done', 'Xong')
                : t('doctor_detail.annotation_btn_mark', '+ Đánh dấu')}
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Thẻ danh sách ghi chú thủ công của bác sĩ trên lát cắt này */}
        {sliceAnnotations.length > 0 && (
          <View
            style={[
              styles.sliderCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: ANNOTATION_PIN_COLOR,
                borderRadius: radius.md,
                padding: spacing.md,
                marginVertical: spacing.xs,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: spacing.xs,
              }}
            >
              <AppText variant="titleS" color={colors.text.primary}>
                {t('doctor_detail.annotation_list_title', {
                  count: sliceAnnotations.length,
                  defaultValue: `Ghi chú thủ công của bác sĩ (${sliceAnnotations.length})`,
                })}
              </AppText>
              <View
                style={{
                  backgroundColor: ANNOTATION_PIN_ACTIVE,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 6,
                }}
              >
                <AppText
                  variant="caption"
                  color={ANNOTATION_PIN_WHITE}
                  style={{ fontWeight: '700' }}
                >
                  {t('doctor_detail.annotation_doctor_tag', 'BÁC SĨ')}
                </AppText>
              </View>
            </View>
            {sliceAnnotations.map((ann, idx) => {
              const isSelected = selectedAnnotationId === ann.id;
              return (
                <View
                  key={ann.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 6,
                    paddingHorizontal: 8,
                    borderRadius: radius.sm,
                    backgroundColor: isSelected ? 'rgba(14, 165, 233, 0.12)' : 'transparent',
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: colors.border.default,
                    gap: 8,
                  }}
                >
                  <TouchableOpacity
                    style={{ flex: 1 }}
                    onPress={() =>
                      setSelectedAnnotationId((prev) => (prev === ann.id ? null : ann.id))
                    }
                  >
                    <AppText variant="labelM" color={colors.text.primary}>
                      {t('doctor_detail.annotation_point_item', {
                        index: idx + 1,
                        x: Math.round(ann.xRatio * 100),
                        y: Math.round(ann.yRatio * 100),
                        note: ann.note,
                        defaultValue: `Điểm #${idx + 1} (${Math.round(ann.xRatio * 100)}%, ${Math.round(ann.yRatio * 100)}%): ${ann.note}`,
                      })}
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDeleteManualAnnotation(ann.id)}
                    style={{ paddingHorizontal: 8, paddingVertical: 4 }}
                  >
                    <AppText
                      variant="caption"
                      color={colors.status.danger.fg}
                      style={{ fontWeight: '700' }}
                    >
                      {t('common.delete', 'Xóa')}
                    </AppText>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {/* Thông báo lý do vẽ / không vẽ vùng nghi ngờ */}
        {currentDecisionReason && !isFail && !isPending && (
          <View style={{ marginVertical: spacing.xs }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor:
                  currentSuspiciousCount > 0
                    ? activeImage.aiClass === 'Benign'
                      ? 'rgba(255, 140, 0, 0.12)'
                      : 'rgba(230, 25, 25, 0.12)'
                    : 'rgba(16, 185, 129, 0.12)',
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: radius.md,
                borderLeftWidth: 4,
                borderLeftColor:
                  currentSuspiciousCount > 0
                    ? activeImage.aiClass === 'Benign'
                      ? SUSPICIOUS_COLOR_BENIGN
                      : SUSPICIOUS_COLOR_MALIGNANT
                    : SUSPICIOUS_COLOR_NORMAL,
              }}
            >
              <AppText
                variant="labelM"
                style={{ flex: 1, color: colors.text.primary, fontSize: 13 }}
              >
                {currentDecisionReason}
              </AppText>
              {currentSuspiciousCount > 0 && (
                <View
                  style={{
                    backgroundColor:
                      activeImage.aiClass === 'Benign'
                        ? SUSPICIOUS_COLOR_BENIGN
                        : SUSPICIOUS_COLOR_MALIGNANT,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 10,
                    marginLeft: spacing.xs,
                  }}
                >
                  <AppText
                    variant="caption"
                    color={colors.text.inverse}
                    style={{ fontWeight: 'bold' }}
                  >
                    {t('doctor_detail.high_impact_count_badge', {
                      count: currentSuspiciousCount,
                      defaultValue: `${currentSuspiciousCount} vùng ảnh hưởng cao`,
                    })}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Slider điều chỉnh độ phủ Grad-CAM */}
        {viewMode === 'cam' && !isFail && hasCam && (
          <View
            style={[
              styles.sliderCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
                borderRadius: radius.md,
                padding: spacing.md,
                marginVertical: spacing.xs,
              },
            ]}
          >
            <View style={styles.sliderHeader}>
              <AppText variant="labelM">
                {t('doctor_detail.ai_opacity_label', 'Độ phủ Grad-CAM')}
              </AppText>
              <AppText variant="labelM" style={{ color: colors.text.link }}>
                {camOpacity}%
              </AppText>
            </View>
            <Slider
              value={camOpacity}
              onValueChange={setCamOpacity}
              min={0}
              max={100}
              step={5}
              accessibilityLabel={t('doctor_detail.ai_opacity_label', 'Độ phủ Grad-CAM')}
            />
          </View>
        )}

        {/* Danh sách thẻ chi tiết các vùng nghi ngờ (Colab mục 24 & 28) */}
        {currentSuspiciousRegions.length > 0 && !isFail && (
          <View
            style={[
              styles.sliderCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
                borderRadius: radius.md,
                padding: spacing.md,
                marginVertical: spacing.xs,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: spacing.xs,
              }}
            >
              <AppText variant="titleS" style={{ color: colors.text.primary, flex: 1, flexShrink: 1 }}>
                {t('doctor_detail.high_impact_section_title', 'Vùng ảnh hưởng cao (Grad-CAM)')}
              </AppText>
              <View
                style={{
                  backgroundColor:
                    activeImage.aiClass === 'Benign'
                      ? SUSPICIOUS_COLOR_BENIGN
                      : SUSPICIOUS_COLOR_MALIGNANT,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: 6,
                }}
              >
                <AppText
                  variant="caption"
                  color={colors.text.inverse}
                  style={{ fontWeight: 'bold' }}
                >
                  {activeImage.aiClass === 'Benign'
                    ? t('doctor_detail.high_impact_badge_benign', 'BENIGN (CAM)')
                    : t('doctor_detail.high_impact_badge_malignant', 'MALIGNANT (ĐỎ)')}
                </AppText>
              </View>
            </View>

            {currentSuspiciousRegions.map((region, idx) => (
              <View
                key={`region_${region.id || idx}`}
                style={{
                  paddingVertical: 8,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: colors.border.default,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AppText
                    variant="labelM"
                    style={{
                      color:
                        activeImage.aiClass === 'Benign'
                          ? SUSPICIOUS_COLOR_BENIGN
                          : SUSPICIOUS_COLOR_MALIGNANT,
                      fontWeight: 'bold',
                      flexShrink: 1,
                    }}
                  >
                    {t('doctor_detail.high_impact_region_box', {
                      id: region.id,
                      x: region.x,
                      y: region.y,
                      w: region.w,
                      h: region.h,
                      defaultValue: `Vùng #${region.id}: Khung [x=${region.x}, y=${region.y}, w=${region.w}, h=${region.h}]`,
                    })}
                  </AppText>
                  <AppText variant="labelM" style={{ color: colors.text.link, fontWeight: '600' }}>
                    {`CAM max: ${region.camMax.toFixed(2)}`}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.text.secondary} style={{ marginTop: 2 }}>
                  {t('doctor_detail.high_impact_region_area', {
                    areaPx: region.areaPx,
                    ratio: (region.areaRatio * 100).toFixed(2),
                    camMean: region.camMean.toFixed(2),
                    defaultValue: `Diện tích: ${region.areaPx} px (${(region.areaRatio * 100).toFixed(2)}% lát cắt) · CAM TB: ${region.camMean.toFixed(2)}`,
                  })}
                </AppText>
              </View>
            ))}

            <View
              style={{
                marginTop: spacing.xs,
                paddingTop: spacing.xs,
                borderTopWidth: 1,
                borderTopColor: colors.border.default,
              }}
            >
              <AppText
                variant="caption"
                color={colors.text.secondary}
                style={{ fontStyle: 'italic', fontSize: 11 }}
              >
                {t(
                  'doctor_detail.high_impact_disclaimer',
                  '* Grad-CAM (≥ 50%) thể hiện vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u.',
                )}
              </AppText>
            </View>
          </View>
        )}

        {/* Nút bấm kích hoạt phân tích thực tế On-Device */}
        <View style={{ marginVertical: spacing.sm, gap: spacing.xs }}>
          <Button
            label={
              isAnalyzing
                ? t('doctor_detail.ai_btn_running', 'Đang phân tích On-Device...')
                : t('doctor_detail.ai_btn_run_slice', 'Chạy phân tích AI Lát Cắt Này (FP32)')
            }
            leadingIcon="on-device"
            variant="primary"
            loading={isAnalyzing}
            disabled={isAnalyzing}
            onPress={handleRunRealInference}
          />
          <Button
            label={t('doctor_detail.ai_btn_choose_device', 'Chọn ảnh từ thiết bị để chạy AI')}
            variant="secondary"
            disabled={isAnalyzing}
            onPress={handleOpenFilePicker}
          />
          {/* Nút Xóa lát cắt CT này (Chính sách 1A & 2A) */}
          {currentCase?.status !== 'COMPLETED' && !currentCase?.isTrashed && (
            <Button
              label={t('doctor_detail.ai_btn_delete_slice', 'Xóa lát cắt này khỏi ca')}
              variant="danger"
              leadingIcon="trash"
              disabled={isAnalyzing}
              onPress={() => setShowDeleteSliceDialog(true)}
            />
          )}
        </View>

        {/* Bảng điểm phân loại 3 lớp AI */}
        {!isFail && (onDeviceResult || (!selectedImageUri && activeImage.scores)) ? (
          <View style={{ marginVertical: spacing.sm }}>
            <ScoreCard
              scores={
                onDeviceResult
                  ? [
                      { classification: 'Benign', score: onDeviceResult.probabilities.Benign },
                      {
                        classification: 'Malignant',
                        score: onDeviceResult.probabilities.Malignant,
                      },
                      { classification: 'Normal', score: onDeviceResult.probabilities.Normal },
                    ]
                  : [
                      { classification: 'Benign', score: activeImage.scores!.benign },
                      { classification: 'Malignant', score: activeImage.scores!.malignant },
                      { classification: 'Normal', score: activeImage.scores!.normal },
                    ]
              }
            />
          </View>
        ) : null}

        {/* CN6: Phản hồi kết quả AI trực tiếp trên từng lát cắt CT (không tạo màn hình độc lập) */}
        {canEvaluateFeedback && (
          <View
            style={[
              styles.metaCard,
              {
                backgroundColor: colors.bg.surface,
                borderColor: existingFeedback ? colors.status.success.fg : colors.border.default,
                borderRadius: radius.md,
                padding: spacing.md,
                marginVertical: spacing.sm,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: spacing.xs,
              }}
            >
              <AppText variant="titleS" color={colors.text.primary}>
                {t('ai_feedback.section_title', 'Phản hồi kết quả AI')}
              </AppText>
              <StatusBadge
                label={
                  existingFeedback
                    ? t('ai_feedback.status_evaluated', 'Đã đánh giá')
                    : t('ai_feedback.status_not_evaluated', 'Chưa đánh giá')
                }
                tone={existingFeedback ? 'success' : 'neutral'}
                icon={existingFeedback ? 'success' : 'pending'}
              />
            </View>

            <AppText
              variant="caption"
              color={colors.text.secondary}
              style={{ marginBottom: spacing.sm }}
            >
              {t(
                'ai_feedback.section_subtitle',
                'Đánh giá tùy chọn cho lát cắt hiện tại. Không bắt buộc để hoàn tất ca bệnh và không ghi đè kết quả AI gốc.',
              )}
            </AppText>

            {/* 6.1 Phản hồi kết quả phân loại */}
            <AppText variant="labelM" color={colors.text.primary} style={{ marginBottom: 6 }}>
              {t('ai_feedback.classification_label', '1. Đánh giá kết quả phân loại')}
            </AppText>
            <View style={{ gap: 6, marginBottom: spacing.sm }}>
              {[
                {
                  key: 'AGREE' as const,
                  label: t('ai_feedback.cls_agree', 'Đồng ý với dự đoán'),
                },
                {
                  key: 'DISAGREE' as const,
                  label: t('ai_feedback.cls_disagree', 'Không đồng ý với dự đoán'),
                },
                {
                  key: 'INSUFFICIENT_INFO' as const,
                  label: t('ai_feedback.cls_insufficient', 'Chưa đủ thông tin để đánh giá'),
                },
              ].map((opt) => {
                const selected = fbClassification === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => {
                      setFbClassification(opt.key);
                      setFbNotice(null);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: radius.sm,
                      borderWidth: 1,
                      borderColor: selected ? colors.brand.primary : colors.border.default,
                      backgroundColor: selected ? colors.bg.brandSubtle : colors.bg.app,
                    }}
                  >
                    <AppText
                      variant={selected ? 'labelM' : 'bodyS'}
                      color={selected ? colors.brand.primary : colors.text.primary}
                    >
                      {opt.label}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 6.2 Phản hồi Grad-CAM (tùy chọn, chỉ hiển thị khi lát cắt có Grad-CAM hợp lệ) */}
            {canEvaluateGradcamFeedback && (
              <View style={{ marginBottom: spacing.sm }}>
                <AppText variant="labelM" color={colors.text.primary} style={{ marginBottom: 6 }}>
                  {t(
                    'ai_feedback.gradcam_label',
                    '2. Đánh giá bản đồ nhiệt Grad-CAM (không bắt buộc)',
                  )}
                </AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    {
                      key: 'HELPFUL' as const,
                      label: t('ai_feedback.cam_helpful', 'Hữu ích khi xem xét ảnh'),
                    },
                    {
                      key: 'NOT_HELPFUL' as const,
                      label: t('ai_feedback.cam_not_helpful', 'Chưa hữu ích'),
                    },
                    {
                      key: 'UNABLE_TO_EVALUATE' as const,
                      label: t('ai_feedback.cam_unable', 'Chưa đánh giá được'),
                    },
                  ].map((opt) => {
                    const selected = fbGradcam === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        onPress={() =>
                          setFbGradcam((prev) => (prev === opt.key ? undefined : opt.key))
                        }
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        style={{
                          paddingVertical: 8,
                          paddingHorizontal: 10,
                          borderRadius: radius.sm,
                          borderWidth: 1,
                          borderColor: selected ? colors.brand.primary : colors.border.default,
                          backgroundColor: selected ? colors.bg.brandSubtle : colors.bg.app,
                        }}
                      >
                        <AppText
                          variant="caption"
                          color={selected ? colors.brand.primary : colors.text.primary}
                          style={selected ? { fontWeight: '700' } : undefined}
                        >
                          {opt.label}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* 6.3 Nhận xét bổ sung */}
            <TextField
              label={t('ai_feedback.comment_label', 'Nhận xét bổ sung (tùy chọn)')}
              placeholder={t(
                'ai_feedback.comment_placeholder',
                'Ví dụ: Kết quả chưa phù hợp, vùng chú ý Grad-CAM chưa phù hợp, chất lượng ảnh chưa đủ...',
              )}
              value={fbComment}
              onChangeText={setFbComment}
              multiline
              numberOfLines={3}
              maxLength={1000}
            />

            {fbNotice && (
              <Banner
                type={fbNotice.type}
                title={
                  fbNotice.type === 'info' ? t('common.saved', 'Đã lưu') : t('common.error', 'Lỗi')
                }
                body={fbNotice.text}
                style={{ marginTop: spacing.xs }}
              />
            )}

            <View style={{ marginTop: spacing.sm }}>
              <Button
                label={
                  existingFeedback
                    ? t('ai_feedback.update_btn', 'Cập nhật phản hồi')
                    : t('ai_feedback.save_btn', 'Lưu phản hồi')
                }
                variant="secondary"
                loading={isSavingFeedback}
                disabled={isSavingFeedback}
                onPress={handleSaveAIFeedback}
              />
            </View>

            <AppText
              variant="caption"
              color={colors.text.tertiary}
              style={{ marginTop: spacing.xs, fontStyle: 'italic' }}
            >
              {t(
                'ai_feedback.policy_note',
                'Phản hồi lưu riêng theo ảnh và kết quả AI, không tự huấn luyện lại mô hình.',
              )}
            </AppText>
          </View>
        )}

        {/* Thông tin metadata kỹ thuật */}
        <Divider style={{ marginVertical: spacing.md }} />
        <View
          style={[
            styles.metaCard,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="titleS" style={{ marginBottom: spacing.sm }}>
            {t('doctor_detail.ai_section_meta', 'Thông số lát cắt & Mô hình')}
          </AppText>
          <View style={styles.metaRow}>
            <AppText variant="caption" color={colors.text.secondary} style={styles.metaLabel}>
              {t('doctor_detail.mo_hinh', 'Mô hình')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              Adaptive AACNN–ViT (FP32)
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText variant="caption" color={colors.text.secondary} style={styles.metaLabel}>
              {t('doctor_detail.nguon_thuc_thi', 'Nguồn thực thi')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {onDeviceResult
                ? t(
                    'doctor_detail.ai_source_real_device',
                    'Thiết bị thực tế (ViT ONNX + Fusion TFLite)',
                  )
                : t('doctor_detail.on_device', 'Trên thiết bị (On-Device)')}
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText variant="caption" color={colors.text.secondary} style={styles.metaLabel}>
              {t('doctor_detail.trang_thai_grad_cam', 'Trạng thái Grad-CAM')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {onDeviceResult
                ? onDeviceResult.gradcamAvailable
                  ? t('doctor_detail.at', 'Đạt')
                  : onDeviceResult.gradcamStatus === 'ZERO_CAM'
                    ? t('doctor_detail.gradcam_no_highlight', 'Không có vùng nổi bật')
                    : t('doctor_detail.khong_kha_dung', 'Không khả dụng')
                : hasCam
                  ? t('doctor_detail.at', 'Đạt')
                  : isZeroCam
                    ? t('doctor_detail.gradcam_no_highlight', 'Không có vùng nổi bật')
                    : isPending
                      ? t('doctor_detail.ai_status_pending', 'Chưa phân tích')
                      : t('doctor_detail.khong_kha_dung', 'Không khả dụng')}
            </AppText>
          </View>
          {onDeviceResult && (
            <View style={styles.metaRow}>
              <AppText variant="caption" color={colors.text.secondary} style={styles.metaLabel}>
                {t('doctor_detail.ai_inference_time', 'Thời gian suy luận')}
              </AppText>
              <AppText variant="bodyM" style={styles.metaValue}>
                {`${onDeviceResult.latency.totalInferenceMs} ms (ViT: ${onDeviceResult.latency.vitInferenceMs}ms, Fusion: ${onDeviceResult.latency.fusionInferenceMs}ms${onDeviceResult.latency.gradcamMs != null ? `, CAM: ${onDeviceResult.latency.gradcamMs}ms` : ''})`}
              </AppText>
            </View>
          )}
          <View style={styles.metaRow}>
            <AppText variant="caption" color={colors.text.secondary} style={styles.metaLabel}>
              {t('doctor_detail.thoi_iem', 'Thời điểm')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {currentCase.captureDate} 10:41
            </AppText>
          </View>
        </View>

        {/* Khung cảnh báo pháp lý y tế MSG-01 / MSG-03 */}
        <View
          style={[
            styles.legalBox,
            {
              backgroundColor: colors.bg.brandSubtle,
              borderColor: colors.border.focus,
              borderRadius: radius.md,
              padding: spacing.md,
              marginTop: spacing.md,
            },
          ]}
        >
          <AppText variant="labelM" style={{ color: colors.text.link, marginBottom: 4 }}>
            {t('doctor_detail.ai_disclaimer_title', 'Kết quả AI chỉ hỗ trợ tham khảo lâm sàng')}
          </AppText>
          <AppText variant="caption" color={colors.text.primary}>
            {t(
              'doctor_detail.ai_disclaimer_body',
              'Không thay thế kết luận chẩn đoán của bác sĩ. Bản đồ nhiệt Grad-CAM thể hiện vùng ảnh đóng góp vào dự đoán của nhánh CNN, không phải vị trí khối u đã được sinh thiết xác nhận.',
            )}
          </AppText>
        </View>
      </ScrollView>

      {/* BottomSheet Chọn Tệp Từ Thiết Bị */}
      <BottomSheet
        visible={showFilePicker}
        title={t('doctor_detail.ai_picker_title', 'Chọn tệp ảnh CT từ thiết bị')}
        onClose={() => setShowFilePicker(false)}
      >
        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          {/* Nút mở trình duyệt tệp hệ thống Android (chọn ảnh bất kỳ từ máy) */}
          <TouchableOpacity
            onPress={handlePickFromSystemPicker}
            style={{
              padding: spacing.md,
              backgroundColor: colors.bg.surfaceAlt || colors.bg.surface,
              borderWidth: 1.5,
              borderColor: colors.border.focus || colors.text.link,
              borderRadius: radius.sm,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: spacing.xs,
            }}
          >
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <AppText variant="labelM" color={colors.text.primary} style={{ fontWeight: '700' }}>
                {t(
                  'doctor_detail.ai_picker_system_title',
                  '📁 Mở trình chọn tệp hệ thống (System Picker)',
                )}
              </AppText>
              <AppText variant="caption" color={colors.text.secondary}>
                {t(
                  'doctor_detail.ai_picker_system_subtitle',
                  'Duyệt và chọn ảnh bất kỳ từ bộ nhớ thiết bị, Thư viện ảnh, Drive...',
                )}
              </AppText>
            </View>
            <AppText variant="labelM" color={colors.text.link}>
              {t('doctor_detail.ai_picker_system_open', 'Mở →')}
            </AppText>
          </TouchableOpacity>

          <Divider style={{ marginVertical: spacing.xs }} />

          <AppText variant="caption" color={colors.text.secondary} style={{ fontWeight: '600' }}>
            {t(
              'doctor_detail.ai_picker_found_in_folder',
              'Tệp tìm thấy trong thư mục kiểm thử (/sdcard/Download, app storage):',
            )}
          </AppText>

          {availableFiles.length === 0 ? (
            <AppText variant="bodyM" color={colors.text.secondary}>
              {t(
                'doctor_detail.ai_picker_no_files',
                'Không tìm thấy tệp ảnh CT nào trong các thư mục quét mặc định.',
              )}
            </AppText>
          ) : (
            availableFiles.map((file) => (
              <TouchableOpacity
                key={file.path}
                onPress={() => handleSelectFile(file)}
                style={{
                  padding: spacing.md,
                  backgroundColor: colors.bg.surface,
                  borderWidth: 1,
                  borderColor: colors.border.default,
                  borderRadius: radius.sm,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1 }}>
                  <AppText variant="labelM" color={colors.text.primary}>
                    {file.name}
                  </AppText>
                  <AppText variant="caption" color={colors.text.secondary}>
                    {t('doctor_detail.ai_picker_file_size', {
                      size: Math.round(file.size / 1024),
                      path: file.path,
                      defaultValue: `Dung lượng: ${Math.round(file.size / 1024)} KB · ${file.path}`,
                    })}
                  </AppText>
                </View>
                <AppText variant="labelM" color={colors.text.link}>
                  {t('doctor_detail.ai_picker_analyze_btn', 'Phân tích →')}
                </AppText>
              </TouchableOpacity>
            ))
          )}
        </View>
      </BottomSheet>

      {/* BottomSheet nhập ghi chú lâm sàng tại điểm bác sĩ vừa chạm trên lát cắt CT (UI-10) */}
      <BottomSheet
        visible={Boolean(pendingAnnotationPoint)}
        onClose={() => {
          setPendingAnnotationPoint(null);
          setAnnotationNoteInput('');
        }}
        title={t('doctor_detail.annotation_modal_title', 'Thêm ghi chú thủ công trên ảnh CT')}
      >
        <View style={{ gap: spacing.sm, paddingBottom: spacing.md }}>
          {pendingAnnotationPoint && (
            <AppText variant="caption" color={colors.text.secondary}>
              {t('doctor_detail.annotation_marked_pos', {
                x: Math.round(pendingAnnotationPoint.xRatio * 100),
                y: Math.round(pendingAnnotationPoint.yRatio * 100),
                defaultValue: `Vị trí đã đánh dấu: X = ${Math.round(pendingAnnotationPoint.xRatio * 100)}%, Y = ${Math.round(pendingAnnotationPoint.yRatio * 100)}% (tách biệt với vùng AI)`,
              })}
            </AppText>
          )}
          <TextField
            label={t('doctor_detail.annotation_note_label', 'Nhận xét lâm sàng của bác sĩ *')}
            value={annotationNoteInput}
            onChangeText={setAnnotationNoteInput}
            placeholder={t(
              'doctor_detail.annotation_note_placeholder',
              'VD: Nốt mờ kính thùy trên phải ~8mm, theo dõi sau 3 tháng',
            )}
            multiline
          />
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <Button
              label={t('doctor_detail.common_dialog_cancel', 'Hủy')}
              variant="secondary"
              onPress={() => {
                setPendingAnnotationPoint(null);
                setAnnotationNoteInput('');
              }}
              style={{ flex: 1 }}
            />
            <Button
              label={t('common.save', 'Lưu ghi chú')}
              variant="primary"
              disabled={!annotationNoteInput.trim()}
              onPress={handleSaveManualAnnotation}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </BottomSheet>

      {/* Dialog xác nhận xóa lát cắt (Chính sách 1A & 2A) */}
      <Dialog
        visible={showDeleteSliceDialog}
        type="destructive"
        title={t('doctor_detail.case_image_delete_title', 'Xóa lát cắt CT này?')}
        body={t('doctor_detail.case_image_delete_body', {
          index: currentIndex,
          defaultValue: `Bạn có chắc chắn muốn xóa lát cắt #${currentIndex}? Kết quả AI tương ứng sẽ bị hủy và tệp ảnh sẽ được giải phóng khỏi bộ nhớ máy.`,
        })}
        confirmLabel={t('common.delete', 'Xóa')}
        cancelLabel={t('doctor_detail.common_dialog_cancel', 'Hủy')}
        onConfirm={handleConfirmDeleteSlice}
        onCancel={() => setShowDeleteSliceDialog(false)}
      />

      {/* Dialog xác nhận chia sẻ ảnh lát cắt (PHI) */}
      <Dialog
        visible={showShareSliceDialog}
        type="destructive"
        title={t('doctor_detail.pdf_share_confirm_title', 'Chia sẻ dữ liệu nhạy cảm?')}
        body={t('doctor_detail.ai_share_confirm_body', {
          slice: activeImage.sliceNumber,
          code: currentCase.caseCode,
          defaultValue: `Ảnh lát cắt #${activeImage.sliceNumber} thuộc ca ${currentCase.caseCode} chứa thông tin y tế của bệnh nhân. Chỉ chia sẻ qua kênh bảo mật với nhân viên y tế có thẩm quyền.`,
        })}
        confirmLabel={t('doctor_detail.pdf_share_confirm_proceed', 'Tiếp tục chia sẻ')}
        cancelLabel={t('doctor_detail.common_dialog_cancel', 'Hủy')}
        onConfirm={handleConfirmShareSlice}
        onCancel={() => setShowShareSliceDialog(false)}
      />

      {/* Dialog thông báo */}
      <Dialog
        visible={noticeDialog.visible}
        type="default"
        title={noticeDialog.title}
        body={noticeDialog.body}
        confirmLabel={t('doctor_detail.common_dialog_close', 'Đã hiểu')}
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
    </View>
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
  navBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  canvasWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  legendCard: {
    borderWidth: 1,
  },
  sliderCard: {
    borderWidth: 1,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaCard: {
    borderWidth: 1,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginVertical: 4,
    gap: 8,
  },
  metaLabel: {
    flexShrink: 0,
    maxWidth: '45%',
  },
  metaValue: {
    flex: 1,
    textAlign: 'right',
  },
  legalBox: {
    borderWidth: 1,
  },
});
