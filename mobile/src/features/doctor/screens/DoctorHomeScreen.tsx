import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  BottomSheet,
  Button,
  Dialog,
  IconButton,
  ListRow,
  Skeleton,
  StatCard,
  StatusBadge,
  TopBar,
} from '../../../ui/components';
import { Icon } from '../../../ui/icons';
import {
  createMockCaseForPatient,
  type MockCase,
  type MockPatient,
} from '../../../mocks';
import {
  PatientRepository,
  subscribePatientRepository,
  CaseRepository,
  subscribeCaseRepository,
} from '../../../services/storage';
import { SCORE_FORMAT_DECISION } from '../../../config/ui-decisions';
import { notifyLocalSystem } from '../../../services/firebase/fcmService';
import { useAuth } from '../../auth/context/AuthContext';
import { SyncCenterModal } from '../components/SyncCenterModal';

export interface DoctorHomeScreenProps {
  onNavigateToCases?: () => void;
  onNavigateToPatients?: () => void;
  onNavigateToCaseDetail?: (caseId: string) => void;
  onNavigateToPatientDetail?: (patientId: string) => void;
  onNavigateToCreatePatient?: () => void;
  isLoadingInitial?: boolean;
  isEmptyInitial?: boolean;
  isModelErrorInitial?: boolean;
}

