import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import type { ThemePreference } from '../ui/theme/types';

const STORAGE_KEY_THEME = '@lungct/theme_preference';
const STORAGE_KEY_LANG = '@lungct/language_preference';
const STORAGE_KEY_CLOUD_BACKUP_PREFIX = '@lungct/cloud_backup_pref_';

export const VALID_THEME_PREFERENCES: ThemePreference[] = ['system', 'light', 'dark'];
export const VALID_LANGUAGES: ('vi' | 'en')[] = ['vi', 'en'];

type CloudBackupListener = (ownerId: string, pref: CloudBackupPreference) => void;
const cloudBackupListeners = new Set<CloudBackupListener>();

export function subscribeCloudBackupPreference(listener: CloudBackupListener): () => void {
  cloudBackupListeners.add(listener);
  return () => {
    cloudBackupListeners.delete(listener);
  };
}

export interface CloudBackupPreference {
  /** Công tắc "Sao lưu ảnh CT và phiếu PDF" theo từng tài khoản */
  enabled: boolean;
  /** Mặc định chỉ tải lên khi có Wi-Fi */
  wifiOnly: boolean;
  updatedAt: string;
}

export function getDefaultCloudBackupPreference(): CloudBackupPreference {
  return {
    enabled: false,
    wifiOnly: true,
    updatedAt: '',
  };
}

/**
 * Đọc tùy chọn sao lưu ảnh CT & PDF lên Cloud Storage riêng theo từng tài khoản bác sĩ.
 */
export async function loadCloudBackupPreference(ownerId: string): Promise<CloudBackupPreference> {
  if (!ownerId) return getDefaultCloudBackupPreference();
  try {
    const raw = await AsyncStorage.getItem(`${STORAGE_KEY_CLOUD_BACKUP_PREFIX}${ownerId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudBackupPreference>;
      return {
        enabled: Boolean(parsed.enabled),
        wifiOnly: parsed.wifiOnly !== false,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      };
    }
  } catch (err) {
    console.warn('[Storage] Lỗi đọc tùy chọn sao lưu Cloud Storage:', err);
  }
  return getDefaultCloudBackupPreference();
}

/**
 * Lưu tùy chọn sao lưu ảnh CT & PDF lên Cloud Storage cho một tài khoản cụ thể.
 */
export async function saveCloudBackupPreference(
  ownerId: string,
  pref: Partial<CloudBackupPreference>,
): Promise<CloudBackupPreference> {
  const current = await loadCloudBackupPreference(ownerId);
  const next: CloudBackupPreference = {
    enabled: pref.enabled !== undefined ? Boolean(pref.enabled) : current.enabled,
    wifiOnly: pref.wifiOnly !== undefined ? Boolean(pref.wifiOnly) : current.wifiOnly,
    updatedAt: new Date().toISOString(),
  };
  if (ownerId) {
    try {
      await AsyncStorage.setItem(
        `${STORAGE_KEY_CLOUD_BACKUP_PREFIX}${ownerId}`,
        JSON.stringify(next),
      );
    } catch (err) {
      console.warn('[Storage] Lỗi lưu tùy chọn sao lưu Cloud Storage:', err);
    }
    cloudBackupListeners.forEach((cb) => {
      try {
        cb(ownerId, next);
      } catch {
        // Bỏ qua lỗi listener đơn lẻ
      }
    });
  }
  return next;
}

export interface CloudBackupUploadGate {
  allowed: boolean;
  reason?: 'disabled' | 'wifi_required';
  preference: CloudBackupPreference;
}

/**
 * Kiểm tra bác sĩ đã bật sao lưu Cloud Storage và mạng hiện tại có đáp ứng điều kiện Wi-Fi hay không.
 */
export async function checkCloudMediaUploadAllowed(
  ownerId: string,
): Promise<CloudBackupUploadGate> {
  const preference = await loadCloudBackupPreference(ownerId);
  if (!preference.enabled) {
    return { allowed: false, reason: 'disabled', preference };
  }
  if (preference.wifiOnly) {
    try {
      if (typeof Network?.getNetworkStateAsync === 'function') {
        const netState = await Network.getNetworkStateAsync();
        const isWifi =
          netState?.type === Network.NetworkStateType?.WIFI ||
          String(netState?.type || '').toUpperCase() === 'WIFI';
        if (!isWifi) {
          return { allowed: false, reason: 'wifi_required', preference };
        }
      }
    } catch {
      // Nếu không đọc được trạng thái mạng ở môi trường test, bỏ qua lọc Wi-Fi
    }
  }
  return { allowed: true, preference };
}

/**
 * Tải cài đặt theme đã lưu từ AsyncStorage.
 * Nếu không tồn tại hoặc dữ liệu lưu không hợp lệ, trả về mặc định 'system'.
 */
export async function loadStoredThemePreference(): Promise<ThemePreference> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_THEME);
    if (raw && (VALID_THEME_PREFERENCES as string[]).includes(raw)) {
      return raw as ThemePreference;
    }
  } catch (err) {
    // Không ném lỗi ra UI, sử dụng giá trị mặc định an toàn
    console.warn('[Storage] Lỗi khi đọc theme_preference, dùng mặc định system:', err);
  }
  return 'system';
}

/**
 * Lưu cài đặt theme vào AsyncStorage.
 */
export async function saveStoredThemePreference(pref: ThemePreference): Promise<void> {
  try {
    if ((VALID_THEME_PREFERENCES as string[]).includes(pref)) {
      await AsyncStorage.setItem(STORAGE_KEY_THEME, pref);
    }
  } catch (err) {
    console.warn('[Storage] Lỗi khi lưu theme_preference:', err);
  }
}

/**
 * Tải cài đặt ngôn ngữ đã lưu từ AsyncStorage.
 * Nếu không tồn tại hoặc không hợp lệ, trả về null (để dùng theo máy).
 */
export async function loadStoredLanguagePreference(): Promise<'vi' | 'en' | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_LANG);
    if (raw && (VALID_LANGUAGES as string[]).includes(raw)) {
      return raw as 'vi' | 'en';
    }
  } catch (err) {
    console.warn('[Storage] Lỗi khi đọc language_preference:', err);
  }
  return null;
}

/**
 * Lưu cài đặt ngôn ngữ vào AsyncStorage.
 */
export async function saveStoredLanguagePreference(lang: 'vi' | 'en'): Promise<void> {
  try {
    if ((VALID_LANGUAGES as string[]).includes(lang)) {
      await AsyncStorage.setItem(STORAGE_KEY_LANG, lang);
    }
  } catch (err) {
    console.warn('[Storage] Lỗi khi lưu language_preference:', err);
  }
}
