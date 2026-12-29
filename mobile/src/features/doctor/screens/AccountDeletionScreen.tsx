import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  Button,
  Checkbox,
  Dialog,
  StatusBadge,
  TextField,
  TopBar,
} from '../../../ui/components';
import { useAuth } from '../../auth/context/AuthContext';
import {
  AccountDeletionRequestRecord,
  cancelMyDeletionRequest,
  getMyLatestDeletionRequest,
  MEDICAL_RETENTION_POLICY_SUMMARY,
  submitAccountDeletionRequest,
  wipeLocalDeviceDataForUser,
} from '../../../services/firebase/accountDeletionService';

export interface AccountDeletionScreenProps {
  onBack: () => void;
}

/**
 * Màn hình Yêu cầu xóa tài khoản (Phương án A - gói Spark miễn phí, không nhúng Admin SDK).
 * Quy trình:
 * 1. Hiển thị minh bạch các nhóm dữ liệu bị ảnh hưởng & chính sách lưu giữ hồ sơ y tế.
 * 2. Yêu cầu xác thực lại danh tính bằng mật khẩu thật (Firebase reauthenticateWithCredential).
 * 3. Xác nhận hiểu hậu quả và gửi yêu cầu lưu vào Cloud Firestore (/accountDeletionRequests).
 * 4. Hiển thị trạng thái thực tế ("Đang chờ quản trị viên xử lý"), cho phép hủy hoặc dọn dữ liệu cục bộ.
 * Tuyệt đối không báo "đã xóa tài khoản" khi mới chỉ gửi yêu cầu.
 */