export const DoctorHomeScreen: React.FC<DoctorHomeScreenProps> = ({
  onNavigateToCases,
  onNavigateToPatients,
  onNavigateToCaseDetail,
  onNavigateToPatientDetail,
  onNavigateToCreatePatient,
  isLoadingInitial = false,
  isEmptyInitial = false,
  isModelErrorInitial = false,
}) => {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { t } = useTranslation();
  const { isOnline, user } = useAuth();
  const ownerId = user?.id || '';

  const [isLoading] = useState(isLoadingInitial);
  const [isEmpty] = useState(isEmptyInitial);
  const [isModelError] = useState(isModelErrorInitial);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [isSelectPatientSheetVisible, setIsSelectPatientSheetVisible] = useState(false);

  const [casesList, setCasesList] = useState<MockCase[]>([]);
  const [patientsList, setPatientsList] = useState<MockPatient[]>([]);

  // Nạp dữ liệu ca bệnh và bệnh nhân trực tiếp từ Kho lưu trữ mã hóa cục bộ theo ownerId (Firebase UID)
  React.useEffect(() => {
    let isMounted = true;

    if (!ownerId) {
      return;
    }

    const loadRealStorageData = async () => {
      try {
        const storedPatients = await PatientRepository.getPatientsForUI(ownerId, false);
        if (isMounted) {
          setPatientsList(storedPatients || []);
        }

        const storedCases = await CaseRepository.getCasesForUI(ownerId, undefined, false);
        if (isMounted) {
          setCasesList(storedCases || []);
        }
      } catch (err) {
        console.warn('[DoctorHomeScreen] Lỗi đọc dữ liệu từ kho lưu trữ mã hóa:', err);
      }
    };

    loadRealStorageData();

    // Lắng nghe thay đổi từ cả PatientRepository và CaseRepository
    const unsubPatientRepo = subscribePatientRepository(() => {
      loadRealStorageData();
    });
    const unsubCaseRepo = subscribeCaseRepository(() => {
      loadRealStorageData();
    });

    return () => {
      isMounted = false;
      unsubPatientRepo();
      unsubCaseRepo();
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

  const pendingCases = isEmpty ? [] : casesList.filter((c) => c.status === 'DRAFT');
  const completedCasesCount = isEmpty
    ? 0
    : casesList.filter((c) => c.status === 'COMPLETED').length;
  const recentPatients = isEmpty ? [] : patientsList.slice(0, 3);

  const greetingName = user?.fullName || t('ui.bac_si', 'Bác sĩ');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('ui.greeting_doctor', {
          name: greetingName,
          defaultValue: `Xin chào, ${greetingName}`,
        })}
        type="root"
        rightActions={
          <View style={styles.topBarActions}>
            <IconButton
              name="sync"
              accessibilityLabel={t('navigation.sync_center', 'Trung tâm đồng bộ')}
              onPress={() => setShowSyncModal(true)}
            />
            <IconButton
              name="notifications"
              accessibilityLabel={t('common.notif_title', 'Thông báo hệ thống')}
              onPress={() => {
                notifyLocalSystem(
                  t('common.notif_local_title', 'LungCT — Thông báo'),
                  t(
                    'common.notif_local_body',
                    'Thông báo đang bật trên máy này để nhận cập nhật duyệt tài khoản và đồng bộ.',
                  ),
                ).catch(() => {});
                showFeatureNotice(
                  t('common.notif_title', 'Thông báo hệ thống'),
                  t(
                    'common.notif_dialog_body',
                    'Thông báo trên thiết bị đang bật. Một thông báo kiểm tra vừa được gửi.',
                  ),
                );
              }}
            />
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={[styles.content, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {!isOnline && (
          <Banner
            type="offline"
            title={t('ui.ang_ngoai_tuyen', 'Đang ngoại tuyến')}
            body={t(
              'msg.msg_08',
              'Không kết nối được máy chủ. Bạn vẫn làm việc được và đồng bộ khi có mạng.',
            )}
            style={{ marginBottom: spacing.sm }}
          />
        )}

        {isModelError && (
          <Banner
            type="error"
            title={t('ui.mo_hinh_chua_san_sang', 'Mô hình chưa sẵn sàng')}
            body={t(
              'ui.mo_hinh_phan_tich_chua_san_sang_tren_thiet_bi_na',
              'Mô hình AI chưa sẵn sàng. Không thể phân tích ảnh lúc này.',
            )}
            style={{ marginBottom: spacing.sm }}
          />
        )}

        <View
          style={[
            styles.modelStatusCard,
            {
              backgroundColor: isModelError ? colors.status.danger.bg : colors.bg.brandSubtle,
              borderColor: isModelError ? colors.status.danger.fg : colors.brand.primary,
            },
          ]}
        >
          <Icon
            name={isModelError ? 'warning' : 'on-device'}
            size={32}
            color={isModelError ? colors.status.danger.fg : colors.brand.primary}
          />
          <View style={styles.modelStatusTextContainer}>
            <View style={styles.rowInline}>
              <AppText
                variant="labelM"
                style={{
                  color: isModelError ? colors.status.danger.fg : colors.text.primary,
                  flexShrink: 1,
                }}
              >
                {isModelError
                  ? t('ui.mo_hinh_chua_san_sang', 'Mô hình chưa sẵn sàng')
                  : t('ui.mo_hinh_tren_thiet_bi_san_sang', 'Mô hình trên thiết bị: Sẵn sàng')}
              </AppText>
              <View style={[styles.mockBadge, { backgroundColor: colors.status.success.bg }]}>
                <AppText
                  variant="caption"
                  style={{
                    color: colors.status.success.fg,
                    fontWeight: '600',
                  }}
                >
                  On-Device FP32
                </AppText>
              </View>
            </View>
            <AppText variant="bodyS" style={{ color: colors.text.secondary, marginTop: 2 }}>
              {isModelError
                ? t('ui.mo_hinh_phan_tich_chua_san_sang_tren_thiet_bi_na', 'Không thể thực hiện phân loại ảnh lúc này.')
                : t('ui.adaptive_aacnnvit_phan_tich_khong_can_mang', 'Phân tích AI chạy trên điện thoại, không cần mạng')}
            </AppText>
          </View>
        </View>

        <Button
          label={t('ui.tao_ca_moi', 'Tạo ca mới')}
          leadingIcon="case-add"
          variant="primary"
          disabled={isModelError}
          onPress={() => setIsSelectPatientSheetVisible(true)}
          style={{ marginVertical: spacing.xs }}
        />

        <View style={styles.statsRow}>
          <View style={styles.statCardWrapper}>
            <StatCard
              label={t('ui.ca_nhap', 'Ca nháp')}
              value={isEmpty ? '0' : String(pendingCases.length)}
              icon="draft"
              tone="warning"
            />
          </View>
          <View style={styles.statCardWrapper}>
            <StatCard
              label={t('ui.hoan_tat_thang_nay', 'Hoàn tất tháng này')}
              value={isEmpty ? '0' : String(completedCasesCount)}
              icon="success"
              tone="brand"
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <AppText variant="titleS">{t('ui.ca_can_xu_ly', 'Ca cần xử lý')}</AppText>
          <Button label={t('ui.xem_tat_ca', 'Xem tất cả')} variant="tertiary" size="M" onPress={onNavigateToCases} />
        </View>

        {isLoading ? (
          <View style={styles.skeletonContainer}>
            <Skeleton width="100%" height={72} borderRadius={16} />
            <Skeleton
              width="100%"
              height={72}
              borderRadius={16}
              style={{ marginTop: spacing.xs }}
            />
          </View>
        ) : pendingCases.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
              },
            ]}
          >
            <AppText variant="bodyM" style={{ color: colors.text.secondary, textAlign: 'center' }}>
              {t('ui.khong_co_ca_nhap_nao', 'Không có ca nháp nào cần xử lý lúc này.')}
            </AppText>
          </View>
        ) : (
          pendingCases.map((caseItem) => {
            const scoreText =
              caseItem.aiScore !== undefined
                ? ` (${SCORE_FORMAT_DECISION.format(caseItem.aiScore)})`
                : '';
            const translatedAiLabel = caseItem.aiLabelSummary
              ? caseItem.aiLabelSummary === 'Ác tính'
                ? t('label.ac_tinh', 'Ác tính')
                : caseItem.aiLabelSummary === 'Lành tính'
                  ? t('label.lanh_tinh', 'Lành tính')
                  : t('label.binh_thuong', 'Bình thường')
              : '';
            const aiText = translatedAiLabel
              ? ` · ${translatedAiLabel}${scoreText}`
              : ` · ${t('common.unanalyzed', 'Chưa phân tích')}`;

            return (
              <ListRow
                key={caseItem.id}
                title={`${caseItem.caseCode} · ${caseItem.patientName}`}
                subtitle={`${t('common.capture_prefix', 'Chụp')}: ${caseItem.captureDate} · ${caseItem.imageCount} ${t('common.image_unit', 'ảnh')}${aiText}`}
                type="case"
                leadingIcon="cases"
                badges={
                  caseItem.syncStatus === 'pending' ? (
                    <StatusBadge label={t('common.pending_sync', 'Chờ gửi')} tone="warning" icon="sync" />
                  ) : undefined
                }
                onPress={() => onNavigateToCaseDetail?.(caseItem.id)}
                style={{ marginBottom: spacing.xs }}
              />
            );
          })
        )}

        <View style={[styles.sectionHeader, { marginTop: spacing.md }]}>
          <AppText variant="titleS">{t('ui.benh_nhan_gan_ay', 'Bệnh nhân gần đây')}</AppText>
          <Button label={t('ui.xem_tat_ca', 'Xem tất cả')} variant="tertiary" size="M" onPress={onNavigateToPatients} />
        </View>

        {isLoading ? (
          <View style={styles.skeletonContainer}>
            <Skeleton width="100%" height={72} borderRadius={16} />
          </View>
        ) : recentPatients.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: colors.bg.surface,
                borderColor: colors.border.default,
              },
            ]}
          >
            <AppText variant="bodyM" style={{ color: colors.text.secondary, textAlign: 'center' }}>
              {t('ui.khong_tim_thay_benh_nhan', 'Chưa có hồ sơ bệnh nhân nào.')}
            </AppText>
          </View>
        ) : (
          recentPatients.map((patient) => {
            const genderLabel =
              patient.gender === 'Nữ'
                ? t('ui.nu', 'Nữ')
                : patient.gender === 'Nam'
                  ? t('ui.nam', 'Nam')
                  : patient.gender;

            return (
              <ListRow
                key={patient.id}
                title={`${patient.code} · ${patient.fullName}`}
                subtitle={`${patient.age} ${t('common.age_unit', 'tuổi')} · ${genderLabel} · ${patient.caseCount} ${t('common.case_unit', 'ca')} · ${t('common.latest', 'gần nhất')} ${patient.lastCaseDate}`}
                type="patient"
                leadingIcon="patients"
                onPress={() => onNavigateToPatientDetail?.(patient.id)}
                style={{ marginBottom: spacing.xs }}
              />
            );
          })
        )}
      </ScrollView>

      <BottomSheet
        visible={isSelectPatientSheetVisible}
        title={t('ui.chon_benh_nhan_cho_ca_moi', 'Chọn bệnh nhân cho ca mới')}
        onClose={() => setIsSelectPatientSheetVisible(false)}
      >
        <ScrollView style={{ maxHeight: 340 }}>
          <AppText
            variant="bodyS"
            style={{ color: colors.text.secondary, marginBottom: spacing.sm }}
          >
            {t('ui.chon_benh_nhan_huong_dan', 'Chọn bệnh nhân có sẵn từ danh sách hoặc tạo bệnh nhân mới để bắt đầu:')}
          </AppText>

          {patientsList.map((p) => {
            const genderLabel =
              p.gender === 'Nữ'
                ? t('ui.nu', 'Nữ')
                : p.gender === 'Nam'
                  ? t('ui.nam', 'Nam')
                  : p.gender;

            return (
              <ListRow
                key={p.id}
                title={`${p.code} · ${p.fullName}`}
                subtitle={`${p.age} ${t('common.age_unit', 'tuổi')} · ${genderLabel}`}
                type="patient"
                leadingIcon="patients"
                onPress={async () => {
                  setIsSelectPatientSheetVisible(false);
                  try {
                    const createdCase = await CaseRepository.createCase(ownerId, p);
                    if (onNavigateToCaseDetail) {
                      onNavigateToCaseDetail(createdCase.id);
                    } else {
                      showFeatureNotice(
                        t('doctor_detail.case_created_title', 'Đã tạo ca mới'),
                        t('doctor_detail.case_created_body', {
                          code: createdCase.caseCode,
                          name: p.fullName,
                          defaultValue: `Đã tạo ca ${createdCase.caseCode} cho bệnh nhân ${p.fullName}.`,
                        }),
                      );
                    }
                  } catch (createErr) {
                    console.warn('[DoctorHomeScreen] Lỗi tạo ca khám mới:', createErr);
                    const fallbackCase = createMockCaseForPatient(p);
                    if (onNavigateToCaseDetail) {
                      onNavigateToCaseDetail(fallbackCase.id);
                    }
                  }
                }}
                style={{ marginBottom: 6 }}
              />
            );
          })}

          <Button
            label={t('ui.them_benh_nhan_moi', '+ Thêm bệnh nhân mới')}
            variant="secondary"
            onPress={() => {
              setIsSelectPatientSheetVisible(false);
              if (onNavigateToCreatePatient) {
                onNavigateToCreatePatient();
              } else {
                showFeatureNotice(
                  t('doctor_detail.patient_form_title', 'Thêm bệnh nhân'),
                  t('doctor_detail.patient_form_desc', 'Nhập thông tin bệnh nhân mới.'),
                );
              }
            }}
            style={{ marginTop: spacing.sm }}
          />
        </ScrollView>
      </BottomSheet>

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
        onClose={() => setShowSyncModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  content: {
    paddingBottom: 32,
  },
  modelStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  modelStatusTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  rowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  mockBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginVertical: 8,
  },
  statCardWrapper: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  skeletonContainer: {
    marginVertical: 4,
  },
  emptyBox: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
});
