import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  IMAGE_CANVAS,
  HEATMAP_DEFAULT_OPACITY,
  MOCK_CT_PLACEHOLDER_BG,
  MOCK_CT_PLACEHOLDER_BORDER,
  MOCK_CT_LOBE_BG,
  MOCK_CT_SPINE_BG,
  MOCK_CT_HEATMAP_SPOT_BG,
  MOCK_CT_HEATMAP_SPOT_GLOW,
  MOCK_CT_TEXT_LIGHT,
  ANNOTATION_PIN_COLOR,
  ANNOTATION_PIN_ACTIVE,
  ANNOTATION_PIN_RING,
  ANNOTATION_PIN_WHITE,
} from '../theme/heatmap';
import { AppText } from './AppText';

export interface CTManualAnnotationPin {
  id: string;
  xRatio: number;
  yRatio: number;
  note: string;
}

export interface CTImageViewProps {
  /** Nguồn ảnh CT gốc (hoặc ảnh minh họa giả lập) */
  imageSource?: ImageSourcePropType | { uri: string };
  /** Nguồn ảnh lớp phủ Grad-CAM (nếu có) */
  heatmapSource?: ImageSourcePropType | { uri: string };
  /** Bật/tắt lớp phủ Grad-CAM */
  showHeatmap?: boolean;
  /** Độ phủ lớp Grad-CAM từ 0 đến 1, mặc định 0.4 (HEATMAP_DEFAULT_OPACITY) */
  heatmapOpacity?: number;
  /** Nguồn ảnh lớp phủ vùng nghi ngờ (hộp đỏ/cam, tô mờ, số thứ tự) */
  overlaySource?: ImageSourcePropType | { uri: string };
  /** Nguồn ảnh lớp phủ phụ (viền phổi xanh lá) */
  secondaryOverlaySource?: ImageSourcePropType | { uri: string };
  /** Kích thước vuông hiển thị (mặc định 340dp) */
  size?: number;
  /** Nhãn cảnh báo/thông tin (ví dụ: "ON-DEVICE AI THỰC") */
  watermarkText?: string;
  /** Danh sách các điểm ghi chú thủ công của bác sĩ (độc lập với vùng AI) */
  annotations?: CTManualAnnotationPin[];
  /** Bật chế độ chạm trực tiếp lên ảnh CT để đặt điểm đánh dấu thủ công */
  annotationMode?: boolean;
  /** Callback khi bác sĩ chạm đặt điểm đánh dấu mới (tọa độ chuẩn hóa 0..1) */
  onAddAnnotationPoint?: (xRatio: number, yRatio: number) => void;
  /** Callback khi bác sĩ chạm vào một điểm đánh dấu đã có */
  onSelectAnnotation?: (id: string) => void;
  /** ID điểm đánh dấu đang được chọn nổi bật */
  selectedAnnotationId?: string | null;
  /** Báo cho ScrollView cha khóa cuộn dọc khi đang phóng to / kéo ảnh */
  onInteractionChange?: (isInteracting: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/**
 * Khung xem ảnh cắt lớp CT y tế (CTImageView) — Nâng cấp UI-10:
 * - Nền cố định màu IMAGE_CANVAS bất kể chế độ sáng/tối.
 * - Hỗ trợ Pinch-to-Zoom (1.0x – 4.0x), Pan có giới hạn biên, Double-Tap 2.2x / Reset 1.0x
 *   và thanh công cụ phóng to nhanh (− / 1.0x / +) tiện thao tác một tay.
 * - Hỗ trợ đặt điểm đánh dấu & ghi chú thủ công của bác sĩ bám sát theo tọa độ ảnh khi zoom/pan.
 */
export const CTImageView: React.FC<CTImageViewProps> = ({
  imageSource,
  heatmapSource,
  showHeatmap = false,
  heatmapOpacity = HEATMAP_DEFAULT_OPACITY,
  overlaySource,
  secondaryOverlaySource,
  size = 340,
  watermarkText,
  annotations = [],
  annotationMode = false,
  onAddAnnotationPoint,
  onSelectAnnotation,
  selectedAnnotationId = null,
  onInteractionChange,
  style,
}) => {
  const { t } = useTranslation();
  const pan = React.useMemo(() => new Animated.ValueXY({ x: 0, y: 0 }), []);
  const scale = React.useMemo(() => new Animated.Value(1), []);
  const [currentScale, setCurrentScale] = useState(1);

  const initialDistanceRef = useRef<number | null>(null);
  const initialScaleRef = useRef<number>(1);
  const scaleValRef = useRef<number>(1);
  const panValRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTapRef = useRef<number>(0);
  const movedDuringTouchRef = useRef<boolean>(false);

  const annotationModeRef = useRef(annotationMode);
  const onAddPointRef = useRef(onAddAnnotationPoint);
  const onInteractionRef = useRef(onInteractionChange);

  useEffect(() => {
    annotationModeRef.current = annotationMode;
    onAddPointRef.current = onAddAnnotationPoint;
    onInteractionRef.current = onInteractionChange;
  }, [annotationMode, onAddAnnotationPoint, onInteractionChange]);

  const clampPan = (x: number, y: number, s: number) => {
    const maxOffset = ((s - 1) * size) / 2;
    return {
      x: Math.max(-maxOffset, Math.min(maxOffset, x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, y)),
    };
  };

  const applyScaleAnimated = (nextScale: number) => {
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
    const clampedPan = clampedScale <= 1.01 ? { x: 0, y: 0 } : clampPan(panValRef.current.x, panValRef.current.y, clampedScale);
    scaleValRef.current = clampedScale;
    panValRef.current = clampedPan;
    setCurrentScale(clampedScale);

    Animated.parallel([
      Animated.spring(scale, { toValue: clampedScale, useNativeDriver: true, friction: 7, tension: 80 }),
      Animated.spring(pan, { toValue: clampedPan, useNativeDriver: true, friction: 7, tension: 80 }),
    ]).start();
  };

  const calcDistance = (touches: readonly { pageX: number; pageY: number }[]): number => {
    if (touches.length < 2) return 0;
    const [t1, t2] = touches;
    const dx = t1.pageX - t2.pageX;
    const dy = t1.pageY - t2.pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const panResponder = React.useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: (evt) => {
          return evt.nativeEvent.touches.length >= 1;
        },
        onMoveShouldSetPanResponder: (evt, gestureState) => {
          if (evt.nativeEvent.touches.length >= 2) return true;
          if (scaleValRef.current > 1.02 && (Math.abs(gestureState.dx) > 4 || Math.abs(gestureState.dy) > 4)) {
            return true;
          }
          return false;
        },
        onPanResponderGrant: () => {
          movedDuringTouchRef.current = false;
          initialDistanceRef.current = null;
          initialScaleRef.current = scaleValRef.current;
          panStartRef.current = { ...panValRef.current };
          if (scaleValRef.current > 1.02) {
            onInteractionRef.current?.(true);
          }
        },
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            movedDuringTouchRef.current = true;
            onInteractionRef.current?.(true);
            const dist = calcDistance(touches);
            if (initialDistanceRef.current === null) {
              initialDistanceRef.current = dist;
              initialScaleRef.current = scaleValRef.current;
            } else if (initialDistanceRef.current > 0) {
              const newScale = Math.max(
                MIN_SCALE,
                Math.min(MAX_SCALE, (dist / initialDistanceRef.current) * initialScaleRef.current),
              );
              scaleValRef.current = newScale;
              scale.setValue(newScale);
              const clamped = clampPan(panValRef.current.x, panValRef.current.y, newScale);
              panValRef.current = clamped;
              pan.setValue(clamped);
              setCurrentScale(newScale);
            }
          } else if (touches.length === 1 && scaleValRef.current > 1.02) {
            if (Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5) {
              movedDuringTouchRef.current = true;
            }
            const next = clampPan(
              panStartRef.current.x + gestureState.dx,
              panStartRef.current.y + gestureState.dy,
              scaleValRef.current,
            );
            panValRef.current = next;
            pan.setValue(next);
          }
        },
        onPanResponderRelease: (evt) => {
          onInteractionRef.current?.(false);
          if (movedDuringTouchRef.current) {
            if (scaleValRef.current <= 1.05) {
              applyScaleAnimated(1);
            }
            return;
          }

          // Nếu đang bật chế độ Đánh dấu thủ công của bác sĩ -> chuyển đổi điểm chạm thành tọa độ chuẩn hóa [0..1]
          if (annotationModeRef.current && onAddPointRef.current) {
            const locX = evt.nativeEvent.locationX;
            const locY = evt.nativeEvent.locationY;
            const s = scaleValRef.current;
            const center = size / 2;
            const unscaledX = (locX - center - panValRef.current.x) / s + center;
            const unscaledY = (locY - center - panValRef.current.y) / s + center;
            const xRatio = Math.max(0.02, Math.min(0.98, unscaledX / size));
            const yRatio = Math.max(0.02, Math.min(0.98, unscaledY / size));
            onAddPointRef.current(xRatio, yRatio);
            return;
          }

          // Kiểm tra chạm đúp thực sự (< 300ms) để phóng to 2.2x hoặc đặt lại 1.0x
          const now = evt.nativeEvent.timestamp;
          if (lastTapRef.current > 0 && now - lastTapRef.current < 300) {
            lastTapRef.current = 0;
            if (scaleValRef.current > 1.1) {
              applyScaleAnimated(1);
            } else {
              applyScaleAnimated(2.2);
            }
          } else {
            lastTapRef.current = now;
          }
        },
        onPanResponderTerminate: () => {
          onInteractionRef.current?.(false);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pan, scale, size],
  );

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: IMAGE_CANVAS,
          borderWidth: annotationMode ? 2 : 0,
          borderColor: annotationMode ? ANNOTATION_PIN_COLOR : 'transparent',
        },
        style,
      ]}
    >
      <View style={styles.touchLayer} {...panResponder.panHandlers}>
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.imageWrapper,
            {
              transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }],
            },
          ]}
        >
          {/* Ảnh CT gốc */}
          {imageSource ? (
            <Image source={imageSource} style={styles.image} resizeMode="contain" />
          ) : (
            <View style={styles.placeholder}>
              <View style={styles.mockLungLobe} />
              <View style={styles.mockSpine} />
            </View>
          )}

          {/* Lớp phủ bản đồ Grad-CAM */}
          {showHeatmap && (
            <View
              pointerEvents="none"
              style={[styles.heatmapOverlay, { opacity: Math.max(0, Math.min(1, heatmapOpacity)) }]}
            >
              {heatmapSource ? (
                <Image source={heatmapSource} style={styles.image} resizeMode="contain" />
              ) : (
                <View style={styles.mockHeatmapSpot} />
              )}
            </View>
          )}

          {/* Lớp phủ phụ (viền phổi xanh lá) */}
          {secondaryOverlaySource && (
            <View style={styles.heatmapOverlay} pointerEvents="none">
              <Image source={secondaryOverlaySource} style={styles.image} resizeMode="contain" />
            </View>
          )}

          {/* Lớp phủ vùng nghi ngờ AI (tô mờ, viền, bounding box, số 1 2 3) */}
          {overlaySource && (
            <View style={styles.heatmapOverlay} pointerEvents="none">
              <Image source={overlaySource} style={styles.image} resizeMode="contain" />
            </View>
          )}

          {/* Lớp đánh dấu thủ công của bác sĩ (Pin màu xanh dương nhạt, tách biệt hoàn toàn vùng AI) */}
          {annotations.map((pin, idx) => {
            const isSelected = selectedAnnotationId === pin.id;
            return (
              <Pressable
                key={pin.id}
                onPress={() => onSelectAnnotation?.(pin.id)}
                style={[
                  styles.annotationPin,
                  {
                    left: pin.xRatio * size - 13,
                    top: pin.yRatio * size - 13,
                    backgroundColor: isSelected ? ANNOTATION_PIN_ACTIVE : 'rgba(14, 165, 233, 0.92)',
                    borderColor: isSelected ? ANNOTATION_PIN_RING : ANNOTATION_PIN_WHITE,
                    transform: [{ scale: isSelected ? 1.15 : 1 }],
                  },
                ]}
              >
                <AppText variant="caption" color={ANNOTATION_PIN_WHITE} style={styles.annotationPinText}>
                  {idx + 1}
                </AppText>
              </Pressable>
            );
          })}
        </Animated.View>
      </View>

      {/* Dấu watermark nguồn ảnh */}
      {watermarkText && (
        <View style={styles.watermarkBadge} pointerEvents="none">
          <AppText variant="labelS" color={MOCK_CT_TEXT_LIGHT}>
            {watermarkText}
          </AppText>
        </View>
      )}

      {/* Nhãn thông báo đang bật chế độ chạm đánh dấu thủ công */}
      {annotationMode && (
        <View style={styles.annotationModeBadge} pointerEvents="none">
          <AppText variant="caption" color={ANNOTATION_PIN_WHITE} style={{ fontWeight: '700' }}>
            {t('doctor_detail.annotation_tap_hint', 'Chạm lên ảnh CT để đặt ghi chú')}
          </AppText>
        </View>
      )}

      {/* Thanh điều khiển phóng to nhanh 1 tay (− / 1.0x / +) */}
      <View style={styles.zoomControlsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thu nhỏ ảnh CT"
          onPress={() => applyScaleAnimated(scaleValRef.current - 0.5)}
          style={styles.zoomCtrlBtn}
        >
          <AppText variant="labelS" color={ANNOTATION_PIN_WHITE}>
            −
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đặt lại phóng to 1x"
          onPress={() => applyScaleAnimated(1)}
          style={styles.zoomCtrlValBtn}
        >
          <AppText variant="caption" color={ANNOTATION_PIN_WHITE} style={{ fontWeight: '700' }}>
            {`${currentScale.toFixed(1)}x`}
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Phóng to ảnh CT"
          onPress={() => applyScaleAnimated(scaleValRef.current + 0.5)}
          style={styles.zoomCtrlBtn}
        >
          <AppText variant="labelS" color={ANNOTATION_PIN_WHITE}>
            +
          </AppText>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  touchLayer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '80%',
    height: '80%',
    borderRadius: 120,
    backgroundColor: MOCK_CT_PLACEHOLDER_BG,
    borderWidth: 1,
    borderColor: MOCK_CT_PLACEHOLDER_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockLungLobe: {
    width: 140,
    height: 180,
    borderRadius: 70,
    backgroundColor: MOCK_CT_LOBE_BG,
    opacity: 0.7,
  },
  mockSpine: {
    position: 'absolute',
    bottom: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: MOCK_CT_SPINE_BG,
  },
  heatmapOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockHeatmapSpot: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: MOCK_CT_HEATMAP_SPOT_BG,
    shadowColor: MOCK_CT_HEATMAP_SPOT_GLOW,
    shadowRadius: 30,
    shadowOpacity: 0.9,
    elevation: 10,
    top: -20,
    right: -30,
  },
  annotationPin: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  annotationPinText: {
    fontWeight: '800',
    fontSize: 11,
  },
  watermarkBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  annotationModeBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(14, 165, 233, 0.92)',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  zoomControlsRow: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
  },
  zoomCtrlBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomCtrlValBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
});
