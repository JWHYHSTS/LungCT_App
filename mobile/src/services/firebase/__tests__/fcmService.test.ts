import { NativeModules, Platform } from 'react-native';
import { setDoc } from 'firebase/firestore';
import { initializeFcmForUser, notifyLocalSystem } from '../fcmService';

jest.mock('../firebaseConfig', () => ({
  firestore: {},
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => ({ path: 'users/doc-123' })),
  setDoc: jest.fn(() => Promise.resolve()),
}));

describe('fcmService (FCM-01)', () => {
  const originalPlatform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    NativeModules.LungCtNotificationsModule = {
      requestNotificationPermission: jest.fn(() => Promise.resolve('granted')),
      getFcmToken: jest.fn(() => Promise.resolve('fcm_test_token_abc123')),
      showLocalNotification: jest.fn(() => Promise.resolve(true)),
      addListener: jest.fn(),
      removeListeners: jest.fn(),
    };
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalPlatform, configurable: true });
    delete NativeModules.LungCtNotificationsModule;
  });

  it('xin quyen, lay FCM token that va luu vao Firestore thanh cong', async () => {
    const res = await initializeFcmForUser('doc-123');
    expect(res.supported).toBe(true);
    expect(res.permissionStatus).toBe('granted');
    expect(res.token).toBe('fcm_test_token_abc123');
    expect(res.syncedToFirestore).toBe(true);
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  it('hien thi thong bao he thong Android qua Native module', async () => {
    const ok = await notifyLocalSystem('Đồng bộ hoàn tất', 'Đã đồng bộ 2 ca bệnh lên Cloud Firestore.');
    expect(ok).toBe(true);
    expect(NativeModules.LungCtNotificationsModule.showLocalNotification).toHaveBeenCalledWith(
      'Đồng bộ hoàn tất',
      'Đã đồng bộ 2 ca bệnh lên Cloud Firestore.',
      'lungct_clinical_alerts',
    );
  });

  it('xu ly an toan khong loi khi thieu native module', async () => {
    delete NativeModules.LungCtNotificationsModule;
    const res = await initializeFcmForUser('doc-123');
    expect(res.supported).toBe(false);
    expect(res.token).toBeNull();
    const ok = await notifyLocalSystem('Test', 'Body');
    expect(ok).toBe(false);
  });
});
