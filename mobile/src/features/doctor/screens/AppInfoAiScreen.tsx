import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import { AppText, Banner, Divider, StatusBadge, TopBar } from '../../../ui/components';
import { Icon } from '../../../ui/icons';

export interface AppInfoAiScreenProps {
  onBack: () => void;
}

export const AppInfoAiScreen: React.FC<AppInfoAiScreenProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const renderInfoRow = (label: string, value: string) => (
    <View style={[styles.metaRow, { marginTop: spacing.xs }]}>
      <AppText variant="bodyS" color={colors.text.secondary} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText
        variant="labelM"
        color={colors.text.primary}
        style={{ flex: 1.4, textAlign: 'right' }}
      >
        {value}
      </AppText>
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('app_info_ai.title', 'Thông tin ứng dụng và AI')}
        type="stack"
        onBackPress={onBack}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Khuyến cáo phạm vi nghiên cứu */}
        <Banner
          type="warning"
          title={t('app_info_ai.disclaimer_title', 'Lưu ý quan trọng')}
          body={t(
            'app_info_ai.disclaimer_body',
            '• Kết quả AI chỉ để tham khảo, không thay thế kết luận của bác sĩ. Điểm dự đoán không phải xác suất mắc bệnh.\n• Grad-CAM là vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u.\n• LungCT là sản phẩm nghiên cứu.',
          )}
          style={{ marginBottom: spacing.md }}
        />

        {/* Phiên bản ứng dụng & Mô hình */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <View style={styles.cardTitleRow}>
            <Icon name="on-device" size={20} color={colors.brand.primary} />
            <AppText
              variant="titleS"
              color={colors.text.primary}
              style={{ flex: 1, flexShrink: 1 }}
            >
              {t('app_info_ai.version_section', 'Phiên bản ứng dụng và mô hình')}
            </AppText>
            <StatusBadge label="On-Device FP32" tone="info" icon="on-device" />
          </View>

          <Divider style={{ marginVertical: spacing.sm }} />

          {renderInfoRow(
            t('app_info_ai.app_version_label', 'Ứng dụng'),
            'LungCT Android v1.0.29 (Build 30)',
          )}
          {renderInfoRow(
            t('app_info_ai.model_name_label', 'Mô hình AI'),
            'Adaptive AACNN–ViT (FP32)',
          )}
          {renderInfoRow(
            t('app_info_ai.model_version_label', 'Phiên bản checkpoint'),
            '20261122T082142_409115Z',
          )}
          {renderInfoRow(
            t('app_info_ai.runtime_label', 'Runtime suy luận'),
            'ONNX Runtime 1.31.1 + LiteRT 1.4.0',
          )}
          {renderInfoRow(
            t('app_info_ai.storage_label', 'Lưu trữ trên máy'),
            t('app_info_ai.storage_value', 'Mã hóa cục bộ trên thiết bị'),
          )}
        </View>

        {/* Kiến trúc Adaptive AACNN-ViT & Vai trò 2 nhánh */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <View style={styles.cardTitleRow}>
            <Icon name="ai-analysis" size={20} color={colors.brand.primary} />
            <AppText
              variant="titleS"
              color={colors.text.primary}
              style={{ marginLeft: 8, flex: 1 }}
            >
              {t('app_info_ai.arch_section', 'Kiến trúc lai Adaptive AACNN–ViT')}
            </AppText>
          </View>

          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.arch_overview',
              'LungCT phân tích ảnh CT trực tiếp trên điện thoại, không gửi ảnh đến máy chủ để phân tích. Khi bác sĩ bật sao lưu, ảnh CT và phiếu PDF được lưu trên Cloud Storage.',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t('app_info_ai.branch_vit_title', '1. Nhánh ViT (ONNX Runtime)')}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.branch_vit_desc',
              'Trích đặc trưng toàn cục (768 chiều) trên toàn lát cắt CT qua vit_cls.onnx.',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t('app_info_ai.branch_cnn_title', '2. Nhánh AACNN & Hợp nhất (LiteRT)')}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.branch_cnn_desc',
              'Kết hợp đặc trưng CNN và ViT qua fusion_model.tflite để xuất điểm 3 lớp: Benign (Lành tính), Malignant (Ác tính), Normal (Bình thường).',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t('app_info_ai.preprocess_title', '3. Tiền xử lý ảnh đầu vào')}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.preprocess_desc',
              'Nhận ảnh CT 2D (JPG/PNG), đổi kích thước và chuẩn hóa Float32 trên điện thoại trước khi suy luận.',
            )}
          </AppText>
        </View>

        {/* Cơ chế Grad-CAM */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
              marginBottom: spacing.md,
            },
          ]}
        >
          <View style={styles.cardTitleRow}>
            <Icon name="grad-cam" size={20} color={colors.brand.primary} />
            <AppText
              variant="titleS"
              color={colors.text.primary}
              style={{ marginLeft: 8, flex: 1 }}
            >
              {t('app_info_ai.gradcam_section', 'Giải thích bằng Grad-CAM')}
            </AppText>
          </View>

          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.gradcam_desc',
              'Tính Grad-CAM trực tiếp trên điện thoại từ lớp tích chập cuối. Bản đồ nhiệt và vùng ảnh hưởng cao chỉ cho biết vùng mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u.',
            )}
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  card: {
    borderWidth: 1,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  paragraph: {
    marginTop: 6,
    lineHeight: 20,
  },
});
