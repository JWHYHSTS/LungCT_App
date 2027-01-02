import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  Dialog,
  IconButton,
  ProgressBar,
  Segmented,
  StatCard,
  TopBar,
} from '../../../ui/components';
import { type AdminOverviewStats } from '../../../mocks/adminMocks';
import { fetchAdminOverviewStatsFromFirestore } from '../../../services/firebase/adminService';
import { notifyLocalSystem } from '../../../services/firebase/fcmService';

/**
 * SCR-M03 (10-admin-stats): Màn hình Quản trị viên · Thống kê tổng hợp.
 * - Segmented chọn kỳ: 7 ngày, 30 ngày, Tất cả.
 * - 4 StatCard: Bác sĩ hoạt động, Chờ duyệt, Ca hoàn tất, Ảnh đã phân tích.
 * - Bảng phân bố ảnh theo nhãn AI: Lành tính (Benign), Ác tính (Malignant), Bình thường (Normal).
 * - Ghi chú minh bạch: "Chỉ dữ liệu đã đồng bộ, không gồm kết quả giả lập; không có dữ liệu định danh bệnh nhân."
 * - TUÂN THỦ BR-OWN-03: Không trích xuất dữ liệu cá nhân hay ảnh CT.
 */
export const AdminStatsScreen: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const [period, setPeriod] = useState<string>('30d');
  const [cloudStats, setCloudStats] = useState<AdminOverviewStats | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showNotifDialog, setShowNotifDialog] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadStats = async () => {
      try {
        setLoadError(null);
        const res = await fetchAdminOverviewStatsFromFirestore(
          period as '7d' | '30d' | 'all',
        );
        if (isMounted) {
          setCloudStats(res);
        }
      } catch (err) {
        console.warn('[AdminStatsScreen] Lỗi nạp thống kê từ Firestore:', err);
        if (isMounted) {
          setLoadError(
            t(
              'admin.stats_load_error',
              'Không thể tải thống kê tổng hợp từ Cloud Firestore. Vui lòng kiểm tra kết nối mạng.',
            ),
          );
        }
      }
    };
    loadStats();
    return () => {
      isMounted = false;
    };
  }, [period, t]);

  const stats: AdminOverviewStats = cloudStats || {
    period: period as '7d' | '30d' | 'all',
    activeDoctors: 0,
    pendingDoctors: 0,
    completedCases: 0,
    analyzedImages: 0,
    aiBreakdown: { benign: 0, malignant: 0, normal: 0 },
  };

  const totalImages = stats.analyzedImages || 1;
  const benignPercent = Math.round((stats.aiBreakdown.benign / totalImages) * 100);
  const malignantPercent = Math.round((stats.aiBreakdown.malignant / totalImages) * 100);
  const normalPercent = Math.round((stats.aiBreakdown.normal / totalImages) * 100);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('admin.stats_title', 'Thống kê tổng hợp')}
        type="root"
        rightActions={
          <IconButton
            name="notifications"
            accessibilityLabel={t('admin.notifications', 'Thông báo')}
            onPress={() => {
              notifyLocalSystem(
                t('admin.notif_stats_title', 'LungCT — Thông báo thống kê'),
                t('admin.notif_stats_summary', {
                  active: stats.activeDoctors,
                  pending: stats.pendingDoctors,
                  completed: stats.completedCases,
                  defaultValue: `Hiện có ${stats.activeDoctors} bác sĩ hoạt động, ${stats.pendingDoctors} chờ duyệt và ${stats.completedCases} ca hoàn tất.`,
                }),
              ).catch(() => {});
              setShowNotifDialog(true);
            }}
          />
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {loadError && (
          <Banner
            type="error"
            title={t('common.error', 'Lỗi nạp dữ liệu')}
            body={loadError}
            style={{ marginBottom: spacing.sm }}
          />
        )}
        {/* Bộ chọn kỳ thống kê */}
        <View style={{ marginBottom: spacing.md }}>
          <Segmented
            items={[
              { key: '7d', label: t('admin.stats_period_7d', '7 ngày') },
              { key: '30d', label: t('admin.stats_period_30d', '30 ngày') },
              { key: 'all', label: t('admin.stats_period_all', 'Tất cả') },
            ]}
            selectedKey={period}
            onSelect={setPeriod}
          />
        </View>

        {/* 4 thẻ StatCard vĩ mô */}
        <View style={styles.statGrid}>
          <View style={styles.gridRow}>
            <StatCard
              icon="account-approval"
              label={t('admin.stat_active_doctors', 'Bác sĩ hoạt động')}
              value={stats.activeDoctors}
              style={{ flex: 1, marginRight: spacing.xs }}
            />
            <StatCard
              icon="pending"
              label={t('admin.stat_pending_doctors', 'Chờ duyệt')}
              value={stats.pendingDoctors}
              style={{ flex: 1 }}
            />
          </View>

          <View style={[styles.gridRow, { marginTop: spacing.xs }]}>
            <StatCard
              icon="success"
              label={t('admin.stat_completed_cases', 'Ca hoàn tất')}
              value={stats.completedCases}
              style={{ flex: 1, marginRight: spacing.xs }}
            />
            <StatCard
              icon="cases"
              label={t('admin.stat_analyzed_images', 'Ảnh đã phân tích')}
              value={stats.analyzedImages.toLocaleString()}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        {/* Biểu đồ phân bổ ảnh theo 3 nhãn AI chuẩn */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: colors.bg.surface,
              borderColor: colors.border.default,
              borderRadius: radius.lg,
              padding: spacing.md,
              marginTop: spacing.md,
            },
          ]}
        >
          <AppText variant="titleS" style={{ marginBottom: spacing.md }}>
            {t('admin.chart_title', 'Ảnh theo nhãn AI')}
          </AppText>

          {/* Lành tính (Benign) */}
          <View style={styles.chartRow}>
            <View style={styles.chartLabelBox}>
              <AppText variant="bodyS">{t('admin.chart_label_benign', 'Lành tính')}</AppText>
            </View>
            <View style={styles.barWrapper}>
              <ProgressBar
                progress={benignPercent}
                color={colors.ai.benign.fg}
                style={{ height: 12, borderRadius: 6 }}
              />
            </View>
            <View style={styles.chartValueBox}>
              <AppText variant="labelM">{stats.aiBreakdown.benign}</AppText>
            </View>
          </View>

          {/* Ác tính (Malignant) */}
          <View style={[styles.chartRow, { marginTop: spacing.sm }]}>
            <View style={styles.chartLabelBox}>
              <AppText variant="bodyS">{t('admin.chart_label_malignant', 'Ác tính')}</AppText>
            </View>
            <View style={styles.barWrapper}>
              <ProgressBar
                progress={malignantPercent}
                color={colors.ai.malignant.fg}
                style={{ height: 12, borderRadius: 6 }}
              />
            </View>
            <View style={styles.chartValueBox}>
              <AppText variant="labelM">{stats.aiBreakdown.malignant}</AppText>
            </View>
          </View>

          {/* Bình thường (Normal) */}
          <View style={[styles.chartRow, { marginTop: spacing.sm }]}>
            <View style={styles.chartLabelBox}>
              <AppText variant="bodyS">{t('admin.chart_label_normal', 'Bình thường')}</AppText>
            </View>
            <View style={styles.barWrapper}>
              <ProgressBar
                progress={normalPercent}
                color={colors.ai.normal.fg}
                style={{ height: 12, borderRadius: 6 }}
              />
            </View>
            <View style={styles.chartValueBox}>
              <AppText variant="labelM">{stats.aiBreakdown.normal}</AppText>
            </View>
          </View>

          {/* Ghi chú minh bạch dữ liệu */}
          <View
            style={{
              marginTop: spacing.md,
              paddingTop: spacing.xs,
              borderTopWidth: 1,
              borderTopColor: colors.border.default,
            }}
          >
            <AppText variant="caption" color={colors.text.secondary}>
              {t(
                'admin.chart_note',
                'Chỉ dữ liệu đã đồng bộ, không gồm kết quả giả lập; không có dữ liệu định danh bệnh nhân.',
              )}
            </AppText>
          </View>
        </View>
      </ScrollView>

      <Dialog
        visible={showNotifDialog}
        type="default"
        title={t('admin.notifications_fcm_title', 'Thông báo hệ thống Quản trị (FCM)')}
        body={t('admin.notif_stats_dialog_body', {
          active: stats.activeDoctors,
          pending: stats.pendingDoctors,
          analyzed: stats.analyzedImages,
          defaultValue: `Thông báo đang hoạt động. Thống kê: ${stats.activeDoctors} bác sĩ hoạt động, ${stats.pendingDoctors} chờ duyệt, ${stats.analyzedImages} ảnh đã phân tích.`,
        })}
        confirmLabel={t('common.understood', 'Đã hiểu')}
        onConfirm={() => setShowNotifDialog(false)}
        onCancel={() => setShowNotifDialog(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  statGrid: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    width: '100%',
  },
  chartCard: {
    borderWidth: 1,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chartLabelBox: {
    width: 90,
  },
  barWrapper: {
    flex: 1,
    marginHorizontal: 8,
  },
  chartValueBox: {
    width: 44,
    alignItems: 'flex-end',
  },
});
