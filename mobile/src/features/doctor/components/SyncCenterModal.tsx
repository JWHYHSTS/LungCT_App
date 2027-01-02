import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import { AppText, Button, Divider, StatusBadge, Toggle } from '../../../ui/components';
import { Icon } from '../../../ui/icons';
import { SyncEngine, type PendingSyncStats, type SyncStatusSnapshot } from '../../../services/sync';
import {
  getDefaultCloudBackupPreference,
  loadCloudBackupPreference,
  saveCloudBackupPreference,
  subscribeCloudBackupPreference,
  type CloudBackupPreference,
} from '../../../config/settingsStorage';
import { useAuth } from '../../auth/context/AuthContext';

export interface SyncCenterModalProps {
  visible: boolean;
  ownerId: string;
  isOnline: boolean;
  onClose: () => void;
}

/**
 * Trung tâm đồng bộ:
 * - Hiển thị trạng thái mạng (Trực tuyến / Ngoại tuyến) và số mục đang chờ đồng bộ.
 * - Quản lý tùy chọn sao lưu ảnh CT và phiếu PDF lên Cloud Storage (chỉ dành cho tài khoản bác sĩ).
 * - Kích hoạt đồng bộ thủ công hai chiều và hiển thị kết quả gần nhất.
 */
export const SyncCenterModal: React.FC<SyncCenterModalProps> = ({
  visible,
  ownerId,
  isOnline,
  onClose,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';

  const [stats, setStats] = useState<PendingSyncStats>({
    pendingPatients: 0,
    pendingCases: 0,
    totalPending: 0,
  });
  const [snapshot, setSnapshot] = useState<SyncStatusSnapshot>(() => SyncEngine.getSnapshot());
  const [backupPref, setBackupPref] = useState<CloudBackupPreference>(() =>
    getDefaultCloudBackupPreference(),
  );

  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    const refreshAll = async () => {
      const [s, pref] = await Promise.all([
        SyncEngine.getPendingStats(ownerId),
        loadCloudBackupPreference(ownerId),
      ]);
      if (isMounted) {
        setStats(s);
        setBackupPref(pref);
      }
    };
    void refreshAll();
    const unsubSync = SyncEngine.subscribeSyncStatus((snap) => {
      setSnapshot(snap);
      if (snap.status !== 'syncing') {
        void SyncEngine.getPendingStats(ownerId).then((s) => {
          if (isMounted) setStats(s);
        });
      }
    });
    const unsubPref = subscribeCloudBackupPreference((changedOwnerId, nextPref) => {
      if (isMounted && changedOwnerId === ownerId) {
        setBackupPref(nextPref);
      }
    });
    return () => {
      isMounted = false;
      unsubSync();
      unsubPref();
    };
  }, [visible, ownerId]);

  const handleToggleBackupEnabled = async (nextEnabled: boolean) => {
    if (!ownerId) return;
    const saved = await saveCloudBackupPreference(ownerId, { enabled: nextEnabled });
    setBackupPref(saved);
    if (nextEnabled && isOnline) {
      SyncEngine.syncAll(ownerId, true).catch(() => {});
    }
    const s = await SyncEngine.getPendingStats(ownerId);
    setStats(s);
  };

  const handleToggleBackupWifiOnly = async (nextWifiOnly: boolean) => {
    if (!ownerId) return;
    const saved = await saveCloudBackupPreference(ownerId, { wifiOnly: nextWifiOnly });
    setBackupPref(saved);
  };

  const handleSyncNow = async () => {
    await SyncEngine.syncAll(ownerId, isOnline);
    const s = await SyncEngine.getPendingStats(ownerId);
    setStats(s);
  };

  const isSyncing = snapshot.status === 'syncing';
  const summary = snapshot.lastSummary;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.scrim} pointerEvents="box-none">
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('sync.close_modal', 'Đóng Trung tâm đồng bộ')}
        />
        <View
          style={[
            styles.dialogContainer,
            {
              backgroundColor: colors.bg.surface,
              borderRadius: radius.lg,
              padding: spacing.lg,
              borderColor: colors.border.default,
            },
          ]}
        >
          {/* Tiêu đề cố định phía trên */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleBox}>
              <Icon name="sync" size={20} color={colors.brand.primary} />
              <AppText variant="titleM" color={colors.text.primary} style={{ flexShrink: 1 }}>
                {t('navigation.sync_center', 'Trung tâm đồng bộ')}
              </AppText>
            </View>
            <StatusBadge
              label={
                isOnline
                  ? t('sync.status_online', 'Trực tuyến')
                  : t('sync.status_offline', 'Ngoại tuyến')
              }
              tone={isOnline ? 'success' : 'warning'}
              icon={isOnline ? 'sync' : 'offline'}
            />
          </View>

          {/* Phần thân có thể cuộn khi nội dung dài */}
          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={{ paddingTop: spacing.xs, paddingBottom: spacing.xs }}
            showsVerticalScrollIndicator={false}
          >
            <AppText
              variant="caption"
              color={colors.text.secondary}
              style={{ marginBottom: spacing.md }}
            >
              {isOnline
                ? t(
                    'sync.online_desc',
                    'Sẵn sàng đồng bộ hồ sơ bệnh nhân, ca và sao lưu ảnh CT, phiếu PDF theo lựa chọn của bạn.',
                  )
                : t(
                    'sync.offline_desc',
                    'Đang ngoại tuyến. Thay đổi mới được lưu trên máy và đồng bộ khi có mạng.',
                  )}
            </AppText>

            {/* Khung các mục đang chờ đồng bộ */}
            <View
              style={[
                styles.boxCard,
                {
                  backgroundColor: colors.bg.app,
                  borderColor: colors.border.default,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <AppText
                variant="labelM"
                color={colors.text.primary}
                style={{ marginBottom: spacing.xs }}
              >
                {t('sync.outbox_title', 'Đang chờ đồng bộ')}
              </AppText>

              <View style={styles.statRow}>
                <AppText variant="bodyM" color={colors.text.secondary} style={styles.statLabel}>
                  {t('sync.pending_patients', 'Bệnh nhân chờ đồng bộ')}
                </AppText>
                <AppText variant="labelL" color={colors.text.primary} style={styles.statValue}>
                  {stats.pendingPatients}
                </AppText>
              </View>

              <View style={styles.statRow}>
                <AppText variant="bodyM" color={colors.text.secondary} style={styles.statLabel}>
                  {t('sync.pending_cases', 'Ca chờ đồng bộ')}
                </AppText>
                <AppText variant="labelL" color={colors.text.primary} style={styles.statValue}>
                  {stats.pendingCases}
                </AppText>
              </View>

              <View style={styles.statRow}>
                <AppText variant="bodyM" color={colors.text.secondary} style={styles.statLabel}>
                  {t('sync.pending_media_backups', 'Ảnh CT và phiếu PDF chờ sao lưu')}
                </AppText>
                <AppText variant="labelL" color={colors.text.primary} style={styles.statValue}>
                  {stats.mediaBackupEnabled === false
                    ? t('cloud_backup.status_off_short', 'Đang tắt')
                    : (stats.pendingMediaBackups ?? 0)}
                </AppText>
              </View>

              <Divider style={{ marginVertical: spacing.xs }} />

              <View style={styles.statRow}>
                <AppText variant="labelM" color={colors.text.primary} style={styles.statLabel}>
                  {t('sync.total_pending', 'Tổng mục chưa đồng bộ')}
                </AppText>
                <StatusBadge
                  label={`${stats.totalPending} ${t('common.item_unit', 'mục')}`}
                  tone={stats.totalPending > 0 ? 'warning' : 'success'}
                />
              </View>
            </View>

            {/* Khung Sao lưu (chỉ hiện với tài khoản bác sĩ) */}
            {isDoctor && (
              <View
                style={[
                  styles.boxCard,
                  {
                    backgroundColor: colors.bg.app,
                    borderColor: colors.border.default,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    marginBottom: spacing.md,
                  },
                ]}
              >
                <AppText
                  variant="labelM"
                  color={colors.text.primary}
                  style={{ marginBottom: spacing.xs }}
                >
                  {t('cloud_backup.section_title', 'Sao lưu')}
                </AppText>

                <View style={styles.backupRow}>
                  <View style={styles.backupTextCol}>
                    <AppText variant="bodyM" color={colors.text.primary}>
                      {t('cloud_backup.toggle_title', 'Sao lưu ảnh CT và phiếu PDF')}
                    </AppText>
                    <AppText
                      variant="caption"
                      color={colors.text.secondary}
                      style={{ marginTop: 2 }}
                    >
                      {backupPref.enabled
                        ? t(
                            'cloud_backup.toggle_sub_on',
                            'Lưu lên Cloud Storage để khôi phục khi đổi máy.',
                          )
                        : t(
                            'cloud_backup.toggle_sub_off',
                            'Đang tắt. Tệp đã sao lưu trước đó vẫn được giữ.',
                          )}
                    </AppText>
                  </View>
                  <Toggle
                    value={backupPref.enabled}
                    onValueChange={handleToggleBackupEnabled}
                    accessibilityLabel={t(
                      'cloud_backup.toggle_title',
                      'Sao lưu ảnh CT và phiếu PDF',
                    )}
                  />
                </View>

                {backupPref.enabled && (
                  <>
                    <Divider style={{ marginVertical: spacing.xs }} />
                    <View style={styles.backupRow}>
                      <View style={styles.backupTextCol}>
                        <AppText variant="bodyM" color={colors.text.primary}>
                          {t('cloud_backup.wifi_only_title', 'Chỉ tải lên khi có Wi-Fi')}
                        </AppText>
                      </View>
                      <Toggle
                        value={backupPref.wifiOnly}
                        onValueChange={handleToggleBackupWifiOnly}
                        accessibilityLabel={t(
                          'cloud_backup.wifi_only_title',
                          'Chỉ tải lên khi có Wi-Fi',
                        )}
                      />
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Kết quả lần đồng bộ gần nhất */}
            {summary && (
              <View
                style={[
                  styles.boxCard,
                  {
                    backgroundColor: colors.bg.brandSubtle,
                    borderColor: colors.border.focus,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    marginBottom: spacing.xs,
                  },
                ]}
              >
                <AppText
                  variant="labelM"
                  color={colors.text.link}
                  style={{ marginBottom: spacing.xxs }}
                >
                  {t('sync.last_result_title', 'Đồng bộ gần nhất')}
                </AppText>
                <AppText variant="caption" color={colors.text.primary}>
                  {t('sync.last_result_pushed', {
                    patients: summary.pushedPatients,
                    cases: summary.pushedCases,
                    defaultValue: `Đã gửi: ${summary.pushedPatients} bệnh nhân, ${summary.pushedCases} ca`,
                  })}
                </AppText>
                <AppText variant="caption" color={colors.text.primary}>
                  {t('sync.last_result_pulled', {
                    patients: summary.pulledPatients,
                    cases: summary.pulledCases,
                    defaultValue: `Đã tải về: ${summary.pulledPatients} bệnh nhân, ${summary.pulledCases} ca`,
                  })}
                </AppText>
                {((summary.uploadedImages ?? 0) > 0 || (summary.uploadedPdfs ?? 0) > 0) && (
                  <AppText variant="caption" color={colors.text.primary}>
                    {t('sync.last_result_storage_uploaded', {
                      images: summary.uploadedImages ?? 0,
                      pdfs: summary.uploadedPdfs ?? 0,
                      defaultValue: `Đã sao lưu: ${summary.uploadedImages ?? 0} ảnh CT, ${summary.uploadedPdfs ?? 0} phiếu PDF`,
                    })}
                  </AppText>
                )}
                {(summary.restoredFiles ?? 0) > 0 && (
                  <AppText variant="caption" color={colors.text.primary}>
                    {t('sync.last_result_storage_restored', {
                      count: summary.restoredFiles ?? 0,
                      defaultValue: `Đã khôi phục: ${summary.restoredFiles ?? 0} tệp`,
                    })}
                  </AppText>
                )}
                {((summary.failedRestoreImages ?? 0) > 0 ||
                  (summary.failedRestorePdfs ?? 0) > 0) && (
                  <AppText
                    variant="caption"
                    color={colors.status.danger.fg}
                    style={{ marginTop: 2 }}
                  >
                    {t('sync.last_result_restore_failed', {
                      images: summary.failedRestoreImages ?? 0,
                      pdfs: summary.failedRestorePdfs ?? 0,
                      defaultValue: `Không tải được ${summary.failedRestoreImages ?? 0} ảnh CT, ${summary.failedRestorePdfs ?? 0} phiếu PDF. Sẽ thử lại ở lần đồng bộ sau.`,
                    })}
                  </AppText>
                )}
                {summary.mediaBackupSkippedReason === 'wifi_required' && (
                  <AppText
                    variant="caption"
                    color={colors.status.warning.fg}
                    style={{ marginTop: 2 }}
                  >
                    {t(
                      'cloud_backup.skipped_wifi_only',
                      'Đang chờ Wi-Fi để sao lưu ảnh CT và phiếu PDF.',
                    )}
                  </AppText>
                )}
                {summary.mediaBackupSkippedReason === 'disabled' && (
                  <AppText variant="caption" color={colors.text.secondary} style={{ marginTop: 2 }}>
                    {t(
                      'cloud_backup.skipped_disabled',
                      'Sao lưu ảnh CT và phiếu PDF đang tắt. Bạn có thể bật trong Trung tâm đồng bộ.',
                    )}
                  </AppText>
                )}
                {summary.conflicts > 0 && (
                  <AppText
                    variant="caption"
                    color={colors.status.warning.fg}
                    style={{ marginTop: 2 }}
                  >
                    {t('sync.last_result_conflicts', {
                      count: summary.conflicts,
                      defaultValue: `Có ${summary.conflicts} mục xung đột, đang giữ bản trên máy.`,
                    })}
                  </AppText>
                )}
                {summary.errors.length > 0 && (
                  <AppText
                    variant="caption"
                    color={colors.status.danger.fg}
                    style={{ marginTop: 2 }}
                  >
                    {summary.errors[0]}
                  </AppText>
                )}
              </View>
            )}
          </ScrollView>

          {/* Nút hành động luôn cố định ở đáy */}
          <View style={[styles.actionsRow, { gap: spacing.sm, marginTop: spacing.md }]}>
            <Button
              label={t('sync.close_btn', 'Đóng')}
              variant="tertiary"
              size="M"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button
              label={
                isSyncing
                  ? t('sync.syncing_btn', 'Đang đồng bộ...')
                  : t('sync.sync_now_btn', 'Đồng bộ ngay')
              }
              variant="primary"
              size="M"
              leadingIcon="sync"
              loading={isSyncing}
              disabled={!isOnline || isSyncing}
              onPress={handleSyncNow}
              style={{ flex: 1.3 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogContainer: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '88%',
    borderWidth: 1,
    elevation: 8,
    shadowColor: 'black',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  boxCard: {
    borderWidth: 1,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  statLabel: {
    flex: 1,
    flexShrink: 1,
  },
  statValue: {
    flexShrink: 0,
    textAlign: 'right',
  },
  backupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 2,
  },
  backupTextCol: {
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
