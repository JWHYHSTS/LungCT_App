import {
  approveDeletionRequestByAdmin,
  cancelMyDeletionRequest,
  getMyLatestDeletionRequest,
  rejectDeletionRequestByAdmin,
  submitAccountDeletionRequest,
} from '../accountDeletionService';
import * as fbAuth from 'firebase/auth';
import * as fbFirestore from 'firebase/firestore';

jest.mock('../firebaseConfig', () => ({
  auth: {
    currentUser: {
      uid: 'uid-doc-1',
      email: 'doc1@example.com',
    },
  },
  firestore: {},
}));

jest.mock('firebase/auth', () => ({
  EmailAuthProvider: {
    credential: jest.fn((email, pwd) => ({ email, pwd })),
  },
  reauthenticateWithCredential: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  arrayUnion: jest.fn((x) => ({ __arrayUnion: x })),
  collection: jest.fn(),
  doc: jest.fn((_, col, id) => `${col}/${id}`),
  getDocs: jest.fn(),
  query: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  where: jest.fn(),
}));

describe('CN2 — Account Deletion Request Service (Option A Spark)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('1. Từ chối gửi yêu cầu nếu thiếu mật khẩu xác thực lại', async () => {
    const res = await submitAccountDeletionRequest({
      user: {
        id: 'uid-doc-1',
        email: 'doc1@example.com',
        fullName: 'BS Đăng',
        role: 'doctor',
        status: 'active',
      },
      password: '',
    });

    expect(res.success).toBe(false);
    expect(fbAuth.reauthenticateWithCredential).not.toHaveBeenCalled();
    expect(fbFirestore.setDoc).not.toHaveBeenCalled();
  });

  test('2. Từ chối gửi yêu cầu khi xác thực lại mật khẩu sai', async () => {
    (fbAuth.reauthenticateWithCredential as jest.Mock).mockRejectedValue({
      code: 'auth/wrong-password',
    });

    const res = await submitAccountDeletionRequest({
      user: {
        id: 'uid-doc-1',
        email: 'doc1@example.com',
        fullName: 'BS Đăng',
        role: 'doctor',
        status: 'active',
      },
      password: 'wrong-password',
    });

    expect(res.success).toBe(false);
    expect(res.error).toContain('không chính xác');
    expect(fbFirestore.setDoc).not.toHaveBeenCalled();
  });

  test('3. Gửi yêu cầu thành công sau re-auth: tạo bản ghi PENDING_REVIEW (không báo đã xóa)', async () => {
    (fbAuth.reauthenticateWithCredential as jest.Mock).mockResolvedValue({});
    (fbFirestore.getDocs as jest.Mock).mockResolvedValue({ forEach: jest.fn() });
    (fbFirestore.setDoc as jest.Mock).mockResolvedValue(undefined);

    const res = await submitAccountDeletionRequest({
      user: {
        id: 'uid-doc-1',
        email: 'doc1@example.com',
        fullName: 'BS Đăng',
        role: 'doctor',
        status: 'active',
      },
      password: 'valid-password',
      reason: 'Chuyển đơn vị công tác',
    });

    expect(res.success).toBe(true);
    expect(res.request?.status).toBe('PENDING_REVIEW');
    expect(res.request?.uid).toBe('uid-doc-1');
    expect(fbFirestore.setDoc).toHaveBeenCalledWith(
      expect.stringContaining('accountDeletionRequests/delreq_uid-doc-1_'),
      expect.objectContaining({
        uid: 'uid-doc-1',
        status: 'PENDING_REVIEW',
        reason: 'Chuyển đơn vị công tác',
      }),
    );
  });

  test('4. Hủy yêu cầu đang PENDING_REVIEW của chính chủ thành công', async () => {
    (fbFirestore.getDocs as jest.Mock).mockResolvedValue({
      forEach: (cb: (snap: { id: string; data: () => Record<string, unknown> }) => void) => {
        cb({
          id: 'delreq_1',
          data: () => ({
            uid: 'uid-doc-1',
            email: 'doc1@example.com',
            fullName: 'BS Đăng',
            role: 'doctor',
            status: 'PENDING_REVIEW',
            requestedAt: '2026-12-23T10:00:00.000Z',
          }),
        });
      },
    });
    (fbFirestore.updateDoc as jest.Mock).mockResolvedValue(undefined);

    const latest = await getMyLatestDeletionRequest('uid-doc-1');
    expect(latest?.requestId).toBe('delreq_1');

    const res = await cancelMyDeletionRequest('uid-doc-1', 'delreq_1');
    expect(res.success).toBe(true);
    expect(fbFirestore.updateDoc).toHaveBeenCalledWith(
      'accountDeletionRequests/delreq_1',
      expect.objectContaining({ status: 'CANCELLED' }),
    );
  });

  test('5. Admin duyệt yêu cầu: chuyển APPROVED_LOCKED, khóa tài khoản và ghi auditLog', async () => {
    (fbFirestore.updateDoc as jest.Mock).mockResolvedValue(undefined);
    const { auditEntry } = await approveDeletionRequestByAdmin(
      'delreq_1',
      'uid-doc-1',
      'Đã đối chiếu hồ sơ',
    );
    expect(auditEntry.action).toBe('lock');
    expect(fbFirestore.updateDoc).toHaveBeenCalledWith(
      'accountDeletionRequests/delreq_1',
      expect.objectContaining({ status: 'APPROVED_LOCKED' }),
    );
    expect(fbFirestore.updateDoc).toHaveBeenCalledWith(
      'users/uid-doc-1',
      expect.objectContaining({ status: 'locked' }),
    );
  });

  test('6. Admin từ chối yêu cầu: bắt buộc có lý do và chuyển trạng thái REJECTED', async () => {
    await expect(rejectDeletionRequestByAdmin('delreq_1', 'uid-doc-1', '  ')).rejects.toThrow();
    (fbFirestore.updateDoc as jest.Mock).mockResolvedValue(undefined);
    await rejectDeletionRequestByAdmin('delreq_1', 'uid-doc-1', 'Còn ca bệnh chưa bàn giao');
    expect(fbFirestore.updateDoc).toHaveBeenCalledWith(
      'accountDeletionRequests/delreq_1',
      expect.objectContaining({ status: 'REJECTED', adminNote: 'Còn ca bệnh chưa bàn giao' }),
    );
  });
});
