import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, firestore } from './firebaseConfig';
import { UserProfile } from '../../features/auth/context/AuthContext';
import { AdminAuditLog } from '../../mocks/adminMocks';
import { localStorageService } from '../storage';
import { deletePhysicalFile } from '../storage/fileUtil';

export type AccountDeletionStatus =
  | 'PENDING_REVIEW'
  | 'CANCELLED'
  | 'APPROVED_LOCKED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'COMPLETED_DELETED';

export interface AccountDeletionRequestRecord {
  requestId: string;
  uid: string;
  email: string;
  fullName: string;
  role: 'doctor' | 'admin';
  status: AccountDeletionStatus;
  reason?: string;
  retentionPolicy: string;
  reauthenticatedAt: string;
  requestedAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNote?: string;
  localDataWipedAt?: string;
}

export interface SubmitDeletionResult {
  success: boolean;
  request?: AccountDeletionRequestRecord;
  error?: string;
}

export const MEDICAL_RETENTION_POLICY_SUMMARY =
  'Hồ sơ bệnh nhân, ca bệnh và lịch sử liên quan sẽ được Quản trị viên rà soát theo chính sách lưu giữ hồ sơ y tế trước khi xóa vĩnh viễn. Việc gửi yêu cầu chưa tự động xóa ngay tài khoản Firebase Authentication.';

function formatAuditTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Xác thực lại danh tính người dùng bằng mật khẩu thật trên Firebase Authentication.
 */
