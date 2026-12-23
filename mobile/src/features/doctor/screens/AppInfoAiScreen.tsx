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
        title={t('app_info_ai.title', 'Thông tin ứng dụng & AI')}
        type="stack"
        onBackPress={onBack}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 3 Khuyến cáo y khoa & giới hạn nghiên cứu bắt buộc */}
        <Banner
          type="warning"
          title={t('app_info_ai.disclaimer_title', 'Khuyến cáo quan trọng về phạm vi nghiên cứu')}
          body={t(
            'app_info_ai.disclaimer_body',
            '• Điểm dự đoán của mô hình KHÔNG phải xác suất mắc bệnh đã được xác nhận lâm sàng.\n• Grad-CAM thể hiện vùng ảnh đóng góp nhiều nhất vào dự đoán của mô hình, KHÔNG xác nhận hay định vị vị trí khối u.\n• LungCT là sản phẩm nghiên cứu khóa luận tốt nghiệp, KHÔNG thay thế kết luận chuyên môn của bác sĩ.',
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
              style={{ marginLeft: 8, flex: 1 }}
            >
              {t('app_info_ai.version_section', 'Phiên bản ứng dụng & mô hình')}
            </AppText>
            <StatusBadge label="On-Device FP32" tone="info" icon="on-device" />
          </View>

          <Divider style={{ marginVertical: spacing.sm }} />

          {renderInfoRow(
            t('app_info_ai.app_version_label', 'Ứng dụng'),
            'LungCT Android v1.0.24 (Build 25)',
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
            t('app_info_ai.storage_label', 'Bảo mật lưu trữ'),
            'SQLCipher 4.6.1 + Android Keystore',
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
              'LungCT chạy 100% suy luận trực tiếp trên điện thoại Android theo kiến trúc Edge AI thuần túy, không gửi ảnh CT lên máy chủ hay API bên ngoài.',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t('app_info_ai.branch_vit_title', '1. Nhánh Vision Transformer — ViT (ONNX Runtime)')}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.branch_vit_desc',
              'Tệp vit_cls.onnx chạy qua ONNX Runtime Mobile (1.31.1), trích xuất vector đặc trưng toàn cục CLS token (768 chiều) giúp nắm bắt ngữ cảnh cấu trúc phổi trên toàn bộ lát cắt.',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t(
              'app_info_ai.branch_cnn_title',
              '2. Nhánh AACNN & Tầng Hợp nhất — Fusion (LiteRT / TFLite)',
            )}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.branch_cnn_desc',
              'Tệp fusion_model.tflite chạy qua Google LiteRT (1.4.0), kết hợp đặc trưng kết cấu cục bộ từ mạng tích chập (CNN) với CLS token 768 chiều từ ViT để xuất điểm dự đoán 3 lớp cố định: 0: Benign (Lành tính), 1: Malignant (Ác tính), 2: Normal (Bình thường).',
            )}
          </AppText>

          <AppText variant="labelM" color={colors.text.primary} style={{ marginTop: spacing.sm }}>
            {t('app_info_ai.preprocess_title', '3. Quy trình tiền xử lý đầu vào')}
          </AppText>
          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.preprocess_desc',
              'Nhận lát cắt ảnh CT 2D (JPG/PNG), giải mã cục bộ, chuẩn hóa kích thước 224×224 bằng nội suy Nearest Resampling (tương đương Pillow Nearest) và chuẩn hóa tensor Float32 đồng nhất với quá trình huấn luyện.',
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
              {t('app_info_ai.gradcam_section', 'Cơ chế giải thích Grad-CAM On-Device')}
            </AppText>
          </View>

          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.gradcam_desc',
              'Ứng dụng tính toán bản đồ Grad-CAM trực tiếp trên thiết bị từ lớp tích chập cuối conv5_block3_out bằng nhánh gradcam_tail.tflite xuất đầu ra pre-softmax logits (khắc phục lỗi bão hòa ZERO_CAM khi điểm số tiến gần 1,0). Bản đồ nhiệt và khung "Vùng ảnh hưởng cao" chỉ minh họa vùng ảnh mà mô hình dựa vào nhiều nhất khi dự đoán để bác sĩ kiểm tra tính hợp lý, không dùng để khoanh vùng hay khẳng định vị trí tổn thương.',
            )}
          </AppText>
        </View>

        {/* Kết quả thực nghiệm & Giới hạn đã ghi nhận */}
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
            <Icon name="info" size={20} color={colors.brand.primary} />
            <AppText
              variant="titleS"
              color={colors.text.primary}
              style={{ marginLeft: 8, flex: 1 }}
            >
              {t('app_info_ai.results_section', 'Kết quả thực nghiệm & giới hạn đã ghi nhận')}
            </AppText>
          </View>

          <AppText variant="bodyS" color={colors.text.secondary} style={styles.paragraph}>
            {t(
              'app_info_ai.results_body',
              '• Tương đương số học (158 ảnh Validation IQ-OTH/NCCD): Khớp nhãn 158/158 (100%) giữa Colab gốc và On-Device (ONNX + LiteRT), độ chính xác 153/158 (96,84%), sai lệch điểm trung bình 9,96 × 10⁻⁵.\n• Đo kiểm trên thiết bị thật (Xiaomi Redmi Note 12 Turbo — Snapdragon 7+ Gen 2): Độ trễ suy luận ~1,9–3,5 giây/lát cắt (kèm Grad-CAM), RAM đỉnh ~975 MiB PSS (< 1 GB), khóa SQLCipher nằm trong phần cứng TEE.\n• Giới hạn ngoài phân phối (Kiểm thử 6 ảnh LIDC-IDRI độc lập): Mô hình chịu ảnh hưởng của Domain Shift (khác biệt máy chụp/cửa sổ HU) và hiện tượng Shortcut Learning ở một số mẫu ác tính (vùng ảnh hưởng cao lệch ra ngoài nhu mô phổi). Do đó mô hình chưa được đánh giá lâm sàng rộng và chỉ phục vụ nghiên cứu hỗ trợ tham khảo.',
            )}
          </AppText>
        </View>

        {/* Thông tin đề tài khóa luận */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.md,
              padding: spacing.md,
            },
          ]}
        >
          <AppText variant="labelM" color={colors.text.primary}>
            {t('app_info_ai.thesis_section', 'Thông tin đề tài khóa luận tốt nghiệp')}
          </AppText>
          {renderInfoRow(
            t('app_info_ai.thesis_student', 'Sinh viên thực hiện'),
            'Dương Hải Đăng (49.01.103.020)',
          )}
          {renderInfoRow(
            t('app_info_ai.thesis_advisor', 'Giảng viên hướng dẫn'),
            'ThS. Trịnh Huy Hoàng',
          )}
          {renderInfoRow(
            t('app_info_ai.thesis_dataset', 'Bộ dữ liệu nghiên cứu'),
            'IQ-OTH/NCCD (ẩn danh, 2D JPG/PNG)',
          )}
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
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  paragraph: {
    marginTop: 6,
    lineHeight: 20,
  },
});
