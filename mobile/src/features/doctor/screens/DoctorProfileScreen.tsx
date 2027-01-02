import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Button,
  Dialog,
  ListRow,
  StatusBadge,
  TopBar,
} from '../../../ui/components';
import {
  getDefaultCloudBackupPreference,
  loadCloudBackupPreference,
  subscribeCloudBackupPreference,
  type CloudBackupPreference,
} from '../../../config/settingsStorage';
import { Icon } from '../../../ui/icons';
import { useAuth } from '../../auth/context/AuthContext';
import { SyncEngine } from '../../../services/sync';
import { subscribeCaseRepository, subscribePatientRepository } from '../../../services/storage';
import { SyncCenterModal } from '../components/SyncCenterModal';
import { EditProfileModal } from '../components/EditProfileModal';

export interface DoctorProfileScreenProps {
  onLogoutSuccess?: () => void;
  onNavigateToTrash?: () => void;
  onNavigateToAccountDeletion?: () => void;
  onNavigateToUserGuide?: () => void;
  onNavigateToAppInfoAi?: () => void;
}

export const DoctorProfileScreen: React.FC<DoctorProfileScreenProps> = ({
  onLogoutSuccess,
  onNavigateToTrash,
  onNavigateToAccountDeletion,
  onNavigateToUserGuide,
  onNavigateToAppInfoAi,
}) => {
  const { t, i18n } = useTranslation();
  const { theme, preference, setPreference } = useTheme();
  const { colors, spacing } = theme;
  const { logout, user, isOnline, resetPassword } = useAuth();
  const ownerId = user?.id || '';

  const doctorName = user?.fullName || t('ui.bac_si', 'Bác sĩ');
  const doctorEmail = user?.email || '';
  const doctorWorkplace = user?.workplace || '—';
  const doctorSpecialty = user?.specialty || '—';
  const doctorRole =
    user?.role === 'doctor' ? t('ui.bac_si', 'Bác sĩ') : t('ui.quan_tri_vien', 'Quản trị viên');
  const doctorStatus =
    user?.status === 'active'
      ? t('admin.status_active', 'Hoạt động')
      : user?.status === 'pending'
        ? t('admin.status_pending', 'Chờ duyệt')
        : t('admin.status_locked', 'Đã khóa');

  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showLanguageDialog, setShowLanguageDialog] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [backupPref, setBackupPref] = useState<CloudBackupPreference>(() =>
    getDefaultCloudBackupPreference(),
  );

  const refreshBackupPref = React.useCallback(async () => {
    if (!ownerId) return;
    try {
      const pref = await loadCloudBackupPreference(ownerId);
      setBackupPref(pref);
    } catch {
      // ignore
    }
  }, [ownerId]);

  useEffect(() => {
    let isMounted = true;
    if (ownerId) {
      loadCloudBackupPreference(ownerId)
        .then((pref) => {
          if (isMounted) setBackupPref(pref);
        })
        .catch(() => {});
    }
    const unsubPref = subscribeCloudBackupPreference((changedOwnerId, nextPref) => {
      if (isMounted && changedOwnerId === ownerId) {
        setBackupPref(nextPref);
      }
    });
    return () => {
      isMounted = false;
      unsubPref();
    };
  }, [ownerId]);

  useEffect(() => {
    let isMounted = true;
    const refreshPendingCount = async () => {
      if (!ownerId) return;
      const stats = await SyncEngine.getPendingStats(ownerId);
      if (isMounted) {
        setPendingCount(stats.totalPending);
      }
    };
    refreshPendingCount();
    const unsubSync = SyncEngine.subscribeSyncStatus(() => refreshPendingCount());
    const unsubPat = subscribePatientRepository(refreshPendingCount);
    const unsubCase = subscribeCaseRepository(refreshPendingCount);
    return () => {
      isMounted = false;
      unsubSync();
      unsubPat();
      unsubCase();
    };
  }, [ownerId]);

  const [dialogNotice, setDialogNotice] = useState<{
    visible: boolean;
    title: string;
    body: string;
  }>({
    visible: false,
    title: '',
    body: '',
  });

  const showFeatureNotice = (title: string, body: string) => {
    setDialogNotice({ visible: true, title, body });
  };

  const closeNotice = () => {
    setDialogNotice({ visible: false, title: '', body: '' });
  };

  const handleConfirmLogout = () => {
    setShowLogoutDialog(false);
    logout();
    if (onLogoutSuccess) {
      onLogoutSuccess();
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar title={t('navigation.tab_profile', 'Tôi')} type="root" />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
            },
          ]}
        >
          <View style={styles.profileHeaderRow}>
            <Icon name="profile" size={48} color={colors.brand.primary} />
            <View style={styles.profileHeaderInfo}>
              <AppText variant="titleM">{doctorName}</AppText>
              <AppText variant="bodyS" style={{ color: colors.text.secondary, marginTop: 2 }}>
                {doctorEmail}
              </AppText>
            </View>
          </View>

          <View style={[styles.metaRow, { marginTop: spacing.md }]}>
            <AppText variant="bodyS" style={[styles.metaLabel, { color: colors.text.secondary }]}>
              {t('ui.noi_cong_tac_2', 'Nơi công tác')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {doctorWorkplace}
            </AppText>
          </View>

          <View style={[styles.metaRow, { marginTop: spacing.xs }]}>
            <AppText variant="bodyS" style={[styles.metaLabel, { color: colors.text.secondary }]}>
              {t('ui.chuyen_khoa_2', 'Chuyên khoa')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {doctorSpecialty}
            </AppText>
          </View>

          <View style={[styles.metaRow, { marginTop: spacing.xs }]}>
            <AppText variant="bodyS" style={[styles.metaLabel, { color: colors.text.secondary }]}>
              {t('profile_edit.phone_label', 'Số điện thoại')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {user?.phone || '—'}
            </AppText>
          </View>

          <View style={[styles.metaRow, { marginTop: spacing.xs }]}>
            <AppText variant="bodyS" style={[styles.metaLabel, { color: colors.text.secondary }]}>
              {t('ui.vai_tro', 'Vai trò')}
            </AppText>
            <AppText variant="bodyM" style={styles.metaValue}>
              {doctorRole}
            </AppText>
          </View>

          <View style={[styles.statusBadgeWrapper, { marginTop: spacing.sm }]}>
            <StatusBadge
              label={doctorStatus}
              tone={
                user?.status === 'active'
                  ? 'success'
                  : user?.status === 'pending'
                    ? 'warning'
                    : 'danger'
              }
              icon={
                user?.status === 'active'
                  ? 'success'
                  : user?.status === 'pending'
                    ? 'pending'
                    : 'lock'
              }
            />
          </View>
        </View>

        <View style={{ marginTop: spacing.md }}>
          <ListRow
            title={t('profile_edit.title', 'Chỉnh sửa thông tin cá nhân')}
            subtitle={t(
              'profile_edit.subtitle',
              'Họ tên, nơi công tác, chuyên khoa, số điện thoại',
            )}
            type="setting"
            leadingIcon="edit"
            onPress={() => setShowEditProfileModal(true)}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('admin.action_change_password', 'Đổi mật khẩu')}
            subtitle={t('admin.action_change_password_sub', 'Bảo mật tài khoản')}
            type="setting"
            leadingIcon="lock"
            onPress={async () => {
              if (!isOnline || !user?.email) {
                showFeatureNotice(
                  t('admin.action_change_password', 'Đổi mật khẩu'),
                  t(
                    'sync.offline_desc',
                    'Thiết bị đang ngoại tuyến. Vui lòng kết nối Internet để gửi email đổi mật khẩu.',
                  ),
                );
                return;
              }
              const ok = await resetPassword(user.email);
              showFeatureNotice(
                t('admin.action_change_password', 'Đổi mật khẩu'),
                ok
                  ? t('auth.reset_password_sent_body', {
                      email: user.email,
                      defaultValue: `Đã gửi liên kết đặt lại mật khẩu tới ${user.email}. Hãy kiểm tra hộp thư (kể cả Spam).`,
                    })
                  : t(
                      'auth.reset_password_failed_body',
                      'Không gửi được email đổi mật khẩu. Hãy kiểm tra mạng và thử lại.',
                    ),
              );
            }}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('admin.action_settings', 'Cài đặt')}
            subtitle={
              i18n.language === 'en'
                ? `English · ${preference === 'system' ? 'System Default' : preference === 'dark' ? 'Dark Mode' : 'Light Mode'}`
                : `Tiếng Việt · Giao diện ${preference === 'system' ? 'Theo hệ thống' : preference === 'dark' ? 'Tối' : 'Sáng'}`
            }
            type="setting"
            leadingIcon="settings"
            onPress={() => setShowLanguageDialog(true)}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('navigation.sync_center', 'Trung tâm đồng bộ')}
            subtitle={
              backupPref.enabled
                ? t('sync.profile_backup_on', 'Sao lưu ảnh và PDF: Đang bật')
                : t('sync.profile_backup_off', 'Sao lưu ảnh và PDF: Đang tắt')
            }
            type="setting"
            leadingIcon="sync"
            badges={
              <StatusBadge
                label={
                  pendingCount > 0
                    ? `${pendingCount} ${t('common.item_unit', 'mục')}`
                    : t('sync.status_synced_badge', 'Đã đồng bộ')
                }
                tone={pendingCount > 0 ? 'warning' : 'success'}
                icon={pendingCount > 0 ? 'sync' : 'success'}
              />
            }
            onPress={() => setShowSyncModal(true)}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('label.thung_rac', 'Thùng rác')}
            subtitle={t('common.trash_subtitle', 'Khôi phục hoặc xóa bệnh nhân và ca đã xóa')}
            type="setting"
            leadingIcon="trash"
            onPress={() => {
              if (onNavigateToTrash) {
                onNavigateToTrash();
              }
            }}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('user_guide.title', 'Hướng dẫn sử dụng')}
            subtitle={t('user_guide.subtitle', 'Các bước tạo ca, phân tích AI và xuất phiếu PDF')}
            type="setting"
            leadingIcon="info"
            onPress={() => {
              if (onNavigateToUserGuide) {
                onNavigateToUserGuide();
              }
            }}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('app_info_ai.title', 'Thông tin ứng dụng và AI')}
            subtitle={t('app_info_ai.subtitle', 'Mô hình AI, Grad-CAM, phiên bản và giới hạn')}
            type="setting"
            leadingIcon="ai-analysis"
            onPress={() => {
              if (onNavigateToAppInfoAi) {
                onNavigateToAppInfoAi();
              }
            }}
            style={{ marginBottom: spacing.xs }}
          />

          <ListRow
            title={t('account_deletion.title', 'Yêu cầu xóa tài khoản')}
            subtitle={t('account_deletion.subtitle', 'Gửi yêu cầu xử lý xóa tài khoản')}
            type="setting"
            leadingIcon="warning"
            onPress={() => {
              if (onNavigateToAccountDeletion) {
                onNavigateToAccountDeletion();
              }
            }}
            style={{ marginBottom: spacing.xs }}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <Button
            label={t('admin.action_logout', 'Đăng xuất')}
            variant="danger"
            onPress={() => setShowLogoutDialog(true)}
          />
        </View>
      </ScrollView>

      {/* Dialog Cài đặt (SET-01: Ngôn ngữ, SET-02: Chủ đề Sáng/Tối/Theo hệ thống) */}
      <Dialog
        visible={showLanguageDialog}
        type="default"
        title={t('admin.action_settings', 'Cài đặt')}
        body={t(
          'admin.settings_dialog_body_full',
          'Tùy chỉnh ngôn ngữ hiển thị và chủ đề giao diện (Sáng / Tối / Theo hệ thống).',
        )}
        confirmLabel={i18n.language === 'en' ? 'Switch to Tiếng Việt' : 'Đổi sang English'}
        cancelLabel={
          preference === 'dark'
            ? t('admin.theme_switch_to_light', 'Chế độ Sáng')
            : t('admin.theme_switch_to_dark', 'Chế độ Tối')
        }
        neutralLabel={t('admin.theme_system', 'Theo hệ thống')}
        onConfirm={() => {
          setShowLanguageDialog(false);
          i18n.changeLanguage(i18n.language === 'en' ? 'vi' : 'en');
        }}
        onCancel={() => {
          setShowLanguageDialog(false);
          setPreference(preference === 'dark' ? 'light' : 'dark');
        }}
        onNeutral={() => {
          setShowLanguageDialog(false);
          setPreference('system');
        }}
      />

      <Dialog
        visible={showLogoutDialog}
        type="destructive"
        title={t('auth.logout_dialog_title', 'Đăng xuất khỏi ứng dụng?')}
        body={
          pendingCount > 0
            ? t('auth.logout_dialog_pending_body', {
                count: pendingCount,
                defaultValue: `Còn ${pendingCount} mục chưa đồng bộ. Dữ liệu vẫn được giữ trên máy và sẽ đồng bộ khi bạn đăng nhập lại.`,
              })
            : t(
                'auth.logout_dialog_clean_body',
                'Dữ liệu đã được đồng bộ. Bạn muốn đăng xuất khỏi máy này?',
              )
        }
        confirmLabel={t('admin.action_logout', 'Đăng xuất')}
        cancelLabel={t('admin.logout_cancel_btn', 'Ở lại')}
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />

      <Dialog
        visible={dialogNotice.visible}
        type="default"
        title={dialogNotice.title}
        body={dialogNotice.body}
        confirmLabel={t('common.understood', 'Đã hiểu')}
        onConfirm={closeNotice}
        onCancel={closeNotice}
      />

      <SyncCenterModal
        visible={showSyncModal}
        ownerId={ownerId}
        isOnline={isOnline}
        onClose={() => {
          setShowSyncModal(false);
          void refreshBackupPref();
        }}
      />

      <EditProfileModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
        onSaved={(msg) =>
          showFeatureNotice(t('profile_edit.title', 'Chỉnh sửa thông tin cá nhân'), msg)
        }
      />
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
  profileCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileHeaderInfo: {
    marginLeft: 12,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  metaLabel: {
    flexShrink: 0,
  },
  metaValue: {
    flex: 1,
    flexShrink: 1,
    textAlign: 'right',
  },
  statusBadgeWrapper: {
    alignSelf: 'flex-start',
  },
});