export async function reauthenticateCurrentUser(
  password: string,
): Promise<{ success: boolean; error?: string }> {
  const cleanPassword = password.trim();
  if (!cleanPassword) {
    return { success: false, error: 'Vui lòng nhập mật khẩu hiện tại để xác thực lại danh tính.' };
  }

  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.email) {
    return {
      success: false,
      error: 'Phiên xác thực Firebase không còn hiệu lực. Vui lòng đăng xuất và đăng nhập lại.',
    };
  }

  try {
    const credential = EmailAuthProvider.credential(fbUser.email, cleanPassword);
    await reauthenticateWithCredential(fbUser, credential);
    return { success: true };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/invalid-login-credentials'
    ) {
      return { success: false, error: 'Mật khẩu xác thực không chính xác. Vui lòng thử lại.' };
    }
    if (code === 'auth/too-many-requests') {
      return {
        success: false,
        error: 'Bạn đã thử xác thực quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.',
      };
    }
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Xác thực lại danh tính thất bại: ${msg}` };
  }
}

/**
 * Lấy yêu cầu xóa tài khoản mới nhất của chính người dùng đang đăng nhập.
 */
export async function getMyLatestDeletionRequest(
  uid: string,
): Promise<AccountDeletionRequestRecord | null> {
  if (!uid) return null;
  const q = query(collection(firestore, 'accountDeletionRequests'), where('uid', '==', uid));
  const snaps = await getDocs(q);
  const items: AccountDeletionRequestRecord[] = [];
  snaps.forEach((docSnap) => {
    const d = docSnap.data();
    items.push({
      requestId: docSnap.id,
      uid: d.uid || uid,
      email: d.email || '',
      fullName: d.fullName || '',
      role: d.role === 'admin' ? 'admin' : 'doctor',
      status: (d.status as AccountDeletionStatus) || 'PENDING_REVIEW',
      reason: d.reason || undefined,
      retentionPolicy: d.retentionPolicy || MEDICAL_RETENTION_POLICY_SUMMARY,
      reauthenticatedAt: d.reauthenticatedAt || d.requestedAt || '',
      requestedAt: d.requestedAt || '',
      updatedAt: d.updatedAt || d.requestedAt || '',
      reviewedAt: d.reviewedAt || undefined,
      reviewedBy: d.reviewedBy || undefined,
      adminNote: d.adminNote || undefined,
      localDataWipedAt: d.localDataWipedAt || undefined,
    });
  });

  if (items.length === 0) return null;
  items.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  return items[0];
}

/**
 * Gửi yêu cầu xóa tài khoản sau khi đã xác thực lại danh tính thật bằng mật khẩu.
 * Không nhúng Admin SDK; yêu cầu được ghi nhận ở trạng thái PENDING_REVIEW để Quản trị viên xử lý.
 */
export async function submitAccountDeletionRequest(params: {
  user: UserProfile;
  password: string;
  reason?: string;
}): Promise<SubmitDeletionResult> {
  const { user, password, reason } = params;
  if (!user?.id || !user?.email) {
    return { success: false, error: 'Không xác định được thông tin tài khoản hiện tại.' };
  }

  // 1. Bắt buộc xác thực lại danh tính thật bằng Firebase Auth
  const reauth = await reauthenticateCurrentUser(password);
  if (!reauth.success) {
    return { success: false, error: reauth.error };
  }

  try {
    // 2. Chặn trùng lặp nếu đang có yêu cầu chờ duyệt
    const existing = await getMyLatestDeletionRequest(user.id);
    if (existing && existing.status === 'PENDING_REVIEW') {
      return {
        success: false,
        error: 'Bạn đã có một yêu cầu xóa tài khoản đang chờ Quản trị viên xử lý.',
      };
    }

    const nowIso = new Date().toISOString();
    const requestId = `delreq_${user.id}_${Date.now()}`;
    const record: AccountDeletionRequestRecord = {
      requestId,
      uid: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: 'PENDING_REVIEW',
      reason: reason?.trim() || undefined,
      retentionPolicy: MEDICAL_RETENTION_POLICY_SUMMARY,
      reauthenticatedAt: nowIso,
      requestedAt: nowIso,
      updatedAt: nowIso,
    };

    const reqDocRef = doc(firestore, 'accountDeletionRequests', requestId);
    await setDoc(reqDocRef, {
      ...record,
      reason: record.reason ?? null,
    });

    return { success: true, request: record };
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const friendly = rawMsg.includes('Missing or insufficient permissions')
      ? 'Chưa được cấp quyền ghi yêu cầu xóa tài khoản trên Firestore. Vui lòng cập nhật Firestore Security Rules.'
      : `Không thể gửi yêu cầu xóa tài khoản: ${rawMsg}`;
    return { success: false, error: friendly };
  }
}

/**
 * Người dùng tự hủy yêu cầu xóa tài khoản khi yêu cầu vẫn đang ở trạng thái PENDING_REVIEW.
 */
export async function cancelMyDeletionRequest(
  uid: string,
  requestId: string,
): Promise<{ success: boolean; error?: string }> {
  if (!uid || !requestId) {
    return { success: false, error: 'Thiếu thông tin yêu cầu cần hủy.' };
  }

  try {
    const existing = await getMyLatestDeletionRequest(uid);
    if (!existing || existing.requestId !== requestId || existing.uid !== uid) {
      return { success: false, error: 'Không tìm thấy yêu cầu xóa thuộc tài khoản của bạn.' };
    }
    if (existing.status !== 'PENDING_REVIEW') {
      return { success: false, error: 'Chỉ có thể hủy yêu cầu đang ở trạng thái chờ xử lý.' };
    }

    const reqDocRef = doc(firestore, 'accountDeletionRequests', requestId);
    await updateDoc(reqDocRef, {
      status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    });
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Không thể hủy yêu cầu: ${msg}` };
  }
}

/**
 * Quản trị viên duyệt yêu cầu xóa tài khoản (Phương án A - gói Spark):
 * - Đánh dấu yêu cầu sang APPROVED_LOCKED.
 * - Khóa truy cập tài khoản bác sĩ (status = 'locked') và ghi nhật ký quản trị trên Firestore.
 * - Không báo đã xóa Firebase Auth nếu quản trị viên chưa xóa thủ công trên Firebase Console.
 */
