import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { firestore } from './firebaseConfig';

export interface FcmIncomingPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
  receivedAt?: number;
}

export interface FcmRegistrationResult {
  supported: boolean;
  permissionStatus: 'granted' | 'denied' | 'undetermined' | 'unsupported';
  token: string | null;
  syncedToFirestore: boolean;
}

interface NativeNotificationsBridge {
  requestNotificationPermission: () => Promise<'granted' | 'denied' | 'undetermined'>;
  getFcmToken: () => Promise<string>;
  showLocalNotification: (title: string, body: string, channelId?: string | null) => Promise<boolean>;
  addListener?: (eventName: string) => void;
  removeListeners?: (count: number) => void;
}

function getNativeNotifications(): NativeNotificationsBridge | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  const mod = NativeModules?.LungCtNotificationsModule as NativeNotificationsBridge | undefined;
  return mod && typeof mod.getFcmToken === 'function' ? mod : null;
}

/**
 * Yêu cầu quyền thông báo (Android 13+), lấy FCM Device Token thật trên thiết bị
 * và lưu vào hồ sơ người dùng trên Cloud Firestore (`users/{userId}`).
 * Hoạt động hoàn toàn miễn phí trên gói Firebase Spark.
 */
export async function initializeFcmForUser(userId: string): Promise<FcmRegistrationResult> {
  const nativeMod = getNativeNotifications();
  if (!nativeMod || !userId) {
    return {
      supported: false,
      permissionStatus: 'unsupported',
      token: null,
      syncedToFirestore: false,
    };
  }

  let permissionStatus: 'granted' | 'denied' | 'undetermined' = 'undetermined';
  try {
    permissionStatus = await nativeMod.requestNotificationPermission();
  } catch {
    permissionStatus = 'undetermined';
  }

  let token: string | null = null;
  try {
    const rawToken = await nativeMod.getFcmToken();
    if (rawToken && rawToken.trim().length > 0) {
      token = rawToken.trim();
    }
  } catch {
    token = null;
  }

  let syncedToFirestore = false;
  if (token) {
    try {
      const userRef = doc(firestore, 'users', userId);
      await setDoc(
        userRef,
        {
          fcmToken: token,
          fcmPlatform: 'android',
          fcmUpdatedAt: new Date().toISOString(),
        },
        { merge: true },
      );
      syncedToFirestore = true;
    } catch {
      syncedToFirestore = false;
    }
  }

  return {
    supported: true,
    permissionStatus,
    token,
    syncedToFirestore,
  };
}

/**
 * Hiển thị thông báo hệ thống Android thật (qua kênh `lungct_clinical_alerts`).
 * Dùng cho các sự kiện nghiệp vụ thời gian thực (hoàn tất đồng bộ Outbox, thay đổi trạng thái tài khoản).
 */
export async function notifyLocalSystem(title: string, body: string): Promise<boolean> {
  const nativeMod = getNativeNotifications();
  if (!nativeMod || typeof nativeMod.showLocalNotification !== 'function') {
    return false;
  }
  try {
    return await nativeMod.showLocalNotification(title, body, 'lungct_clinical_alerts');
  } catch {
    return false;
  }
}

/**
 * Đăng ký lắng nghe thông báo FCM đến khi ứng dụng đang mở (Foreground)
 * và tự động cập nhật lại token nếu Firebase làm mới khóa thiết bị.
 */
export function subscribeFcmEvents(
  userId: string,
  onMessage?: (payload: FcmIncomingPayload) => void,
): () => void {
  const nativeMod = getNativeNotifications();
  if (!nativeMod) {
    return () => {};
  }

  try {
    const emitter = new NativeEventEmitter(NativeModules.LungCtNotificationsModule);
    const msgSub = emitter.addListener('LungCtFcmMessage', (rawPayload) => {
      onMessage?.(rawPayload as FcmIncomingPayload);
    });
    const tokenSub = emitter.addListener('LungCtFcmTokenRefresh', (rawEvt) => {
      const evt = rawEvt as { token?: string } | undefined;
      if (evt?.token && userId) {
        setDoc(
          doc(firestore, 'users', userId),
          {
            fcmToken: evt.token,
            fcmPlatform: 'android',
            fcmUpdatedAt: new Date().toISOString(),
          },
          { merge: true },
        ).catch(() => {
          // Bỏ qua nếu thiết bị đang ngoại tuyến; sẽ tự đồng bộ lại ở lần mở trực tuyến kế tiếp
        });
      }
    });

    return () => {
      msgSub.remove();
      tokenSub.remove();
    };
  } catch {
    return () => {};
  }
}
