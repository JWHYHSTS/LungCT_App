import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import { AppText, Banner, Button, TextField, TopBar } from '../../../ui/components';
import { useAuth } from '../../auth/context/AuthContext';
import { validateProfileUpdate } from '../../../services/firebase/authService';

export interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}

/**
 * Modal chỉnh sửa thông tin cá nhân dùng chung cho Bác sĩ và Quản trị viên.
 * - Chỉ cho phép sửa: Họ và tên, Đơn vị công tác, Chuyên khoa, Số điện thoại.
 * - Tuyệt đối không cho chỉnh sửa UID, email, vai trò hoặc trạng thái phê duyệt.
 * - Lưu trực tiếp lên Cloud Firestore và cập nhật đồng nhất AuthContext.
 */
export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user, isOnline, updateUserProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [workplace, setWorkplace] = useState(user?.workplace || '');
  const [specialty, setSpecialty] = useState(user?.specialty || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleModalShow = () => {
    if (user) {
      setFullName(user.fullName || '');
      setWorkplace(user.workplace || '');
      setSpecialty(user.specialty || '');
      setPhone(user.phone || '');
      setErrorMsg(null);
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!isOnline) {
      setErrorMsg(
        t(
          'profile_edit.offline_error',
          'Thiết bị đang ngoại tuyến. Vui lòng kết nối Internet để lưu thông tin cá nhân.',
        ),
      );
      return;
    }

    const validationError = validateProfileUpdate({
      fullName,
      workplace,
      specialty,
      phone,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateUserProfile({
        fullName,
        workplace,
        specialty,
        phone,
      });

      if (!res.success) {
        setErrorMsg(
          res.error ||
            t('profile_edit.save_failed', 'Không thể lưu thông tin cá nhân. Vui lòng thử lại.'),
        );
        return;
      }

      onClose();
      if (onSaved) {
        onSaved(
          t(
            'profile_edit.save_success',
            'Thông tin cá nhân đã được lưu và đồng bộ với Firebase thành công.',
          ),
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t('profile_edit.save_failed', 'Không thể lưu thông tin cá nhân. Vui lòng thử lại.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onShow={handleModalShow} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.container, { backgroundColor: colors.bg.app }]}
      >
        <TopBar
          title={t('profile_edit.title', 'Chỉnh sửa thông tin cá nhân')}
          type="stack"
          onBackPress={onClose}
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
                'profile_edit.offline_banner',
                'Cần kết nối Internet để cập nhật và đồng bộ hồ sơ cá nhân với Cloud Firestore.',
              )}
              style={{ marginBottom: spacing.md }}
            />
          )}

          {errorMsg && (
            <Banner
              type="error"
              title={t('profile_edit.error_title', 'Không thể cập nhật')}
              body={errorMsg}
              style={{ marginBottom: spacing.md }}
            />
          )}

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
            <AppText variant="labelM" style={{ color: colors.text.secondary, marginBottom: 4 }}>
              {t('profile_edit.readonly_section', 'Thông tin định danh (chỉ đọc)')}
            </AppText>
            <AppText variant="bodyM" style={{ color: colors.text.primary }}>
              Email: {user?.email || '—'}
            </AppText>
            <AppText variant="bodyS" style={{ color: colors.text.secondary, marginTop: 2 }}>
              {t(
                'profile_edit.readonly_hint',
                'UID, email, vai trò và trạng thái phê duyệt do hệ thống quản lý, không thể tự thay đổi.',
              )}
            </AppText>
          </View>

          <TextField
            label={`${t('profile_edit.full_name_label', 'Họ và tên')} *`}
            value={fullName}
            onChangeText={(txt) => {
              setFullName(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t('profile_edit.full_name_placeholder', 'Nhập họ và tên đầy đủ')}
            style={{ marginBottom: spacing.md }}
          />

          <TextField
            label={t('profile_edit.workplace_label', 'Đơn vị công tác')}
            value={workplace}
            onChangeText={(txt) => {
              setWorkplace(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t('profile_edit.workplace_placeholder', 'Ví dụ: Bệnh viện Quân y 175')}
            style={{ marginBottom: spacing.md }}
          />

          <TextField
            label={t('profile_edit.specialty_label', 'Chuyên khoa')}
            value={specialty}
            onChangeText={(txt) => {
              setSpecialty(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t('profile_edit.specialty_placeholder', 'Ví dụ: Chẩn đoán hình ảnh')}
            style={{ marginBottom: spacing.md }}
          />

          <TextField
            label={t('profile_edit.phone_label', 'Số điện thoại')}
            value={phone}
            onChangeText={(txt) => {
              setPhone(txt);
              if (errorMsg) setErrorMsg(null);
            }}
            keyboardType="phone-pad"
            placeholder={t('profile_edit.phone_placeholder', 'Ví dụ: 0901234567 (tùy chọn)')}
            style={{ marginBottom: spacing.lg }}
          />

          <View style={styles.actionsRow}>
            <Button
              label={t('common.cancel', 'Hủy')}
              variant="secondary"
              disabled={isSaving}
              onPress={onClose}
              style={{ flex: 1, marginRight: spacing.xs }}
            />
            <Button
              label={
                isSaving
                  ? t('profile_edit.saving_btn', 'Đang lưu...')
                  : t('profile_edit.save_btn', 'Lưu thay đổi')
              }
              variant="primary"
              loading={isSaving}
              disabled={isSaving || !isOnline}
              onPress={handleSave}
              style={{ flex: 1, marginLeft: spacing.xs }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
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
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
