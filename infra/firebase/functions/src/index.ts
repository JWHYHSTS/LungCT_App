import * as admin from 'firebase-admin';
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import * as logger from 'firebase-functions/logger';

if (!admin.apps.length) {
  admin.initializeApp();
}

const REGION = 'asia-southeast1';
const STORAGE_BUCKET_NAME = process.env.LUNGCT_STORAGE_BUCKET || 'lungct1.firebasestorage.app';
const ANDROID_ALERT_CHANNEL_ID = 'lungct_clinical_alerts';

export interface StatusNotificationContent {
  title: string;
  body: string;
  eventType: string;
}

/**
 * Xây dựng nội dung thông báo đẩy FCM khi Quản trị viên thay đổi trạng thái tài khoản bác sĩ.
 * Tuân thủ bảo mật y tế: KHÔNG chứa PII/PHI, mật khẩu hay thông tin bệnh nhân.
 */
export function buildUserStatusNotification(
  beforeStatus: string | undefined,
  afterStatus: string | undefined,
  lockReason?: string,
): StatusNotificationContent | null {
  if (!afterStatus || beforeStatus === afterStatus) return null;

  if (afterStatus === 'active' && beforeStatus === 'pending') {
    return {
      title: 'Tài khoản LungCT đã được phê duyệt',
      body: 'Quản trị viên đã kích hoạt tài khoản bác sĩ của bạn. Bạn có thể đăng nhập và sử dụng đầy đủ tính năng.',
      eventType: 'ACCOUNT_APPROVED',
    };
  }

  if (afterStatus === 'active' && beforeStatus === 'locked') {
    return {
      title: 'Tài khoản LungCT đã được mở khóa',
      body: 'Quyền truy cập tài khoản của bạn đã được khôi phục bởi Quản trị viên.',
      eventType: 'ACCOUNT_UNLOCKED',
    };
  }

  if (afterStatus === 'locked') {
    const cleanReason =
      typeof lockReason === 'string' && lockReason.trim()
        ? ` Lý do: ${lockReason.trim().slice(0, 120)}`
        : '';
    return {
      title: 'Tài khoản LungCT đã bị tạm khóa',
      body: `Quyền truy cập của bạn đã bị tạm khóa bởi Quản trị viên.${cleanReason}`,
      eventType: 'ACCOUNT_LOCKED',
    };
  }

  return null;
}

/**
 * Gửi thông báo đẩy FCM tới thiết bị Android qua kênh lungct_clinical_alerts.
 * Tự động dọn dẹp token hết hạn nếu FCM trả về registration-token-not-registered.
 */
async function sendPushNotificationToToken(
  token: string,
  payload: StatusNotificationContent,
  userDocRef?: admin.firestore.DocumentReference,
): Promise<boolean> {
  if (!token || typeof token !== 'string' || token.trim().length < 10) {
    return false;
  }

  try {
    await admin.messaging().send({
      token: token.trim(),
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: {
        eventType: payload.eventType,
        sentAt: new Date().toISOString(),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: ANDROID_ALERT_CHANNEL_ID,
          sound: 'default',
        },
      },
    });
    return true;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    logger.warn('[LungCT FCM] Không thể gửi push notification:', { code, eventType: payload.eventType });
    if (
      userDocRef &&
      (code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token')
    ) {
      await userDocRef.set({ fcmToken: null }, { merge: true }).catch(() => {});
    }
    return false;
  }
}

/**
 * Xóa theo lô (batch <= 400) tất cả tài liệu Firestore khớp truy vấn.
 */
async function deleteQueryInBatches(
  db: admin.firestore.Firestore,
  q: admin.firestore.Query,
): Promise<number> {
  let totalDeleted = 0;
  while (true) {
    const snap = await q.limit(400).get();
    if (snap.empty) break;
    const batch = db.batch();
    snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();
    totalDeleted += snap.size;
    if (snap.size < 400) break;
  }
  return totalDeleted;
}

/**
 * TÙY CHỌN B: Tự động gửi Push Notification FCM tới bác sĩ ngay khi Quản trị viên
 * duyệt (pending -> active), khóa (active -> locked) hoặc mở khóa (locked -> active).
 */
export const onUserStatusChangedPushFcm = onDocumentUpdated(
  {
    document: 'users/{userId}',
    region: REGION,
  },
  async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    if (!beforeData || !afterData) return;

    const notification = buildUserStatusNotification(
      beforeData.status as string | undefined,
      afterData.status as string | undefined,
      afterData.lockReason as string | undefined,
    );
    if (!notification) return;

    const fcmToken =
      (typeof afterData.fcmToken === 'string' && afterData.fcmToken) ||
      (typeof beforeData.fcmToken === 'string' && beforeData.fcmToken) ||
      '';
    if (!fcmToken) {
      logger.info('[onUserStatusChangedPushFcm] Bỏ qua vì user chưa có fcmToken:', {
        userId: event.params.userId,
        eventType: notification.eventType,
      });
      return;
    }

    const sent = await sendPushNotificationToToken(fcmToken, notification, event.data?.after.ref);
    logger.info('[onUserStatusChangedPushFcm] Kết quả gửi FCM:', {
      userId: event.params.userId,
      eventType: notification.eventType,
      sent,
    });
  },
);

