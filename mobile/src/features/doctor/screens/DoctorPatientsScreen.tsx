import React, { useMemo, useState, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  Button,
  Dialog,
  EmptyState,
  FilterChip,
  IconButton,
  ListRow,
  SearchField,
  StatusBadge,
  TopBar,
} from '../../../ui/components';
import { type MockPatient } from '../../../mocks';
import { PatientRepository, subscribePatientRepository } from '../../../services/storage';
import { useAuth } from '../../../features/auth';
import { PATIENT_FILTER_DECISION } from '../../../config/ui-decisions';
import { notifyLocalSystem } from '../../../services/firebase/fcmService';
import { SyncCenterModal } from '../components/SyncCenterModal';

export interface DoctorPatientsScreenProps {
  onNavigateToDetail?: (patientId: string) => void;
  onNavigateToCreatePatient?: () => void;
}

export const DoctorPatientsScreen: React.FC<DoctorPatientsScreenProps> = ({
  onNavigateToDetail,
  onNavigateToCreatePatient,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { user, isOnline } = useAuth();
  const ownerId = user?.id || '';

  const [patients, setPatients] = useState<MockPatient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>(PATIENT_FILTER_DECISION.defaultChip);
  const [showSyncModal, setShowSyncModal] = useState(false);

  // Nạp dữ liệu bệnh nhân từ Local Storage mã hóa theo ownerId (Firebase UID)
  useEffect(() => {
    let isMounted = true;

    if (!ownerId) {
      return;
    }

    const loadData = async () => {
      try {
        const storedPatients = await PatientRepository.getPatientsForUI(ownerId, true);
        if (isMounted) {
          setPatients(storedPatients || []);
        }
      } catch (err) {
        console.warn('[DoctorPatientsScreen] Lỗi đọc dữ liệu lưu trữ cục bộ:', err);
      }
    };

    loadData();

    // Lắng nghe thay đổi từ PatientRepository
    const unsubRepo = subscribePatientRepository(() => {
      loadData();
    });

    return () => {
      isMounted = false;
      unsubRepo();
    };
  }, [ownerId]);

  const [dialogNotice, setDialogNotice] = useState<{
    visible: boolean;
    title: string;
    body: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm?: () => void;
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

  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      // 1. Phân biệt bệnh nhân đang hoạt động và bệnh nhân trong thùng rác
      if (selectedFilter === 'trashed') {
        if (!patient.isTrashed) return false;
      } else {
        if (patient.isTrashed) return false;
      }

      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q || patient.code.toLowerCase().includes(q) || patient.fullName.toLowerCase().includes(q);

      if (!matchQuery) return false;

      if (selectedFilter === 'draft') {
        return patient.hasDraftCase;
      }
      if (selectedFilter === 'unsynced') {
        return patient.syncStatus === 'pending';
      }
      return true;
    });
  }, [patients, searchQuery, selectedFilter]);

  const isNoResult =
    filteredPatients.length === 0 && (searchQuery.trim().length > 0 || selectedFilter !== 'all');

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('navigation.tab_patients', 'Bệnh nhân')}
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

      <View style={[styles.headerControls, { paddingHorizontal: spacing.md }]}>
        <SearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={t('ui.tim_theo_ma_hoac_ho_ten', 'Tìm theo mã hoặc họ tên')}
          onClear={() => setSearchQuery('')}
          style={{ marginVertical: spacing.xs }}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {PATIENT_FILTER_DECISION.chips.map((chip) => {
            const isSelected = selectedFilter === chip.key;
            let translatedLabel: string = chip.label;
            if (chip.key === 'all') translatedLabel = t('ui.tat_ca', 'Tất cả');
            else if (chip.key === 'draft') translatedLabel = t('ui.co_ca_nhap', 'Có ca nháp');
            else if (chip.key === 'unsynced') translatedLabel = t('ui.chua_ong_bo', 'Chưa đồng bộ');
            else if (chip.key === 'trashed') translatedLabel = t('label.thung_rac', 'Thùng rác');
            return (
              <FilterChip
                key={chip.key}
                label={translatedLabel}
                selected={isSelected}
                onPress={() => setSelectedFilter(chip.key)}
                style={{ marginRight: spacing.xs }}
              />
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.listContainer, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {isNoResult ? (
          <EmptyState
            title={t('ui.khong_tim_thay_benh_nhan', 'Không tìm thấy bệnh nhân')}
            body={t('ui.thu_tu_khoa_khac_hoac_bo_bo_loc', 'Không có bệnh nhân nào khớp với tiêu chí tìm kiếm hoặc bộ lọc hiện tại.')}
            type="noResult"
            actionLabel={t('ui.xoa_bo_loc', 'Xóa bộ lọc')}
            onActionPress={() => {
              setSearchQuery('');
              setSelectedFilter('all');
            }}
          />
        ) : filteredPatients.length === 0 ? (
          <EmptyState
            title={t('ui.chua_co_benh_nhan', 'Chưa có bệnh nhân nào')}
            body={t('ui.them_benh_nhan_au_tien_e_bat_au_tao_ca', 'Bắt đầu thêm hồ sơ bệnh nhân mới để phục vụ quản lý và tạo ca chụp cắt lớp.')}
            type="noData"
            actionLabel={`+ ${t('ui.them_benh_nhan', 'Thêm bệnh nhân')}`}
            onActionPress={() => {
              onNavigateToCreatePatient?.();
            }}
          />
        ) : (
          filteredPatients.map((patient) => {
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
                badges={
                  patient.isTrashed ? (
                    <StatusBadge label={t('common.deleted', 'Đã xóa')} tone="danger" icon="trash" />
                  ) : patient.syncStatus === 'pending' ? (
                    <StatusBadge label={t('common.pending_sync', 'Chờ gửi')} tone="warning" icon="sync" />
                  ) : undefined
                }
                onPress={() => {
                  if (patient.isTrashed) {
                    // Mở hộp thoại xác nhận khôi phục
                    setDialogNotice({
                      visible: true,
                      title: t('trash.restore_patient_title', 'Khôi phục bệnh nhân'),
                      body: t(
                        'trash.restore_patient_confirm_body',
                        `Bạn có muốn khôi phục hồ sơ ${patient.fullName} (${patient.code}) trở lại danh sách hoạt động không?`,
                        { name: patient.fullName, code: patient.code }
                      ),
                      confirmLabel: t('trash.restore_btn', 'Khôi phục'),
                      cancelLabel: t('common.cancel', 'Hủy'),
                      onConfirm: async () => {
                        closeNotice();
                        try {
                          await PatientRepository.restorePatient(ownerId, patient.id);
                        } catch (err: any) {
                          console.warn('[DoctorPatientsScreen] Lỗi khôi phục:', err);
                        }
                      },
                    });
                  } else if (onNavigateToDetail) {
                    onNavigateToDetail(patient.id);
                  }
                }}
                style={{ marginBottom: spacing.xs }}
              />
            );
          })
        )}
      </ScrollView>

      <View
        style={[
          styles.footerButtonContainer,
          {
            padding: spacing.md,
            backgroundColor: colors.bg.surface,
            borderTopColor: colors.border.default,
            gap: spacing.xs,
          },
        ]}
      >
        <Button
          label={`+ ${t('ui.them_benh_nhan', 'Thêm bệnh nhân')}`}
          variant="primary"
          onPress={() => {
            onNavigateToCreatePatient?.();
          }}
        />
      </View>

      <Dialog
        visible={dialogNotice.visible}
        type={dialogNotice.onConfirm ? 'default' : 'default'}
        title={dialogNotice.title}
        body={dialogNotice.body}
        confirmLabel={dialogNotice.confirmLabel || t('common.understood', 'Đã hiểu')}
        cancelLabel={dialogNotice.cancelLabel || (dialogNotice.onConfirm ? t('common.cancel', 'Hủy') : undefined)}
        onConfirm={() => {
          if (dialogNotice.onConfirm) {
            dialogNotice.onConfirm();
          } else {
            closeNotice();
          }
        }}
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
  headerControls: {
    paddingBottom: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  listContainer: {
    paddingBottom: 24,
  },
  footerButtonContainer: {
    borderTopWidth: 1,
  },
});