export async function approveDeletionRequestByAdmin(
  requestId: string,
  targetUid: string,
  adminNote: string,
): Promise<{ auditEntry: AdminAuditLog }> {
  const nowIso = new Date().toISOString();
  const cleanNote =
    adminNote.trim() ||
    'Đã duyệt yêu cầu xóa tài khoản, khóa quyền truy cập; chờ hoàn tất xóa Firebase Auth trên Console.';

  await updateDoc(doc(firestore, 'accountDeletionRequests', requestId), {
    status: 'APPROVED_LOCKED',
    reviewedAt: nowIso,
    reviewedBy: 'Quản trị viên',
    adminNote: cleanNote,
    updatedAt: nowIso,
  });

  const auditEntry: AdminAuditLog = {
    id: `audit-${Date.now()}`,
    accountId: targetUid,
    action: 'lock',
    reason: `[Yêu cầu xóa tài khoản] ${cleanNote}`,
    performedAt: formatAuditTime(),
    performedBy: 'Quản trị viên',
  };

  await updateDoc(doc(firestore, 'users', targetUid), {
    status: 'locked',
    lockReason: `[Yêu cầu xóa tài khoản] ${cleanNote}`,
    updatedAt: nowIso,
    auditLogs: arrayUnion(auditEntry),
  });

  return { auditEntry };
}

/**
 * Quản trị viên từ chối yêu cầu xóa tài khoản kèm lý do rõ ràng.
 */
export async function rejectDeletionRequestByAdmin(
  requestId: string,
  targetUid: string,
  reason: string,
): Promise<{ auditEntry: AdminAuditLog }> {
  const cleanReason = reason.trim();
  if (!cleanReason) {
    throw new Error('Vui lòng nhập lý do từ chối yêu cầu xóa tài khoản.');
  }

  const nowIso = new Date().toISOString();
  await updateDoc(doc(firestore, 'accountDeletionRequests', requestId), {
    status: 'REJECTED',
    reviewedAt: nowIso,
    reviewedBy: 'Quản trị viên',
    adminNote: cleanReason,
    updatedAt: nowIso,
  });

  const auditEntry: AdminAuditLog = {
    id: `audit-${Date.now()}`,
    accountId: targetUid,
    action: 'approve',
    reason: `[Từ chối yêu cầu xóa] ${cleanReason}`,
    performedAt: formatAuditTime(),
    performedBy: 'Quản trị viên',
  };

  await updateDoc(doc(firestore, 'users', targetUid), {
    updatedAt: nowIso,
    auditLogs: arrayUnion(auditEntry),
  });

  return { auditEntry };
}

/**
 * Xóa sạch dữ liệu cục bộ của CHÍNH tài khoản `ownerId` trên thiết bị hiện tại:
 * - Toàn bộ ca bệnh (ảnh CT vật lý, bản đồ nhiệt Grad-CAM, báo cáo PDF, ghi chú, phản hồi AI).
 * - Toàn bộ bệnh nhân của `ownerId`.
 * - Gỡ FCM Token khỏi hồ sơ người dùng trên Firestore (nếu trực tuyến).
 * Tuyệt đối không đụng tới phân vùng của tài khoản khác trên cùng thiết bị.
 */
export async function wipeLocalDeviceDataForUser(
  ownerId: string,
  isOnline: boolean,
): Promise<{ deletedCases: number; deletedPatients: number }> {
  await localStorageService.initialize();

  const allCases = await localStorageService.getCases(ownerId, undefined, true);
  const allPredictions = await localStorageService.getAllPredictionsForOwner(ownerId);

  // Xóa file Grad-CAM/Overlay vật lý của các kết quả thuộc ownerId
  for (const pred of allPredictions) {
    for (const uri of [
      pred.camRef,
      pred.lungMaskUri,
      pred.suspiciousOverlayUri,
      pred.triPanelUri,
    ]) {
      if (uri) {
        try {
          await deletePhysicalFile(uri);
        } catch {
          // ignore missing cache files
        }
      }
    }
  }

  let deletedCases = 0;
  for (const c of allCases) {
    const ok = await localStorageService.hardDeleteCase(ownerId, c.caseId);
    if (ok) deletedCases += 1;
  }

  const allPatients = await localStorageService.getPatients(ownerId, true);
  let deletedPatients = 0;
  for (const p of allPatients) {
    const ok = await localStorageService.hardDeletePatient(ownerId, p.patientId);
    if (ok) deletedPatients += 1;
  }

  if (isOnline && ownerId) {
    try {
      await updateDoc(doc(firestore, 'users', ownerId), {
        fcmToken: null,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Không chặn quá trình dọn máy cục bộ nếu mất quyền hoặc offline
    }
  }

  return { deletedCases, deletedPatients };
}
