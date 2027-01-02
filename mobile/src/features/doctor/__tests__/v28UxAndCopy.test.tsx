import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DoctorHomeScreen } from '../screens/DoctorHomeScreen';
import { DoctorProfileScreen } from '../screens/DoctorProfileScreen';
import { SyncCenterModal } from '../components/SyncCenterModal';
import {
  loadCloudBackupPreference,
  saveCloudBackupPreference,
} from '../../../config/settingsStorage';
import * as themeModule from '../../../ui/theme/ThemeProvider';
import * as authModule from '../../auth/context/AuthContext';
import i18n from '../../../i18n';
import vi from '../../../i18n/vi.json';
import en from '../../../i18n/en.json';

function collectElements(node: any, out: any[] = []): any[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((child) => collectElements(child, out));
    return out;
  }
  out.push(node);
  if (node.props?.children) {
    collectElements(node.props.children, out);
  }
  return out;
}

describe('v1.0.28: Bỏ hộp thoại sao lưu, chuyển công tắc vào Trung tâm đồng bộ và rút gọn câu chữ', () => {
  let originalDispatcher: any;
  const mockStore: Record<string, string> = {};

  beforeEach(async () => {
    await i18n.changeLanguage('vi');
    Object.keys(mockStore).forEach((k) => delete mockStore[k]);
    jest.spyOn(AsyncStorage, 'getItem').mockImplementation(async (key) => mockStore[key] ?? null);
    jest.spyOn(AsyncStorage, 'setItem').mockImplementation(async (key, value) => {
      mockStore[key] = value;
    });

    jest.spyOn(themeModule, 'useTheme').mockReturnValue({
      theme: themeModule.buildTheme('light'),
      preference: 'light',
      setPreference: jest.fn(),
    });

    jest.spyOn(authModule, 'useAuth').mockReturnValue({
      user: {
        id: 'doc-v28-001',
        email: 'bs.dang@lungct.vn',
        fullName: 'BS. Dương Hải Đăng',
        role: 'doctor',
        status: 'active',
      },
      isAuthenticated: true,
      isOnline: true,
      setIsOnline: jest.fn(),
      login: jest.fn(),
      logout: jest.fn(),
      registerDoctor: jest.fn(),
      resetPassword: jest.fn().mockResolvedValue(true),
      updateUserProfile: jest.fn().mockResolvedValue({ success: true }),
    });

    const internals = (React as any)
      .__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    if (internals) {
      originalDispatcher = internals.H;
      internals.H = {
        useState: (init: any) => [typeof init === 'function' ? init() : init, jest.fn()],
        useContext: (ctx: any) => ctx?._currentValue,
        useMemo: (fn: any) => fn(),
        useCallback: (fn: any) => fn,
        useEffect: () => {},
        useLayoutEffect: () => {},
        useRef: (init: any) => ({ current: init }),
        useSyncExternalStore: (_subscribe: any, getSnapshot: any) => getSnapshot(),
      };
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
    const internals = (React as any)
      .__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    if (internals && originalDispatcher !== undefined) {
      internals.H = originalDispatcher;
    }
  });

  test('Việc 1: Đăng nhập vào Trang chủ không hiện hộp thoại hỏi sao lưu; tài khoản mới mặc định tắt và tài khoản cũ giữ nguyên lựa chọn', async () => {
    const tree = DoctorHomeScreen({});
    const elements = collectElements(tree);
    const dialogs = elements.filter((el) => el.type?.name === 'Dialog');
    // Chỉ còn 1 Dialog thông báo chung, không có Dialog hỏi bật sao lưu
    expect(dialogs.every((d) => !String(d.props?.title || '').includes('sao lưu'))).toBe(true);

    // Tài khoản mới chưa chọn -> mặc định tắt sao lưu, wifiOnly = true
    const defaultPref = await loadCloudBackupPreference('doc-new');
    expect(defaultPref.enabled).toBe(false);
    expect(defaultPref.wifiOnly).toBe(true);

    // Tài khoản cũ đã bật (kể cả định dạng JSON v1.0.26 có prompted: true) -> giữ nguyên
    mockStore['@lungct/cloud_backup_pref_doc-old-on'] = JSON.stringify({
      prompted: true,
      enabled: true,
      wifiOnly: false,
      updatedAt: '2026-12-29T00:00:00.000Z',
    });
    const oldOn = await loadCloudBackupPreference('doc-old-on');
    expect(oldOn.enabled).toBe(true);
    expect(oldOn.wifiOnly).toBe(false);

    // Tài khoản cũ đã tắt -> giữ nguyên tắt
    await saveCloudBackupPreference('doc-old-off', { enabled: false, wifiOnly: true });
    const oldOff = await loadCloudBackupPreference('doc-old-off');
    expect(oldOff.enabled).toBe(false);
    expect(oldOff.wifiOnly).toBe(true);
  });

  test('Việc 2a: Tab Tôi không còn Toggle sao lưu và hiển thị đúng thứ tự 8 mục ListRow đồng nhất', () => {
    const tree = DoctorProfileScreen({});
    const elements = collectElements(tree);

    // Không còn công tắc Toggle trong tab Tôi
    const toggles = elements.filter((el) => el.type?.name === 'Toggle');
    expect(toggles).toHaveLength(0);

    // Đúng thứ tự 8 mục ListRow
    const rows = elements.filter((el) => el.type?.name === 'ListRow');
    expect(rows.map((r) => r.props.title)).toEqual([
      'Chỉnh sửa thông tin cá nhân',
      'Đổi mật khẩu',
      'Cài đặt',
      'Trung tâm đồng bộ',
      'Thùng rác',
      'Hướng dẫn sử dụng',
      'Thông tin ứng dụng và AI',
      'Yêu cầu xóa tài khoản',
    ]);

    // Mô tả mục Trung tâm đồng bộ phản ánh trạng thái sao lưu
    expect(rows[3].props.subtitle).toBe('Sao lưu ảnh và PDF: Đang tắt');
  });

  test('Việc 2b: Trung tâm đồng bộ hiện khung Sao lưu với Toggle cho bác sĩ và ẩn với quản trị viên', () => {
    const doctorTree = SyncCenterModal({
      visible: true,
      ownerId: 'doc-v28-001',
      isOnline: true,
      onClose: jest.fn(),
    });
    const doctorEls = collectElements(doctorTree);
    const doctorToggles = doctorEls.filter((el) => el.type?.name === 'Toggle');
    // Mặc định tắt -> chỉ hiện 1 Toggle (ẩn hàng Chỉ tải lên khi có Wi-Fi)
    expect(doctorToggles).toHaveLength(1);
    expect(doctorToggles[0].props.accessibilityLabel).toBe('Sao lưu ảnh CT và phiếu PDF');

    // Chuyển sang tài khoản quản trị viên -> ẩn hoàn toàn khung Sao lưu
    jest.spyOn(authModule, 'useAuth').mockReturnValue({
      user: {
        id: 'adm-001',
        email: 'admin@lungct.vn',
        fullName: 'Quản trị viên',
        role: 'admin',
        status: 'active',
      },
      isAuthenticated: true,
      isOnline: true,
      setIsOnline: jest.fn(),
      login: jest.fn(),
      logout: jest.fn(),
      registerDoctor: jest.fn(),
      resetPassword: jest.fn().mockResolvedValue(true),
      updateUserProfile: jest.fn().mockResolvedValue({ success: true }),
    });
    const adminTree = SyncCenterModal({
      visible: true,
      ownerId: 'adm-001',
      isOnline: true,
      onClose: jest.fn(),
    });
    const adminEls = collectElements(adminTree);
    expect(adminEls.filter((el) => el.type?.name === 'Toggle')).toHaveLength(0);
  });

  test('Việc 3: Câu chữ vi.json & en.json đã rút gọn, bỏ mã nội bộ và bỏ chuỗi hộp thoại sao lưu cũ', () => {
    const viStr = JSON.stringify(vi);
    const enStr = JSON.stringify(en);

    // Đã xóa chuỗi hộp thoại sao lưu cũ
    expect((vi.cloud_backup as Record<string, unknown>).consent_title).toBeUndefined();
    expect((en.cloud_backup as Record<string, unknown>).consent_title).toBeUndefined();

    // Không còn mã nội bộ và thuật ngữ kỹ thuật dư thừa
    for (const forbidden of [
      'BR-CASE-02',
      'BR-OWN-03',
      'MSG-10',
      'MSG-11',
      'MSG-14',
      'PDF-01',
      'SQLCipher',
      'Outbox',
      'FCM Token',
      'SHA-256',
      'Cloud Firestore',
      'trong mục Tôi',
      'trong tab Tôi',
      '100%',
    ]) {
      expect(viStr).not.toContain(forbidden);
    }

    // Các câu mẫu bắt buộc khớp chính xác
    expect(vi.doctor_detail.case_completed_read_only_banner).toBe('Ca đã hoàn tất, chỉ xem được.');
    expect(vi.sync.outbox_title).toBe('Đang chờ đồng bộ');
    expect(vi.doctor_detail.ai_error_title).toBe('Không phân tích được ảnh');
    expect(vi.doctor_detail.pdf_success_body).toBe('Đã tạo phiếu {{fileName}} ({{size}}).');
    expect(vi.doctor_detail.trash_confirm_body).toBe(
      'Chuyển bệnh nhân {{name}} ({{code}}) và các ca liên quan vào thùng rác? Bạn có thể khôi phục sau.',
    );

    // Bản tiếng Anh cũng không còn mã nội bộ
    expect(enStr).not.toContain('BR-CASE-02');
    expect(enStr).not.toContain('MSG-10');
    expect(enStr).not.toContain('Outbox');
  });
});