/**
 * TÙY CHỌN A (Nâng cấp CN2 trên Blaze) + TÙY CHỌN B (FCM):
 * - Khi Quản trị viên chuyển yêu cầu xóa sang `APPROVED_LOCKED`:
 *   1. Xóa vĩnh viễn tài khoản trên Firebase Authentication (bằng quyền Admin SDK phía server).
 *   2. Dọn sạch dữ liệu liên quan của tài khoản trên Cloud Firestore (`/patients`, `/cases`, `/aiFeedback`, `/users/{uid}`).
 *   3. Xóa toàn bộ tệp ảnh CT & báo cáo PDF đã sao lưu trong Firebase Cloud Storage (`doctors/{uid}/`).
 *   4. Gửi thông báo FCM cuối cùng (nếu còn token) và chuyển trạng thái yêu cầu sang `COMPLETED_DELETED`.
 * - Khi Quản trị viên chuyển yêu cầu xóa sang `REJECTED`:
 *   Gửi thông báo đẩy FCM báo kết quả từ chối cho bác sĩ.
 */
export const onAccountDeletionRequestUpdated = onDocumentUpdated(
  {
    document: 'accountDeletionRequests/{requestId}',
    region: REGION,
  },
  async (event) => {
    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();
    if (!beforeData || !afterData) return;

    const beforeStatus = String(beforeData.status || '');
    const afterStatus = String(afterData.status || '');
    if (beforeStatus === afterStatus) return;

    const uid = String(afterData.uid || '').trim();
    if (!uid) return;

    const db = admin.firestore();
    const userDocRef = db.collection('users').doc(uid);

    // Trường hợp Admin từ chối yêu cầu xóa -> Gửi thông báo FCM
    if (afterStatus === 'REJECTED') {
      const userSnap = await userDocRef.get();
      const token = String(userSnap.data()?.fcmToken || '');
      if (token) {
        await sendPushNotificationToToken(
          token,
          {
            title: 'Yêu cầu xóa tài khoản bị từ chối',
            body: 'Quản trị viên đã từ chối yêu cầu xóa tài khoản của bạn. Vui lòng mở ứng dụng để xem ghi chú chi tiết.',
            eventType: 'ACCOUNT_DELETION_REJECTED',
          },
          userDocRef,
        );
      }
      return;
    }

    // Trường hợp Admin duyệt yêu cầu xóa -> Thực thi xóa tự động hoàn toàn trên server
    if (afterStatus !== 'APPROVED_LOCKED') return;

    const userSnap = await userDocRef.get();
    const userData = userSnap.data();

    // Bảo vệ an toàn: không tự động xóa tài khoản admin đang hoạt động
    if (userData?.role === 'admin') {
      logger.warn('[onAccountDeletionRequestUpdated] Chặn tự động xóa tài khoản admin:', { uid });
      return;
    }

    const fcmToken = String(userData?.fcmToken || '');
    let authDeleted = false;
    let patientsDeleted = 0;
    let casesDeleted = 0;
    let feedbacksDeleted = 0;
    let storageDeleted = false;

    // 1. Gửi thông báo FCM cuối cùng trước khi xóa hồ sơ
    if (fcmToken) {
      await sendPushNotificationToToken(fcmToken, {
        title: 'Yêu cầu xóa tài khoản đã được duyệt',
        body: 'Hệ thống đang hoàn tất xóa vĩnh viễn tài khoản và dữ liệu đám mây theo yêu cầu của bạn.',
        eventType: 'ACCOUNT_DELETION_APPROVED',
      });
    }

    // 2. Xóa tài khoản đăng nhập trên Firebase Authentication
    try {
      await admin.auth().deleteUser(uid);
      authDeleted = true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found') {
        authDeleted = true;
      } else {
        logger.error('[onAccountDeletionRequestUpdated] Lỗi xóa Firebase Auth user:', { uid, code });
        throw err;
      }
    }

    // 3. Dọn sạch dữ liệu Firestore của tài khoản (patients, cases, aiFeedback, users/{uid})
    patientsDeleted = await deleteQueryInBatches(
      db,
      db.collection('patients').where('doctorId', '==', uid),
    );
    casesDeleted = await deleteQueryInBatches(
      db,
      db.collection('cases').where('doctorId', '==', uid),
    );
    feedbacksDeleted = await deleteQueryInBatches(
      db,
      db.collection('aiFeedback').where('doctorId', '==', uid),
    );
    if (userSnap.exists) {
      await userDocRef.delete();
    }

    // 4. Xóa toàn bộ ảnh CT & báo cáo PDF sao lưu trong Firebase Cloud Storage (doctors/{uid}/)
    try {
      const bucket = admin.storage().bucket(STORAGE_BUCKET_NAME);
      await bucket.deleteFiles({ prefix: `doctors/${uid}/` });
      storageDeleted = true;
    } catch (err: unknown) {
      logger.warn('[onAccountDeletionRequestUpdated] Lỗi xóa tệp Cloud Storage (tiếp tục hoàn tất):', {
        uid,
        message: err instanceof Error ? err.message : String(err),
      });
    }

    // 5. Đánh dấu yêu cầu đã hoàn tất xóa toàn bộ (COMPLETED_DELETED)
    const nowIso = new Date().toISOString();
    await event.data?.after.ref.set(
      {
        status: 'COMPLETED_DELETED',
        completedAt: nowIso,
        updatedAt: nowIso,
        cleanupSummary: {
          authDeleted,
          patientsDeleted,
          casesDeleted,
          feedbacksDeleted,
          storageDeleted,
        },
      },
      { merge: true },
    );

    logger.info('[onAccountDeletionRequestUpdated] Hoàn tất xóa tài khoản tự động:', {
      requestId: event.params.requestId,
      uid,
      authDeleted,
      patientsDeleted,
      casesDeleted,
      feedbacksDeleted,
      storageDeleted,
    });
  },
);
