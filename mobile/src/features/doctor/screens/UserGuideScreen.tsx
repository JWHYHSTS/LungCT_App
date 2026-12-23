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
    defaultSummary: 'Tạo tài khoản bác sĩ, chờ quản trị viên phê duyệt và đăng nhập bảo mật.',
    detailsKey: 'user_guide.step1_details',
    defaultDetails:
      '• Chọn "Đăng ký" với email công việc, họ tên, đơn vị công tác và chuyên khoa.\n• Tài khoản mới có trạng thái "Chờ duyệt" cho đến khi Quản trị viên kích hoạt.\n• Sau khi đăng nhập thành công, ứng dụng vẫn hoạt động ngoại tuyến hoàn toàn cho công việc lâm sàng và AI On-Device.',
  },
  {
    id: 'patient',
    stepNumber: 2,
    icon: 'patients',
    titleKey: 'user_guide.step2_title',
    defaultTitle: 'Tạo hồ sơ bệnh nhân',
    summaryKey: 'user_guide.step2_summary',
    defaultSummary: 'Quản lý danh sách bệnh nhân riêng biệt, mã hóa theo từng tài khoản bác sĩ.',
    detailsKey: 'user_guide.step2_details',
    defaultDetails:
      '• Tại tab "Bệnh nhân" hoặc nút nhanh trên "Trang chủ", chọn "Thêm bệnh nhân".\n• Nhập mã bệnh nhân duy nhất, họ tên, ngày sinh, giới tính và tiền sử/triệu chứng.\n• Dữ liệu được mã hóa AES-256 trong SQLCipher cục bộ và cô lập 100% theo tài khoản của bạn.',
    image: GUIDE_IMAGES.home,
    captionKey: 'user_guide.step2_caption',
    defaultCaption:
      'Màn hình Trang chủ LungCT với các thao tác nhanh tạo bệnh nhân và theo dõi ca khám.',
  },
  {
    id: 'case',
    stepNumber: 3,
    icon: 'cases',
    titleKey: 'user_guide.step3_title',
    defaultTitle: 'Tạo ca bệnh mới',
    summaryKey: 'user_guide.step3_summary',
    defaultSummary: 'Mở hồ sơ bệnh nhân và tạo ca chụp CT theo ngày khám.',
    detailsKey: 'user_guide.step3_details',
    defaultDetails:
      '• Trong trang chi tiết bệnh nhân, nhấn "Tạo ca bệnh mới".\n• Hệ thống tự cấp mã ca duy nhất (CA-YYYY-XXXXXX) ở trạng thái "Nháp" để bạn thêm ảnh CT và ghi chú lâm sàng.\n• Sau khi phân tích xong, bạn có thể nhấn "Hoàn tất ca bệnh" để khóa kết quả.',
  },
  {
    id: 'multi-image',
    stepNumber: 4,
    icon: 'ct-stack',
    titleKey: 'user_guide.step4_title',
    defaultTitle: 'Thêm một hoặc nhiều ảnh CT',
    summaryKey: 'user_guide.step4_summary',
    defaultSummary: 'Hỗ trợ chọn nhiều lát cắt 2D JPG/PNG cùng lúc, chọn 1 ảnh hoặc chụp camera.',
    detailsKey: 'user_guide.step4_details',
    defaultDetails:
      '• Trong Chi tiết ca bệnh, nhấn "Thêm ảnh CT" để chọn: Chọn nhiều ảnh CT, Chọn 1 ảnh từ thư viện hoặc Chụp bằng camera.\n• Khi chọn nhiều ảnh, màn hình xem trước cho phép bỏ chọn từng ảnh, tự kiểm tra định dạng JPG/PNG, dung lượng ≤ 20 MB và cảnh báo ảnh trùng lặp bằng SHA-256.\n• Ảnh chỉ lưu trong vùng sandbox nội bộ ứng dụng, không tải lên máy chủ suy luận.',
    image: GUIDE_IMAGES.multislice,
    captionKey: 'user_guide.step4_caption',
    defaultCaption:
      'Màn hình Chi tiết ca bệnh hiển thị nhiều lát cắt CT cùng hàng đợi phân tích AI.',
  },
  {
    id: 'analyze',
    stepNumber: 5,
    icon: 'on-device',
    titleKey: 'user_guide.step5_title',
    defaultTitle: 'Phân tích bằng AI On-Device',
    summaryKey: 'user_guide.step5_summary',
    defaultSummary:
      'Chạy phân tích từng ảnh hoặc hàng loạt tuần tự 100% trên điện thoại, không cần Internet.',
    detailsKey: 'user_guide.step5_details',
    defaultDetails:
      '• Bấm "Phân tích ảnh chưa xử lý" hoặc "Phân tích tất cả ảnh" trong Chi tiết ca bệnh để chạy hàng đợi tuần tự (1 ảnh/lượt để tránh tràn RAM).\n• Theo dõi tiến độ trực tiếp (ví dụ: 3/10 ảnh), có thể bấm "Dừng hàng đợi an toàn" bất cứ lúc nào hoặc "Thử lại ảnh lỗi".\n• Kết quả của từng lát cắt được lưu độc lập; hệ thống không tự suy ra kết luận chẩn đoán toàn bệnh nhân.',
  },
  {
    id: 'gradcam',
    stepNumber: 6,
    icon: 'grad-cam',
    titleKey: 'user_guide.step6_title',
    defaultTitle: 'Xem kết quả phân loại và Grad-CAM',
    summaryKey: 'user_guide.step6_summary',
    defaultSummary:
      'Kiểm tra điểm số 3 lớp, bản đồ nhiệt Grad-CAM, phóng to và ghim ghi chú thủ công.',
    detailsKey: 'user_guide.step6_details',
    defaultDetails:
      '• Chạm vào từng lát cắt để xem điểm dự đoán 3 lớp (Lành tính / Ác tính / Bình thường) và độ trễ thực thi thực tế.\n• Chuyển đổi giữa Ảnh gốc, Grad-CAM và Vùng ảnh hưởng cao, kết hợp thanh trượt độ mờ và phóng to 1.5x.\n• Lưu ý: Grad-CAM chỉ cho biết vùng ảnh mô hình dựa vào nhiều nhất khi dự đoán để bác sĩ kiểm chứng tính hợp lý, không dùng để định vị khối u lâm sàng.',
    image: GUIDE_IMAGES.gradcam,
    captionKey: 'user_guide.step6_caption',
    defaultCaption:
      'Màn hình Kết quả AI hiển thị Vùng ảnh hưởng cao (Grad-CAM) tách biệt với ghim ghi chú thủ công của bác sĩ.',
  },
  {
    id: 'feedback',
    stepNumber: 7,
    icon: 'medical-notes',
    titleKey: 'user_guide.step7_title',
    defaultTitle: 'Gửi phản hồi kết quả AI',
    summaryKey: 'user_guide.step7_summary',
    defaultSummary:
      'Đánh giá mức độ đồng ý với kết quả phân loại và tính hữu ích của Grad-CAM cho từng lát cắt.',
    detailsKey: 'user_guide.step7_details',
    defaultDetails:
      '• Ngay dưới khu vực kết quả AI & Grad-CAM của mỗi lát cắt, chọn trạng thái phản hồi (Đồng ý / Không đồng ý / Chưa đủ thông tin), đánh giá Grad-CAM (không bắt buộc) và nhập nhận xét bổ sung.\n• Phản hồi gắn chặt với đúng phiên bản ảnh và ID kết quả AI, lưu mã hóa độc lập mà không ghi đè kết quả AI gốc hay tự huấn luyện lại mô hình.',
  },
  {
    id: 'pdf',
    stepNumber: 8,
    icon: 'pdf-export',
    titleKey: 'user_guide.step8_title',
    defaultTitle: 'Xuất báo cáo PDF cục bộ',
    summaryKey: 'user_guide.step8_summary',
    defaultSummary: 'Tạo phiếu báo cáo PDF đa lát cắt ngay trên thiết bị để lưu trữ hoặc chia sẻ.',
    detailsKey: 'user_guide.step8_details',
    defaultDetails:
      '• Trong Chi tiết ca bệnh, chọn "Xuất báo cáo PDF" để chọn ngôn ngữ (Tiếng Việt / English) và tùy chọn kèm ảnh Grad-CAM / Vùng ảnh hưởng cao.\n• Phiếu PDF được biên dịch cục bộ trên máy, hiển thị đầy đủ điểm số từng lát cắt, nhận xét bác sĩ và khuyến cáo giới hạn của hệ thống nghiên cứu.',
    image: GUIDE_IMAGES.pdf,
    captionKey: 'user_guide.step8_caption',
    defaultCaption: 'Xem trước báo cáo PDF đa lát cắt được tạo hoàn toàn trên thiết bị Android.',
  },
  {
    id: 'sync-trash',
    stepNumber: 9,
    icon: 'sync',
    titleKey: 'user_guide.step9_title',
    defaultTitle: 'Đồng bộ và quản lý dữ liệu',
    summaryKey: 'user_guide.step9_summary',
    defaultSummary:
      'Đồng bộ hồ sơ khi có Internet và quản lý khôi phục/xóa vĩnh viễn trong Thùng rác.',
    detailsKey: 'user_guide.step9_details',
    defaultDetails:
      '• Mở "Trung tâm đồng bộ" tại tab Tôi để đẩy siêu dữ liệu bệnh nhân, ca bệnh và phản hồi AI lên Cloud Firestore khi có mạng (ảnh CT gốc luôn giữ trên thiết bị).\n• Mở "Thùng rác" (2 nhóm Bệnh nhân & Ca bệnh) để tìm kiếm, khôi phục từng hoặc nhiều hồ sơ, hoặc xóa vĩnh viễn kèm đồng bộ xóa lên đám mây.',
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
          title={t('user_guide.intro_title', 'Quy trình sử dụng LungCT (9 bước)')}
          body={t(
            'user_guide.intro_body',
            'Chạm vào từng bước bên dưới để xem hướng dẫn chi tiết và hình ảnh minh họa thực tế từ ứng dụng LungCT Android.',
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