export const AccountDeletionScreen: React.FC<AccountDeletionScreenProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user, isOnline, logout } = useAuth();
  const uid = user?.id || '';

  const [latestRequest, setLatestRequest] = useState<AccountDeletionRequestRecord | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(Boolean(uid && isOnline));
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showWipeLocalConfirm, setShowWipeLocalConfirm] = useState(false);
  const [noticeDialog, setNoticeDialog] = useState<{
    visible: boolean;
    title: string;
    body: string;
  }>({ visible: false, title: '', body: '' });

  useEffect(() => {
    let mounted = true;
    if (!uid || !isOnline) {
      return;
    }

    getMyLatestDeletionRequest(uid)
      .then((req) => {
        if (mounted) setLatestRequest(req);
      })
      .catch(() => {
        // Bỏ qua lỗi mạng khi đọc trạng thái ban đầu
      })
      .finally(() => {
        if (mounted) setIsLoadingStatus(false);
      });

    return () => {
      mounted = false;
    };
  }, [uid, isOnline]);

  const hasPendingRequest = latestRequest?.status === 'PENDING_REVIEW';

  const getStatusMeta = (status: AccountDeletionRequestRecord['status']) => {
    switch (status) {
      case 'PENDING_REVIEW':
        return {
          label: t('account_deletion.status_pending', 'Đang chờ quản trị viên xử lý'),
          tone: 'warning' as const,
        };
      case 'APPROVED_LOCKED':
        return {
          label: t(
            'account_deletion.status_approved',
            'Đã duyệt & khóa truy cập (đang xử lý xóa tự động)',
          ),
          tone: 'danger' as const,
        };
      case 'COMPLETED_DELETED':
        return {
          label: t(
            'account_deletion.status_completed_deleted',
            'Đã xóa hoàn tất trên Firebase Auth, Firestore & Storage',
          ),
          tone: 'success' as const,
        };
      case 'REJECTED':
        return {
          label: t('account_deletion.status_rejected', 'Yêu cầu đã bị từ chối'),
          tone: 'neutral' as const,
        };
      case 'CANCELLED':
        return {
          label: t('account_deletion.status_cancelled', 'Đã hủy yêu cầu'),
          tone: 'neutral' as const,
        };
      default:
        return {
          label: t('account_deletion.status_completed', 'Đã hoàn tất xử lý'),
          tone: 'success' as const,
        };
    }
  };

  const handleRequestSubmitPress = () => {
    setErrorMsg(null);
    if (!isOnline) {
      setErrorMsg(
        t(
          'account_deletion.offline_error',
          'Cần kết nối Internet để xác thực lại danh tính và gửi yêu cầu xóa tài khoản.',
        ),
      );
      return;
    }
    if (!password.trim()) {
      setErrorMsg(
        t(
          'account_deletion.password_required',
          'Vui lòng nhập mật khẩu hiện tại để xác thực lại danh tính.',
        ),
      );
      return;
    }
    if (!acknowledged) {
      setErrorMsg(
        t(
          'account_deletion.ack_required',
          'Vui lòng tích xác nhận bạn đã đọc rõ phạm vi dữ liệu ảnh hưởng và chính sách lưu giữ.',
        ),
      );
      return;
    }
    setShowSubmitConfirm(true);
  };

  const handleConfirmSubmit = async () => {
    setShowSubmitConfirm(false);
    if (!user) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitAccountDeletionRequest({
        user,
        password,
        reason,
      });
      if (!res.success || !res.request) {
        setErrorMsg(
          res.error || t('account_deletion.submit_failed', 'Không thể gửi yêu cầu xóa tài khoản.'),
        );
        return;
      }
      setLatestRequest(res.request);
      setPassword('');
      setReason('');
      setAcknowledged(false);
      setNoticeDialog({
        visible: true,
        title: t('account_deletion.submit_success_title', 'Đã tiếp nhận yêu cầu'),
        body: t(
          'account_deletion.submit_success_body',
          'Yêu cầu xóa tài khoản của bạn đã được ghi nhận ở trạng thái "Đang chờ quản trị viên xử lý". Tài khoản chưa bị xóa ngay lập tức; Quản trị viên sẽ rà soát hồ sơ liên quan trước khi xử lý.',
        ),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancelRequest = async () => {
    setShowCancelConfirm(false);
    if (!latestRequest || !uid) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await cancelMyDeletionRequest(uid, latestRequest.requestId);
      if (!res.success) {
        setErrorMsg(res.error || 'Không thể hủy yêu cầu.');
        return;
      }
      setLatestRequest({
        ...latestRequest,
        status: 'CANCELLED',
        updatedAt: new Date().toISOString(),
      });
      setNoticeDialog({
        visible: true,
        title: t('account_deletion.cancel_success_title', 'Đã hủy yêu cầu'),
        body: t(
          'account_deletion.cancel_success_body',
          'Yêu cầu xóa tài khoản đã được hủy. Tài khoản của bạn tiếp tục hoạt động bình thường.',
        ),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmWipeLocal = async () => {
    setShowWipeLocalConfirm(false);
    if (!uid) return;
    setIsSubmitting(true);
    try {
      await wipeLocalDeviceDataForUser(uid, isOnline);
      await logout();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể dọn dữ liệu cục bộ trên thiết bị.',
      );
      setIsSubmitting(false);
    }
  };

  const impactItems = [
    t(
      'account_deletion.impact_auth',
      'Firebase Authentication: tài khoản đăng nhập sẽ bị thu hồi sau khi Quản trị viên hoàn tất xử lý.',
    ),
    t(
      'account_deletion.impact_profile',
      'Cloud Firestore (/users): hồ sơ cá nhân, vai trò và FCM Token thông báo đẩy.',
    ),
    t(
      'account_deletion.impact_records',
      'Dữ liệu bệnh nhân, ca bệnh & phản hồi AI: được rà soát theo chính sách lưu giữ hồ sơ y tế trước khi xóa vĩnh viễn.',
    ),
    t(
      'account_deletion.impact_local',
      'Dữ liệu cục bộ trên thiết bị: CSDL mã hóa SQLCipher, ảnh CT, bản đồ nhiệt Grad-CAM, tệp PDF đã xuất và phiên đăng nhập lưu đệm.',
    ),
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.bg.app }]}
    >
      <TopBar
        title={t('account_deletion.title', 'Yêu cầu xóa tài khoản')}
        type="stack"
        onBackPress={onBack}
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!isOnline && (
          <Banner
            type="warning"
            title={t('sync.offline_title', 'Đang ngoại tuyến')}
            body={t(
              'account_deletion.offline_banner',
              'Cần kết nối Internet để xác thực lại mật khẩu với Firebase và gửi yêu cầu xóa tài khoản.',
            )}
            style={{ marginBottom: spacing.md }}
          />
        )}

        {errorMsg && (
          <Banner
            type="error"
            title={t('account_deletion.error_title', 'Không thể thực hiện')}
            body={errorMsg}
            style={{ marginBottom: spacing.md }}
          />
        )}

        {/* Trạng thái yêu cầu hiện tại (nếu đã từng gửi) */}
        {!isLoadingStatus && latestRequest && (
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
            <View style={styles.rowBetween}>
              <AppText variant="titleS">
                {t('account_deletion.current_status_title', 'Trạng thái yêu cầu gần nhất')}
              </AppText>
              <StatusBadge
                label={getStatusMeta(latestRequest.status).label}
                tone={getStatusMeta(latestRequest.status).tone}
              />
            </View>
            <AppText variant="bodyS" color={colors.text.secondary} style={{ marginTop: 6 }}>
              {t('account_deletion.requested_at_label', 'Thời điểm gửi')}:{' '}
              {latestRequest.requestedAt.substring(0, 19).replace('T', ' ')}
            </AppText>
            {latestRequest.reason ? (
              <AppText variant="bodyS" color={colors.text.secondary} style={{ marginTop: 4 }}>
                {t('account_deletion.reason_label', 'Lý do')}: {latestRequest.reason}
              </AppText>
            ) : null}
            {latestRequest.adminNote ? (
              <AppText variant="bodyS" color={colors.text.primary} style={{ marginTop: 6 }}>
                {t('account_deletion.admin_note_label', 'Phản hồi Quản trị viên')}:{' '}
                {latestRequest.adminNote}
              </AppText>
            ) : null}

            {hasPendingRequest && (
              <View style={{ marginTop: spacing.md }}>
                <Button
                  label={t('account_deletion.cancel_request_btn', 'Hủy yêu cầu xóa tài khoản')}
                  variant="secondary"
                  disabled={isSubmitting || !isOnline}
                  onPress={() => setShowCancelConfirm(true)}
                />
              </View>
            )}
          </View>
        )}

        {/* Phạm vi dữ liệu ảnh hưởng & Chính sách lưu giữ */}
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
          <AppText variant="titleS" style={{ marginBottom: spacing.xs }}>
            {t('account_deletion.impact_title', 'Dữ liệu liên quan & hậu quả cần biết')}
          </AppText>
          {impactItems.map((item, idx) => (
            <AppText
              key={`impact-${idx}`}
              variant="bodyS"
              color={colors.text.secondary}
              style={{ marginTop: 6 }}
            >
              • {item}
            </AppText>
          ))}

          <Banner
            type="info"
            title={t('account_deletion.policy_title', 'Chính sách xử lý & lưu giữ')}
            body={t('account_deletion.policy_body', MEDICAL_RETENTION_POLICY_SUMMARY)}
            style={{ marginTop: spacing.md }}
          />
        </View>

        {/* Form gửi yêu cầu xóa mới (ẩn nếu đang có yêu cầu PENDING_REVIEW) */}
        {!hasPendingRequest && (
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
            <AppText variant="titleS" style={{ marginBottom: spacing.xs }}>
              {t('account_deletion.reauth_title', 'Xác thực lại danh tính để gửi yêu cầu')}
            </AppText>
            <AppText
              variant="bodyS"
              color={colors.text.secondary}
              style={{ marginBottom: spacing.sm }}
            >
              {t(
                'account_deletion.reauth_desc',
                'Nhập mật khẩu đăng nhập hiện tại của tài khoản để xác nhận chính chủ trước khi gửi yêu cầu.',
              )}
            </AppText>

            <TextField
              label={`${t('auth.password_label', 'Mật khẩu hiện tại')} *`}
              value={password}
              onChangeText={(txt) => {
                setPassword(txt);
                if (errorMsg) setErrorMsg(null);
              }}
              secureTextEntry
              placeholder={t('account_deletion.password_placeholder', 'Nhập mật khẩu của bạn')}
              style={{ marginBottom: spacing.md }}
            />

            <TextField
              label={t('account_deletion.reason_input_label', 'Lý do yêu cầu xóa (tùy chọn)')}
              value={reason}
              onChangeText={setReason}
              multiline
              placeholder={t(
                'account_deletion.reason_placeholder',
                'Ví dụ: Chuyển công tác, ngừng sử dụng ứng dụng...',
              )}
              style={{ marginBottom: spacing.md }}
            />

            <Checkbox
              checked={acknowledged}
              onValueChange={(next) => {
                setAcknowledged(next);
                if (errorMsg) setErrorMsg(null);
              }}
              label={t(
                'account_deletion.ack_checkbox',
                'Tôi hiểu rằng việc gửi yêu cầu sẽ chuyển cho Quản trị viên rà soát và có thể dẫn đến khóa quyền truy cập cũng như xóa dữ liệu theo chính sách lưu giữ.',
              )}
            />

            <View style={{ marginTop: spacing.md }}>
              <Button
                label={
                  isSubmitting
                    ? t('account_deletion.submitting_btn', 'Đang xác thực & gửi...')
                    : t('account_deletion.submit_btn', 'Gửi yêu cầu xóa tài khoản')
                }
                variant="danger"
                loading={isSubmitting}
                disabled={isSubmitting || !isOnline}
                onPress={handleRequestSubmitPress}
              />
            </View>
          </View>
        )}

        {/* Dọn dữ liệu cục bộ trên thiết bị hiện tại (tách biệt với xóa tài khoản trên server) */}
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
          <AppText variant="titleS" style={{ marginBottom: 4 }}>
            {t('account_deletion.local_wipe_title', 'Dọn dữ liệu cục bộ trên thiết bị này')}
          </AppText>
          <AppText
            variant="bodyS"
            color={colors.text.secondary}
            style={{ marginBottom: spacing.sm }}
          >
            {t(
              'account_deletion.local_wipe_desc',
              'Xóa toàn bộ ảnh CT, Grad-CAM, tệp PDF, CSDL cục bộ, phiên đăng nhập và gỡ FCM Token của tài khoản này trên thiết bị hiện tại rồi đăng xuất. Không ảnh hưởng dữ liệu của tài khoản khác.',
            )}
          </AppText>
          <Button
            label={t('account_deletion.local_wipe_btn', 'Xóa dữ liệu trên máy & Đăng xuất')}
            variant="secondary"
            disabled={isSubmitting}
            onPress={() => setShowWipeLocalConfirm(true)}
          />
        </View>
      </ScrollView>

      <Dialog
        visible={showSubmitConfirm}
        type="destructive"
        title={t('account_deletion.confirm_submit_title', 'Xác nhận gửi yêu cầu xóa?')}
        body={t(
          'account_deletion.confirm_submit_body',
          'Yêu cầu xóa tài khoản sẽ được gửi tới Quản trị viên hệ thống để rà soát và xử lý. Bạn có muốn tiếp tục?',
        )}
        confirmLabel={t('account_deletion.submit_btn', 'Gửi yêu cầu')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setShowSubmitConfirm(false)}
      />

      <Dialog
        visible={showCancelConfirm}
        type="default"
        title={t('account_deletion.cancel_request_btn', 'Hủy yêu cầu xóa tài khoản')}
        body={t(
          'account_deletion.confirm_cancel_body',
          'Bạn có chắc muốn hủy yêu cầu xóa tài khoản đang chờ xử lý không?',
        )}
        confirmLabel={t('common.confirm', 'Xác nhận')}
        cancelLabel={t('common.cancel', 'Quay lại')}
        onConfirm={handleConfirmCancelRequest}
        onCancel={() => setShowCancelConfirm(false)}
      />

      <Dialog
        visible={showWipeLocalConfirm}
        type="destructive"
        title={t('account_deletion.local_wipe_title', 'Dọn dữ liệu cục bộ trên thiết bị này')}
        body={t(
          'account_deletion.local_wipe_confirm_body',
          'Toàn bộ ảnh CT, Grad-CAM, PDF và dữ liệu cục bộ chưa đồng bộ của bạn trên máy này sẽ bị xóa vĩnh viễn và ứng dụng sẽ đăng xuất. Thao tác không thể hoàn tác.',
        )}
        confirmLabel={t('account_deletion.local_wipe_btn', 'Xóa dữ liệu & Đăng xuất')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmWipeLocal}
        onCancel={() => setShowWipeLocalConfirm(false)}
      />

      <Dialog
        visible={noticeDialog.visible}
        type="default"
        title={noticeDialog.title}
        body={noticeDialog.body}
        confirmLabel={t('common.understood', 'Đã hiểu')}
        onConfirm={() => setNoticeDialog({ visible: false, title: '', body: '' })}
        onCancel={() => setNoticeDialog({ visible: false, title: '', body: '' })}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  card: {
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
});
