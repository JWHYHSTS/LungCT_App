import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import { AppText, Banner, TopBar } from '../../../ui/components';
import { Icon, type IconName } from '../../../ui/icons';

export interface UserGuideScreenProps {
  onBack: () => void;
}

interface GuideStepConfig {
  id: string;
  stepNumber: number;
  icon: IconName;
  titleKey: string;
  defaultTitle: string;
  summaryKey: string;
  defaultSummary: string;
  detailsKey: string;
  defaultDetails: string;
  image?: ImageSourcePropType;
  captionKey?: string;
  defaultCaption?: string;
}

const GUIDE_IMAGES = {
  home: require('../../../../assets/guide/guide_home.jpg') as ImageSourcePropType,
  multislice: require('../../../../assets/guide/guide_multislice.jpg') as ImageSourcePropType,
  gradcam: require('../../../../assets/guide/guide_gradcam.jpg') as ImageSourcePropType,
  pdf: require('../../../../assets/guide/guide_pdf.jpg') as ImageSourcePropType,
};

const GUIDE_STEPS: GuideStepConfig[] = [
  {
    id: 'auth',
    stepNumber: 1,
    icon: 'profile',
    titleKey: 'user_guide.step1_title',
    defaultTitle: 'Đăng ký và đăng nhập',
    summaryKey: 'user_guide.step1_summary',
    defaultSummary: 'Tạo tài khoản bác sĩ, chờ duyệt và đăng nhập.',
    detailsKey: 'user_guide.step1_details',
    defaultDetails:
      '• Bấm "Đăng ký" và nhập họ tên, email, nơi công tác, chuyên khoa.\n• Chờ quản trị viên duyệt tài khoản.\n• Sau khi đăng nhập, bạn vẫn dùng được AI trên điện thoại khi ngoại tuyến.',
  },
  {
    id: 'patient',
    stepNumber: 2,
    icon: 'patients',
    titleKey: 'user_guide.step2_title',
    defaultTitle: 'Tạo hồ sơ bệnh nhân',
    summaryKey: 'user_guide.step2_summary',
    defaultSummary: 'Thêm và quản lý bệnh nhân theo tài khoản của bạn.',
    detailsKey: 'user_guide.step2_details',
    defaultDetails:
      '• Mở tab "Bệnh nhân" hoặc "Trang chủ", bấm "Thêm bệnh nhân".\n• Nhập mã bệnh nhân, họ tên, ngày sinh, giới tính và triệu chứng.\n• Hồ sơ được lưu riêng trên máy theo tài khoản của bạn.',
    image: GUIDE_IMAGES.home,
    captionKey: 'user_guide.step2_caption',
    defaultCaption: 'Trang chủ LungCT với thao tác tạo bệnh nhân và xem ca nháp.',
  },
  {
    id: 'case',
    stepNumber: 3,
    icon: 'cases',
    titleKey: 'user_guide.step3_title',
    defaultTitle: 'Tạo ca mới',
    summaryKey: 'user_guide.step3_summary',
    defaultSummary: 'Mở hồ sơ bệnh nhân và tạo ca theo ngày chụp.',
    detailsKey: 'user_guide.step3_details',
    defaultDetails:
      '• Trong Chi tiết bệnh nhân, bấm "+ Tạo ca mới".\n• Ca mới ở trạng thái "Nháp" để thêm ảnh CT và ghi nhận xét.\n• Xong việc thì bấm "Hoàn tất ca" để khóa chỉ xem.',
  },
  {
    id: 'multi-image',
    stepNumber: 4,
    icon: 'ct-stack',
    titleKey: 'user_guide.step4_title',
    defaultTitle: 'Thêm một hoặc nhiều ảnh CT',
    summaryKey: 'user_guide.step4_summary',
    defaultSummary: 'Chọn nhiều ảnh CT (JPG/PNG), chọn 1 ảnh hoặc chụp camera.',
    detailsKey: 'user_guide.step4_details',
    defaultDetails:
      '• Trong Chi tiết ca, bấm "+ Thêm ảnh CT" để chọn nhiều ảnh, 1 ảnh hoặc chụp camera.\n• Kiểm tra lại ảnh trên màn hình xem trước và bỏ chọn ảnh không cần.\n• Ảnh được giữ trên điện thoại để phân tích AI; chỉ sao lưu lên Cloud Storage khi bạn bật trong Trung tâm đồng bộ.',
    image: GUIDE_IMAGES.multislice,
    captionKey: 'user_guide.step4_caption',
    defaultCaption: 'Chi tiết ca với danh sách ảnh CT và phân tích hàng loạt.',
  },
  {
    id: 'analyze',
    stepNumber: 5,
    icon: 'on-device',
    titleKey: 'user_guide.step5_title',
    defaultTitle: 'Phân tích bằng AI trên điện thoại',
    summaryKey: 'user_guide.step5_summary',
    defaultSummary: 'Phân tích từng ảnh hoặc nhiều ảnh ngay trên điện thoại, không cần mạng.',
    detailsKey: 'user_guide.step5_details',
    defaultDetails:
      '• Bấm "Phân tích ảnh chưa xử lý" hoặc "Phân tích tất cả ảnh" trong Chi tiết ca.\n• Ứng dụng chạy lần lượt từng ảnh; bạn có thể dừng hoặc thử lại ảnh lỗi.\n• Kết quả AI chỉ để tham khảo, mỗi ảnh được đánh giá riêng.',
  },
  {
    id: 'gradcam',
    stepNumber: 6,
    icon: 'grad-cam',
    titleKey: 'user_guide.step6_title',
    defaultTitle: 'Xem kết quả phân loại và Grad-CAM',
    summaryKey: 'user_guide.step6_summary',
    defaultSummary: 'Xem điểm 3 lớp, bản đồ nhiệt Grad-CAM và vùng ảnh hưởng cao.',
    detailsKey: 'user_guide.step6_details',
    defaultDetails:
      '• Chạm vào từng ảnh CT để xem điểm 3 lớp (Lành tính, Ác tính, Bình thường).\n• Chuyển giữa Ảnh gốc, Grad-CAM và Vùng ảnh hưởng cao; có thể phóng to và ghim ghi chú.\n• Grad-CAM là vùng ảnh mô hình dựa vào nhiều khi dự đoán, không phải vị trí khối u.',
    image: GUIDE_IMAGES.gradcam,
    captionKey: 'user_guide.step6_caption',
    defaultCaption: 'Kết quả AI với vùng ảnh hưởng cao và ghim ghi chú của bác sĩ.',
  },
  {
    id: 'feedback',
    stepNumber: 7,
    icon: 'medical-notes',
    titleKey: 'user_guide.step7_title',
    defaultTitle: 'Gửi phản hồi kết quả AI',
    summaryKey: 'user_guide.step7_summary',
    defaultSummary: 'Đánh giá dự đoán AI và mức độ hữu ích của Grad-CAM cho từng ảnh.',
    detailsKey: 'user_guide.step7_details',
    defaultDetails:
      '• Dưới kết quả AI của mỗi ảnh, chọn Đồng ý, Không đồng ý hoặc Chưa đủ thông tin.\n• Có thể đánh giá thêm Grad-CAM và nhập nhận xét ngắn.\n• Phản hồi được lưu riêng, không thay đổi kết quả AI ban đầu.',
  },
  {
    id: 'pdf',
    stepNumber: 8,
    icon: 'pdf-export',
    titleKey: 'user_guide.step8_title',
    defaultTitle: 'Xuất phiếu PDF',
    summaryKey: 'user_guide.step8_summary',
    defaultSummary: 'Tạo phiếu PDF ngay trên điện thoại để lưu hoặc chia sẻ.',
    detailsKey: 'user_guide.step8_details',
    defaultDetails:
      '• Trong Chi tiết ca, bấm "Xuất PDF" và chọn ngôn ngữ cùng ảnh đính kèm.\n• Mỗi lần xuất tạo một phiếu PDF riêng trên máy.\n• Phiếu PDF có thông tin bệnh nhân, chỉ chia sẻ cho người có thẩm quyền.',
    image: GUIDE_IMAGES.pdf,
    captionKey: 'user_guide.step8_caption',
    defaultCaption: 'Xem trước phiếu PDF đa lát cắt tạo trên điện thoại.',
  },
  {
    id: 'sync-trash',
    stepNumber: 9,
    icon: 'sync',
    titleKey: 'user_guide.step9_title',
    defaultTitle: 'Đồng bộ và quản lý dữ liệu',
    summaryKey: 'user_guide.step9_summary',
    defaultSummary: 'Đồng bộ hồ sơ, bật/tắt sao lưu và quản lý Thùng rác.',
    detailsKey: 'user_guide.step9_details',
    defaultDetails:
      '• Mở "Trung tâm đồng bộ" để đồng bộ bệnh nhân, ca và bật/tắt sao lưu ảnh CT, phiếu PDF lên Cloud Storage.\n• Mở "Thùng rác" để khôi phục bệnh nhân, ca hoặc xóa vĩnh viễn.\n• Xóa vĩnh viễn không thể khôi phục và xóa cả trên đám mây.',
  },
];

