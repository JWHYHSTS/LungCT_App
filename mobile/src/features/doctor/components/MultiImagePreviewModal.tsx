import React from 'react';
import { Image, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../ui/theme';
import { AppText, Banner, Button, Checkbox, StatusBadge, TopBar } from '../../../ui/components';
import type { InvalidPickedImageItem } from '../../../services/ai/onDevicePipeline';
import type { AnnotatedMultiPickItem } from '../../../services/ai/batchAnalysisQueue';

export interface MultiImagePreviewModalProps {
  visible: boolean;
  items: AnnotatedMultiPickItem[];
  invalidItems: InvalidPickedImageItem[];
  isSaving: boolean;
  onToggleItem: (index: number) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Modal xem trước nhiều ảnh CT đã chọn từ thư viện trước khi thêm vào ca bệnh:
 * - Hiển thị ảnh thu nhỏ, tên tệp, kích thước pixel, dung lượng và cảnh báo trùng lặp (SHA-256).
 * - Hiển thị rõ danh sách tệp không hợp lệ bị từ chối kèm lý do.
 * - Cho phép bỏ chọn từng ảnh trước khi xác nhận thêm hàng loạt.
 */
export const MultiImagePreviewModal: React.FC<MultiImagePreviewModalProps> = ({
  visible,
  items,
  invalidItems,
  isSaving,
  onToggleItem,
  onCancel,
  onConfirm,
}) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { colors, spacing, radius } = theme;

  const selectedCount = items.filter((it) => it.selected).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={[styles.container, { backgroundColor: colors.bg.app }]}>
        <TopBar
          title={t('multi_image.preview_title', 'Xem trước ảnh CT đã chọn')}
          type="stack"
          onBackPress={onCancel}
        />

        <ScrollView
          contentContainerStyle={[styles.content, { padding: spacing.md }]}
          showsVerticalScrollIndicator={false}
        >
          {invalidItems.length > 0 && (
            <Banner
              type="warning"
              title={t('multi_image.invalid_banner_title', {
                count: invalidItems.length,
                defaultValue: `${invalidItems.length} tệp không hợp lệ đã bị loại bỏ`,
              })}
              body={invalidItems.map((inv) => `• ${inv.name}: ${inv.reason}`).join('\n')}
              style={{ marginBottom: spacing.md }}
            />
          )}

          <AppText
            variant="bodyS"
            color={colors.text.secondary}
            style={{ marginBottom: spacing.sm }}
          >
            {t('multi_image.preview_hint', {
              selected: selectedCount,
              total: items.length,
              defaultValue: `Đã chọn ${selectedCount}/${items.length} ảnh hợp lệ. Chạm vào từng ảnh để bỏ chọn hoặc chọn lại trước khi thêm vào ca bệnh.`,
            })}
          </AppText>

          {items.map((item, idx) => (
            <TouchableOpacity
              key={`${item.filePath}_${idx}`}
              activeOpacity={0.85}
              onPress={() => onToggleItem(idx)}
              style={[
                styles.itemCard,
                {
                  backgroundColor: colors.bg.surface,
                  borderColor: item.selected ? colors.brand.primary : colors.border.default,
                  borderRadius: radius.md,
                  padding: spacing.sm,
                  marginBottom: spacing.xs,
                },
              ]}
            >
              <Image source={{ uri: item.uri }} style={styles.thumb} resizeMode="cover" />
              <View style={styles.itemInfo}>
                <AppText variant="labelM" numberOfLines={1} style={{ color: colors.text.primary }}>
                  {item.name}
                </AppText>
                <AppText variant="caption" color={colors.text.secondary} style={{ marginTop: 2 }}>
                  {item.width}×{item.height} px · {formatFileSize(item.size)} ·{' '}
                  {item.mimeType === 'image/png' ? 'PNG' : 'JPEG'}
                </AppText>
                {item.duplicateReason ? (
                  <View style={{ marginTop: 4, alignSelf: 'flex-start' }}>
                    <StatusBadge label={item.duplicateReason} tone="warning" icon="warning" />
                  </View>
                ) : null}
              </View>
              <Checkbox checked={item.selected} onValueChange={() => onToggleItem(idx)} label="" />
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.bg.surface,
              borderTopColor: colors.border.default,
              padding: spacing.md,
            },
          ]}
        >
          <Button
            label={t('common.cancel', 'Hủy')}
            variant="secondary"
            disabled={isSaving}
            onPress={onCancel}
            style={{ flex: 1, marginRight: spacing.xs }}
          />
          <Button
            label={
              isSaving
                ? t('multi_image.adding_btn', 'Đang thêm...')
                : t('multi_image.confirm_add_btn', {
                    count: selectedCount,
                    defaultValue: `Thêm ${selectedCount} ảnh`,
                  })
            }
            variant="primary"
            loading={isSaving}
            disabled={isSaving || selectedCount === 0}
            onPress={onConfirm}
            style={{ flex: 1, marginLeft: spacing.xs }}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 24,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#111',
  },
  itemInfo: {
    flex: 1,
    marginHorizontal: 10,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
});
