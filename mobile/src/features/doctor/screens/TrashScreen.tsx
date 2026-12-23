import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import {
  AppText,
  Banner,
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  IconButton,
  SearchField,
  Segmented,
  StatusBadge,
  TopBar,
} from '../../../ui/components';
import { type MockCase, type MockPatient } from '../../../mocks';
import {
  CaseRepository,
  PatientRepository,
  subscribeCaseRepository,
  subscribePatientRepository,
} from '../../../services/storage';
import { useAuth } from '../../../features/auth';

export interface TrashScreenProps {
  onBack: () => void;
  onNavigateToCaseDetail?: (caseId: string) => void;
}

type TrashTabKey = 'patients' | 'cases';

function formatTrashedAt(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const TrashScreen: React.FC<TrashScreenProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;
  const { user } = useAuth();
  const ownerId = user?.id || '';

  const [activeTab, setActiveTab] = useState<TrashTabKey>('cases');
  const [patients, setPatients] = useState<MockPatient[]>([]);
  const [cases, setCases] = useState<MockCase[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [restorePatientTarget, setRestorePatientTarget] = useState<MockPatient | null>(null);
  const [hardDeletePatientTarget, setHardDeletePatientTarget] = useState<MockPatient | null>(null);
  const [restoreCaseTarget, setRestoreCaseTarget] = useState<MockCase | null>(null);
  const [hardDeleteCaseTarget, setHardDeleteCaseTarget] = useState<MockCase | null>(null);
  const [showEmptyTrashConfirm, setShowEmptyTrashConfirm] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    let isMounted = true;
    if (!ownerId) return;

    const fetchTrash = async () => {
      try {
        const [storedPatients, storedCases] = await Promise.all([
          PatientRepository.getPatientsForUI(ownerId, true),
          CaseRepository.getCasesForUI(ownerId, undefined, true),
        ]);
        if (isMounted) {
          setPatients((storedPatients || []).filter((p) => p.isTrashed));
          setCases((storedCases || []).filter((c) => c.isTrashed));
        }
      } catch (err) {
        console.warn('[TrashScreen] Lỗi nạp danh sách thùng rác:', err);
        if (isMounted) {
          setFeedback({
            type: 'error',
            message: t('trash.action_failed', 'Không thể nạp danh sách thùng rác.'),
          });
        }
      }
    };

    fetchTrash();
    const unsubCase = subscribeCaseRepository(fetchTrash);
    const unsubPatient = subscribePatientRepository(fetchTrash);
    return () => {
      isMounted = false;
      unsubCase();
      unsubPatient();
    };
  }, [ownerId, t]);

  const handleSwitchTab = (tab: TrashTabKey) => {
    setActiveTab(tab);
    setSearchQuery('');
    setIsSelecting(false);
    setSelectedIds(new Set());
    setFeedback(null);
  };

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.code.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q),
    );
  }, [patients, searchQuery]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.caseCode.toLowerCase().includes(q) ||
        c.patientName.toLowerCase().includes(q) ||
        c.patientCode.toLowerCase().includes(q),
    );
  }, [cases, searchQuery]);

  const trashedCaseCountByPatient = useMemo(() => {
    const counts = new Map<string, number>();
    cases.forEach((c) => {
      counts.set(c.patientId, (counts.get(c.patientId) || 0) + 1);
    });
    return counts;
  }, [cases]);

  const activeItemsCount = activeTab === 'patients' ? patients.length : cases.length;
  const activeFilteredIds = useMemo(
    () =>
      activeTab === 'patients' ? filteredPatients.map((p) => p.id) : filteredCases.map((c) => c.id),
    [activeTab, filteredPatients, filteredCases],
  );

  const toggleSelectItem = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const allVisibleSelected =
    activeFilteredIds.length > 0 && activeFilteredIds.every((id) => selectedIds.has(id));

  const handleToggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(activeFilteredIds));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleBatchRestore = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    setIsProcessing(true);
    setFeedback(null);
    try {
      const res =
        activeTab === 'patients'
          ? await PatientRepository.restoreMultiplePatients(ownerId, ids)
          : await CaseRepository.restoreMultipleCases(ownerId, ids);

      setSelectedIds(new Set());
      setIsSelecting(false);

      if (res.failedIds.length === 0) {
        setFeedback({
          type: 'info',
          message: t('trash.batch_restore_success', {
            count: res.restoredCount,
            defaultValue: `Đã khôi phục thành công ${res.restoredCount} hồ sơ.`,
          }),
        });
      } else {
        setFeedback({
          type: 'error',
          message: t('trash.batch_restore_partial', {
            count: res.restoredCount,
            failed: res.failedIds.length,
            defaultValue: `Đã khôi phục ${res.restoredCount} hồ sơ; ${res.failedIds.length} hồ sơ gặp lỗi.`,
          }),
        });
      }
    } catch (err) {
      console.warn('[TrashScreen] Lỗi khôi phục hàng loạt:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể hoàn tất thao tác dữ liệu. Vui lòng thử lại.'),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmRestorePatient = async () => {
    if (!restorePatientTarget) return;
    setIsProcessing(true);
    setFeedback(null);
    try {
      const ok = await PatientRepository.restorePatient(ownerId, restorePatientTarget.id);
      if (!ok) {
        setFeedback({
          type: 'error',
          message: t('trash.action_failed', 'Không thể khôi phục hồ sơ bệnh nhân.'),
        });
      } else {
        setFeedback({
          type: 'info',
          message: t('trash.restore_success', {
            code: restorePatientTarget.code,
            defaultValue: `Đã khôi phục hồ sơ ${restorePatientTarget.code}`,
          }),
        });
      }
      setRestorePatientTarget(null);
    } catch (err) {
      console.warn('[TrashScreen] Lỗi khôi phục bệnh nhân:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể khôi phục hồ sơ bệnh nhân.'),
      });
      setRestorePatientTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmHardDeletePatient = async () => {
    if (!hardDeletePatientTarget) return;
    setIsProcessing(true);
    setFeedback(null);
    try {
      const ok = await PatientRepository.hardDeletePatient(ownerId, hardDeletePatientTarget.id);
      if (!ok) {
        setFeedback({
          type: 'error',
          message: t('trash.action_failed', 'Không thể xóa vĩnh viễn bệnh nhân.'),
        });
      } else {
        setFeedback({
          type: 'info',
          message: t('trash.hard_delete_success', {
            code: hardDeletePatientTarget.code,
            defaultValue: `Đã xóa vĩnh viễn hồ sơ ${hardDeletePatientTarget.code}`,
          }),
        });
      }
      setHardDeletePatientTarget(null);
    } catch (err) {
      console.warn('[TrashScreen] Lỗi xóa vĩnh viễn bệnh nhân:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể xóa vĩnh viễn bệnh nhân.'),
      });
      setHardDeletePatientTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmRestoreCase = async () => {
    if (!restoreCaseTarget) return;
    setIsProcessing(true);
    setFeedback(null);
    try {
      const ok = await CaseRepository.restoreCase(ownerId, restoreCaseTarget.id);
      if (!ok) {
        setFeedback({
          type: 'error',
          message: t('trash.action_failed', 'Không thể khôi phục ca bệnh.'),
        });
      } else {
        setFeedback({
          type: 'info',
          message: t('trash.restore_success', {
            code: restoreCaseTarget.caseCode,
            defaultValue: `Đã khôi phục ca bệnh ${restoreCaseTarget.caseCode}`,
          }),
        });
      }
      setRestoreCaseTarget(null);
    } catch (err) {
      console.warn('[TrashScreen] Lỗi khôi phục ca:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể khôi phục ca bệnh.'),
      });
      setRestoreCaseTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmHardDeleteCase = async () => {
    if (!hardDeleteCaseTarget) return;
    setIsProcessing(true);
    setFeedback(null);
    try {
      const ok = await CaseRepository.hardDeleteCase(ownerId, hardDeleteCaseTarget.id);
      if (!ok) {
        setFeedback({
          type: 'error',
          message: t('trash.action_failed', 'Không thể xóa vĩnh viễn ca bệnh.'),
        });
      } else {
        setFeedback({
          type: 'info',
          message: t('trash.hard_delete_success', {
            code: hardDeleteCaseTarget.caseCode,
            defaultValue: `Đã xóa vĩnh viễn ca bệnh ${hardDeleteCaseTarget.caseCode}`,
          }),
        });
      }
      setHardDeleteCaseTarget(null);
    } catch (err) {
      console.warn('[TrashScreen] Lỗi xóa vĩnh viễn ca:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể xóa vĩnh viễn ca bệnh.'),
      });
      setHardDeleteCaseTarget(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmEmptyTrash = async () => {
    setShowEmptyTrashConfirm(false);
    setIsProcessing(true);
    setFeedback(null);
    try {
      if (activeTab === 'patients') {
        const res = await PatientRepository.emptyPatientTrash(ownerId);
        if (res.failedIds.length > 0) {
          setFeedback({
            type: 'error',
            message: t('trash.action_failed', 'Một số bệnh nhân không thể xóa vĩnh viễn.'),
          });
        } else {
          setFeedback({
            type: 'info',
            message: t('trash.empty_trash_success', {
              count: res.patientsCount,
              defaultValue: `Đã dọn sạch thùng rác (xóa ${res.patientsCount} hồ sơ)`,
            }),
          });
        }
      } else {
        const res = await CaseRepository.emptyTrash(ownerId);
        if (res.failedIds.length > 0) {
          setFeedback({
            type: 'error',
            message: t('trash.action_failed', 'Một số ca bệnh không thể xóa vĩnh viễn.'),
          });
        } else {
          setFeedback({
            type: 'info',
            message: t('trash.empty_trash_success', {
              count: res.casesCount,
              defaultValue: `Đã dọn sạch thùng rác (xóa ${res.casesCount} ca bệnh)`,
            }),
          });
        }
      }
      setIsSelecting(false);
      setSelectedIds(new Set());
    } catch (err) {
      console.warn('[TrashScreen] Lỗi dọn thùng rác:', err);
      setFeedback({
        type: 'error',
        message: t('trash.action_failed', 'Không thể dọn sạch thùng rác.'),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg.app }]}>
      <TopBar
        title={t('trash.title', 'Thùng rác')}
        type="stack"
        onBackPress={onBack}
        rightActions={
          activeItemsCount > 0 ? (
            <IconButton
              name="trash"
              accessibilityLabel={t('trash.empty_trash_btn', 'Dọn sạch tất cả')}
              onPress={() => setShowEmptyTrashConfirm(true)}
            />
          ) : undefined
        }
      />

      <View style={[styles.headerControls, { paddingHorizontal: spacing.md }]}>
        <Segmented<TrashTabKey>
          items={[
            {
              key: 'patients',
              label: t('trash.tab_patients', {
                count: patients.length,
                defaultValue: `Bệnh nhân (${patients.length})`,
              }),
            },
            {
              key: 'cases',
              label: t('trash.tab_cases', {
                count: cases.length,
                defaultValue: `Ca bệnh (${cases.length})`,
              }),
            },
          ]}
          selectedKey={activeTab}
          onSelect={handleSwitchTab}
          style={{ marginTop: spacing.xs }}
        />

        <Banner
          type="info"
          title={t('trash.title', 'Thùng rác')}
          body={t(
            'trash.banner_body_v2',
            'Hồ sơ trong thùng rác được phân nhóm theo Bệnh nhân và Ca bệnh. Khôi phục bệnh nhân sẽ khôi phục nhất quán các ca bệnh liên quan; xóa vĩnh viễn sẽ giải phóng ảnh CT, Grad-CAM, PDF và đồng bộ xóa lên đám mây.',
          )}
          style={{ marginTop: spacing.xs }}
        />

        {feedback && (
          <Banner
            type={feedback.type}
            title={
              feedback.type === 'info' ? t('common.saved', 'Thành công') : t('common.error', 'Lỗi')
            }
            body={feedback.message}
            style={{ marginTop: spacing.xs }}
          />
        )}

        {activeItemsCount > 0 && (
          <SearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              activeTab === 'patients'
                ? t(
                    'trash.search_patients_placeholder',
                    'Tìm bệnh nhân theo mã, họ tên, số điện thoại',
                  )
                : t(
                    'trash.search_cases_placeholder',
                    'Tìm ca bệnh theo mã ca, tên hoặc mã bệnh nhân',
                  )
            }
            onClear={() => setSearchQuery('')}
            style={{ marginTop: spacing.xs }}
          />
        )}

        {activeFilteredIds.length > 0 && (
          <View style={[styles.selectionBar, { marginTop: spacing.xs }]}>
            {isSelecting ? (
              <>
                <Checkbox
                  checked={allVisibleSelected}
                  onValueChange={handleToggleSelectAll}
                  label={t('trash.select_all', 'Chọn tất cả')}
                />
                <View style={styles.selectionActions}>
                  <Button
                    label={t('trash.cancel_select', 'Hủy chọn')}
                    variant="tertiary"
                    size="M"
                    onPress={() => {
                      setIsSelecting(false);
                      setSelectedIds(new Set());
                    }}
                  />
                  <Button
                    label={t('trash.restore_selected_btn', {
                      count: selectedIds.size,
                      defaultValue: `Khôi phục đã chọn (${selectedIds.size})`,
                    })}
                    variant="primary"
                    size="M"
                    disabled={isProcessing || selectedIds.size === 0}
                    onPress={handleBatchRestore}
                  />
                </View>
              </>
            ) : (
              <View style={styles.toolbarRight}>
                <Button
                  label={t('trash.select_multiple', 'Chọn nhiều')}
                  variant="secondary"
                  size="M"
                  onPress={() => setIsSelecting(true)}
                />
                <Button
                  label={t('trash.empty_trash_btn', 'Dọn sạch tất cả')}
                  variant="tertiary"
                  size="M"
                  disabled={isProcessing}
                  onPress={() => setShowEmptyTrashConfirm(true)}
                />
              </View>
            )}
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={[styles.listContainer, { padding: spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'patients' ? (
          patients.length === 0 ? (
            <EmptyState
              title={t('trash.empty_patients_title', 'Không có bệnh nhân trong thùng rác')}
              body={t(
                'trash.empty_patients_body',
                'Hiện không có hồ sơ bệnh nhân nào đang chờ trong thùng rác.',
              )}
              type="noData"
              actionLabel={t('common.back', 'Quay lại')}
              onActionPress={onBack}
            />
          ) : filteredPatients.length === 0 ? (
            <EmptyState
              title={t('trash.empty_patients_title', 'Không tìm thấy bệnh nhân')}
              body={t('trash.no_patient_result', 'Không tìm thấy bệnh nhân phù hợp với từ khóa.')}
              type="noResult"
              actionLabel={t('ui.xoa_bo_loc', 'Xóa bộ lọc')}
              onActionPress={() => setSearchQuery('')}
            />
          ) : (
            filteredPatients.map((patient) => {
              const relatedTrashedCount = trashedCaseCountByPatient.get(patient.id) || 0;
              return (
                <View
                  key={patient.id}
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: colors.bg.surface,
                      borderColor: selectedIds.has(patient.id)
                        ? colors.brand.primary
                        : colors.border.default,
                      borderRadius: radius.md,
                      padding: spacing.md,
                      marginBottom: spacing.sm,
                    },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    {isSelecting && (
                      <Checkbox
                        checked={selectedIds.has(patient.id)}
                        onValueChange={(checked) => toggleSelectItem(patient.id, checked)}
                        accessibilityLabel={patient.fullName}
                        style={{ marginRight: spacing.xs }}
                      />
                    )}
                    <View style={{ flex: 1 }}>
                      <AppText variant="titleS" style={{ color: colors.text.primary }}>
                        {patient.fullName} · {patient.code}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={colors.text.secondary}
                        style={{ marginTop: 2 }}
                      >
                        {patient.gender} · {patient.dob}
                        {patient.phone ? ` · ${patient.phone}` : ''}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={colors.text.secondary}
                        style={{ marginTop: 2 }}
                      >
                        {t('trash.patient_meta_cases', {
                          count: relatedTrashedCount,
                          defaultValue: `${relatedTrashedCount} ca bệnh liên quan trong thùng rác`,
                        })}
                      </AppText>
                      <AppText
                        variant="caption"
                        color={colors.text.tertiary}
                        style={{ marginTop: 2 }}
                      >
                        {t('trash.deleted_at', {
                          time: formatTrashedAt(patient.trashedAt),
                          defaultValue: `Đã xóa lúc: ${formatTrashedAt(patient.trashedAt)}`,
                        })}
                      </AppText>
                    </View>
                    <StatusBadge label={t('common.deleted', 'Đã xóa')} tone="danger" icon="trash" />
                  </View>

                  {!isSelecting && (
                    <View style={[styles.cardActions, { marginTop: spacing.sm }]}>
                      <Button
                        label={t('trash.restore_btn', 'Khôi phục')}
                        variant="secondary"
                        size="M"
                        disabled={isProcessing}
                        onPress={() => setRestorePatientTarget(patient)}
                        style={{ flex: 1, marginRight: spacing.xs }}
                      />
                      <Button
                        label={t('trash.hard_delete_btn', 'Xóa vĩnh viễn')}
                        variant="tertiary"
                        size="M"
                        disabled={isProcessing}
                        onPress={() => setHardDeletePatientTarget(patient)}
                        style={{ flex: 1, marginLeft: spacing.xs }}
                      />
                    </View>
                  )}
                </View>
              );
            })
          )
        ) : cases.length === 0 ? (
          <EmptyState
            title={t('trash.empty_cases_title', 'Không có ca bệnh trong thùng rác')}
            body={t(
              'trash.empty_cases_body',
              'Hiện không có ca bệnh nào đang chờ trong thùng rác.',
            )}
            type="noData"
            actionLabel={t('trash.empty_action', 'Quay lại danh sách ca')}
            onActionPress={onBack}
          />
        ) : filteredCases.length === 0 ? (
          <EmptyState
            title={t('ui.khong_tim_thay_ca_benh', 'Không tìm thấy ca bệnh')}
            body={t(
              'ui.khong_co_ca_benh_nao_khop',
              'Không có ca bệnh nào khớp với từ khóa tìm kiếm.',
            )}
            type="noResult"
            actionLabel={t('ui.xoa_bo_loc', 'Xóa bộ lọc')}
            onActionPress={() => setSearchQuery('')}
          />
        ) : (
          filteredCases.map((caseItem) => (
            <View
              key={caseItem.id}
              style={[
                styles.itemCard,
                {
                  backgroundColor: colors.bg.surface,
                  borderColor: selectedIds.has(caseItem.id)
                    ? colors.brand.primary
                    : colors.border.default,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginBottom: spacing.sm,
                },
              ]}
            >
              <View style={styles.cardHeader}>
                {isSelecting && (
                  <Checkbox
                    checked={selectedIds.has(caseItem.id)}
                    onValueChange={(checked) => toggleSelectItem(caseItem.id, checked)}
                    accessibilityLabel={caseItem.caseCode}
                    style={{ marginRight: spacing.xs }}
                  />
                )}
                <View style={{ flex: 1 }}>
                  <AppText variant="titleS" style={{ color: colors.text.primary }}>
                    {caseItem.caseCode} · {caseItem.patientName}
                  </AppText>
                  <AppText variant="caption" color={colors.text.secondary} style={{ marginTop: 2 }}>
                    {caseItem.patientCode} · {t('common.capture_prefix', 'Chụp')}:{' '}
                    {caseItem.captureDate} · {caseItem.imageCount} {t('common.image_unit', 'ảnh')}
                  </AppText>
                  <AppText variant="caption" color={colors.text.tertiary} style={{ marginTop: 2 }}>
                    {t('trash.deleted_at', {
                      time: formatTrashedAt(caseItem.trashedAt),
                      defaultValue: `Đã xóa lúc: ${formatTrashedAt(caseItem.trashedAt)}`,
                    })}
                  </AppText>
                </View>
                <StatusBadge label={t('common.deleted', 'Đã xóa')} tone="danger" icon="trash" />
              </View>

              {!isSelecting && (
                <View style={[styles.cardActions, { marginTop: spacing.sm }]}>
                  <Button
                    label={t('trash.restore_btn', 'Khôi phục')}
                    variant="secondary"
                    size="M"
                    disabled={isProcessing}
                    onPress={() => setRestoreCaseTarget(caseItem)}
                    style={{ flex: 1, marginRight: spacing.xs }}
                  />
                  <Button
                    label={t('trash.hard_delete_btn', 'Xóa vĩnh viễn')}
                    variant="tertiary"
                    size="M"
                    disabled={isProcessing}
                    onPress={() => setHardDeleteCaseTarget(caseItem)}
                    style={{ flex: 1, marginLeft: spacing.xs }}
                  />
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Dialog khôi phục bệnh nhân */}
      <Dialog
        visible={Boolean(restorePatientTarget)}
        type="default"
        title={t('trash.restore_patient_title', 'Khôi phục bệnh nhân')}
        body={t('trash.restore_patient_confirm_body', {
          name: restorePatientTarget?.fullName || '',
          code: restorePatientTarget?.code || '',
          defaultValue: `Khôi phục bệnh nhân ${restorePatientTarget?.fullName} (${restorePatientTarget?.code}) cùng các ca bệnh liên quan đang trong thùng rác về danh sách hoạt động?`,
        })}
        confirmLabel={t('trash.restore_btn', 'Khôi phục')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmRestorePatient}
        onCancel={() => setRestorePatientTarget(null)}
      />

      {/* Dialog xóa vĩnh viễn bệnh nhân */}
      <Dialog
        visible={Boolean(hardDeletePatientTarget)}
        type="destructive"
        title={t('trash.hard_delete_patient_title', 'Xóa vĩnh viễn bệnh nhân?')}
        body={t('trash.hard_delete_patient_confirm_body', {
          name: hardDeletePatientTarget?.fullName || '',
          code: hardDeletePatientTarget?.code || '',
          defaultValue: `Bệnh nhân ${hardDeletePatientTarget?.fullName} (${hardDeletePatientTarget?.code}) cùng TOÀN BỘ ca bệnh, ảnh CT, Grad-CAM, ghi chú và báo cáo PDF liên quan sẽ bị xóa vĩnh viễn khỏi thiết bị và đồng bộ xóa khỏi đám mây. Thao tác này KHÔNG thể hoàn tác.`,
        })}
        confirmLabel={t('trash.hard_delete_btn', 'Xóa vĩnh viễn')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmHardDeletePatient}
        onCancel={() => setHardDeletePatientTarget(null)}
      />

      {/* Dialog khôi phục ca bệnh */}
      <Dialog
        visible={Boolean(restoreCaseTarget)}
        type="default"
        title={t('trash.restore_case_title', 'Khôi phục ca bệnh')}
        body={t('trash.restore_case_confirm_body', {
          code: restoreCaseTarget?.caseCode || '',
          defaultValue: `Khôi phục ca bệnh ${restoreCaseTarget?.caseCode} về danh sách hoạt động?`,
        })}
        confirmLabel={t('trash.restore_btn', 'Khôi phục')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmRestoreCase}
        onCancel={() => setRestoreCaseTarget(null)}
      />

      {/* Dialog xóa vĩnh viễn ca bệnh */}
      <Dialog
        visible={Boolean(hardDeleteCaseTarget)}
        type="destructive"
        title={t('trash.hard_delete_case_title', 'Xóa vĩnh viễn ca bệnh?')}
        body={t('trash.hard_delete_case_confirm_body', {
          code: hardDeleteCaseTarget?.caseCode || '',
          defaultValue: `Ca bệnh ${hardDeleteCaseTarget?.caseCode} cùng toàn bộ ảnh lát cắt và báo cáo PDF liên quan sẽ bị xóa vĩnh viễn khỏi thiết bị. Thao tác này KHÔNG thể hoàn tác. Bạn có chắc chắn muốn xóa?`,
        })}
        confirmLabel={t('trash.hard_delete_btn', 'Xóa vĩnh viễn')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmHardDeleteCase}
        onCancel={() => setHardDeleteCaseTarget(null)}
      />

      {/* Dialog dọn sạch nhóm hiện tại */}
      <Dialog
        visible={showEmptyTrashConfirm}
        type="destructive"
        title={
          activeTab === 'patients'
            ? t('trash.empty_patients_trash_title', 'Dọn sạch thùng rác bệnh nhân?')
            : t('trash.empty_cases_trash_title', 'Dọn sạch thùng rác ca bệnh?')
        }
        body={
          activeTab === 'patients'
            ? t('trash.empty_patients_trash_confirm_body', {
                count: patients.length,
                defaultValue: `Toàn bộ ${patients.length} bệnh nhân trong thùng rác và mọi ca bệnh, ảnh CT, Grad-CAM, PDF liên quan sẽ bị xóa vĩnh viễn. Thao tác này KHÔNG thể hoàn tác.`,
              })
            : t('trash.empty_cases_trash_confirm_body', {
                count: cases.length,
                defaultValue: `Toàn bộ ${cases.length} ca bệnh trong thùng rác cùng ảnh CT, Grad-CAM và báo cáo PDF đính kèm sẽ bị xóa vĩnh viễn. Thao tác này KHÔNG thể hoàn tác.`,
              })
        }
        confirmLabel={t('trash.empty_trash_btn', 'Dọn sạch tất cả')}
        cancelLabel={t('common.cancel', 'Hủy')}
        onConfirm={handleConfirmEmptyTrash}
        onCancel={() => setShowEmptyTrashConfirm(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerControls: {
    paddingBottom: 4,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolbarRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  listContainer: {
    paddingBottom: 32,
  },
  itemCard: {
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