export const UserGuideScreen: React.FC<UserGuideScreenProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const [expandedId, setExpandedId] = useState<string>('auth');

  const toggleStep = (id: string) => {
    setExpandedId((prev) => (prev === id ? '' : id));
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('user_guide.title', 'Hướng dẫn sử dụng')}
        type="stack"
        onBackPress={onBack}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        <Banner
          type="info"
          title={t('user_guide.intro_title', 'Hướng dẫn nhanh (9 bước)')}
          body={t(
            'user_guide.intro_body',
            'Chạm vào từng bước để xem hướng dẫn ngắn và ảnh minh họa.',
          )}
          style={{ marginBottom: spacing.md }}
        />

        {GUIDE_STEPS.map((step) => {
          const isExpanded = expandedId === step.id;
          return (
            <View
              key={step.id}
              style={[
                styles.stepCard,
                {
                  backgroundColor: colors.bg.surface,
                  borderColor: isExpanded ? colors.brand.primary : colors.border.default,
                  borderRadius: radius.md,
                  marginBottom: spacing.sm,
                },
              ]}
            >
              <Pressable
                onPress={() => toggleStep(step.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                style={[styles.stepHeader, { padding: spacing.md }]}
              >
                <View
                  style={[
                    styles.stepBadge,
                    { backgroundColor: colors.bg.sunken, borderRadius: radius.full },
                  ]}
                >
                  <AppText variant="labelS" color={colors.brand.primary}>
                    {step.stepNumber}
                  </AppText>
                </View>

                <View style={styles.stepHeaderText}>
                  <View style={styles.stepTitleRow}>
                    <Icon name={step.icon} size={18} color={colors.brand.primary} />
                    <AppText
                      variant="titleS"
                      color={colors.text.primary}
                      style={{ marginLeft: 6, flex: 1 }}
                    >
                      {t(step.titleKey, step.defaultTitle)}
                    </AppText>
                  </View>
                  <AppText variant="bodyS" color={colors.text.secondary} style={{ marginTop: 4 }}>
                    {t(step.summaryKey, step.defaultSummary)}
                  </AppText>
                </View>

                <View style={isExpanded ? { transform: [{ rotate: '90deg' }] } : undefined}>
                  <Icon name="chevron-right" size={20} color={colors.text.tertiary} />
                </View>
              </Pressable>

              {isExpanded && (
                <View
                  style={[
                    styles.stepBody,
                    {
                      borderTopColor: colors.border.default,
                      paddingHorizontal: spacing.md,
                      paddingBottom: spacing.md,
                      paddingTop: spacing.sm,
                    },
                  ]}
                >
                  <AppText variant="bodyS" color={colors.text.primary} style={styles.detailText}>
                    {t(step.detailsKey, step.defaultDetails)}
                  </AppText>

                  {step.image && (
                    <View
                      style={[
                        styles.imageFrame,
                        {
                          borderColor: colors.border.default,
                          backgroundColor: colors.bg.sunken,
                          borderRadius: radius.sm,
                          marginTop: spacing.sm,
                        },
                      ]}
                    >
                      <Image source={step.image} style={styles.guideImage} resizeMode="contain" />
                      {step.captionKey && (
                        <AppText
                          variant="caption"
                          color={colors.text.secondary}
                          style={{ padding: spacing.xs, textAlign: 'center' }}
                        >
                          {t(step.captionKey, step.defaultCaption || '')}
                        </AppText>
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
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
  stepCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepHeaderText: {
    flex: 1,
    marginRight: 8,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBody: {
    borderTopWidth: 1,
  },
  detailText: {
    lineHeight: 21,
  },
  imageFrame: {
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
  },
  guideImage: {
    width: '100%',
    height: 260,
  },
});
