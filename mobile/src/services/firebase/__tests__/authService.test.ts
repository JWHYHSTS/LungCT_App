import {
  firebaseLogin,
  firebaseRegisterDoctor,
  firebaseLogout,
  firebaseResetPassword,
  firebaseUpdateUserProfile,
  validateProfileUpdate,
} from '../authService';
import * as fbAuth from 'firebase/auth';
import * as fbFirestore from 'firebase/firestore';

jest.mock('../firebaseConfig', () => ({
  auth: { currentUser: null },
  firestore: {},
}));

jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  updateProfile: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
}));

describe('Firebase Auth Service Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('1. firebaseRegisterDoctor tạo tài khoản trên Auth và lưu hồ sơ pending trên Firestore', async () => {
    (fbAuth.createUserWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: {
        uid: 'uid-test-123',
        email: 'doc.dang@example.com',
      },
    });
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-test-123');
    (fbFirestore.setDoc as jest.Mock).mockResolvedValue(undefined);
    (fbAuth.signOut as jest.Mock).mockResolvedValue(undefined);

    const result = await firebaseRegisterDoctor({
      fullName: 'Dương Hải Đăng',
      email: 'doc.dang@example.com',
      password: 'password123',
      workplace: 'Bệnh viện ĐH Sư phạm',
      specialty: 'Chẩn đoán hình ảnh',
    });

    expect(result.success).toBe(true);
    expect(result.status).toBe('pending');
    expect(fbAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      expect.anything(),
      'doc.dang@example.com',
      'password123',
    );
    expect(fbFirestore.setDoc).toHaveBeenCalledWith(
      'users/uid-test-123',
      expect.objectContaining({
        id: 'uid-test-123',
        email: 'doc.dang@example.com',
        fullName: 'Dương Hải Đăng',
        role: 'doctor',
        status: 'pending',
      }),
    );
    // Bắt buộc signOut ngay lập tức vì tài khoản còn ở trạng thái pending
    expect(fbAuth.signOut).toHaveBeenCalled();
  });

  test('2. firebaseLogin từ chối truy cập và đăng xuất nếu tài khoản đang pending', async () => {
    (fbAuth.signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: {
        uid: 'uid-test-pending',
        email: 'pending@example.com',
      },
    });
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-test-pending');
    (fbFirestore.getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        fullName: 'Bác sĩ A',
        role: 'doctor',
        status: 'pending',
      }),
    });
    (fbAuth.signOut as jest.Mock).mockResolvedValue(undefined);

    const result = await firebaseLogin('pending@example.com', 'password123');

    expect(result.success).toBe(false);
    expect(result.status).toBe('pending');
    expect(fbAuth.signOut).toHaveBeenCalled();
  });

  test('3. firebaseLogin từ chối truy cập và đăng xuất nếu tài khoản bị locked', async () => {
    (fbAuth.signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: {
        uid: 'uid-test-locked',
        email: 'locked@example.com',
      },
    });
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-test-locked');
    (fbFirestore.getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        fullName: 'Bác sĩ B',
        role: 'doctor',
        status: 'locked',
      }),
    });
    (fbAuth.signOut as jest.Mock).mockResolvedValue(undefined);

    const result = await firebaseLogin('locked@example.com', 'password123');

    expect(result.success).toBe(false);
    expect(result.status).toBe('locked');
    expect(fbAuth.signOut).toHaveBeenCalled();
  });

  test('4. firebaseLogin thành công khi tài khoản active', async () => {
    (fbAuth.signInWithEmailAndPassword as jest.Mock).mockResolvedValue({
      user: {
        uid: 'uid-test-active',
        email: 'active@example.com',
      },
    });
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-test-active');
    (fbFirestore.getDoc as jest.Mock).mockResolvedValue({
      exists: () => true,
      data: () => ({
        fullName: 'Bác sĩ C',
        role: 'doctor',
        status: 'active',
        workplace: 'BV Bạch Mai',
        specialty: 'Hô hấp',
      }),
    });

    const result = await firebaseLogin('active@example.com', 'password123');

    expect(result.success).toBe(true);
    expect(result.status).toBe('active');
    expect(result.profile?.fullName).toBe('Bác sĩ C');
    expect(result.profile?.role).toBe('doctor');
    expect(fbAuth.signOut).not.toHaveBeenCalled();
  });

  test('5. firebaseLogout gọi signOut', async () => {
    (fbAuth.signOut as jest.Mock).mockResolvedValue(undefined);
    await firebaseLogout();
    expect(fbAuth.signOut).toHaveBeenCalled();
  });

  test('6. firebaseResetPassword gửi email đặt lại mật khẩu', async () => {
    (fbAuth.sendPasswordResetEmail as jest.Mock).mockResolvedValue(undefined);
    const success = await firebaseResetPassword('forgot@example.com');
    expect(success).toBe(true);
    expect(fbAuth.sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.anything(),
      'forgot@example.com',
    );
  });

  test('7. S-02: firebaseLogin từ chối khi thiếu mật khẩu và không dùng mật khẩu mặc định', async () => {
    const resEmpty = await firebaseLogin('doc@example.com', '');
    const resUndefined = await firebaseLogin('doc@example.com');
    expect(resEmpty.success).toBe(false);
    expect(resUndefined.success).toBe(false);
    expect(fbAuth.signInWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test('8. S-02: firebaseRegisterDoctor từ chối khi thiếu mật khẩu hoặc < 6 ký tự', async () => {
    const res = await firebaseRegisterDoctor({
      fullName: 'BS Test',
      email: 'newdoc@example.com',
      workplace: 'BV A',
      specialty: 'Hô hấp',
    });
    expect(res.success).toBe(false);
    expect(fbAuth.createUserWithEmailAndPassword).not.toHaveBeenCalled();
  });

  test('9. CN1: validateProfileUpdate kiểm tra hợp lệ họ tên và số điện thoại', () => {
    expect(validateProfileUpdate({ fullName: 'A' })).toBeTruthy();
    expect(validateProfileUpdate({ fullName: 'BS Nguyễn Văn A', phone: '123' })).toBeTruthy();
    expect(validateProfileUpdate({ fullName: 'BS Nguyễn Văn A', phone: '0901234567' })).toBeNull();
    expect(validateProfileUpdate({ fullName: 'BS Nguyễn Văn A', phone: '' })).toBeNull();
  });

  test('10. CN1: firebaseUpdateUserProfile chỉ gửi các trường hồ sơ cho phép và không đổi role/status/uid', async () => {
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-doc-1');
    (fbFirestore.updateDoc as jest.Mock).mockResolvedValue(undefined);

    const res = await firebaseUpdateUserProfile(
      {
        id: 'uid-doc-1',
        email: 'doc@example.com',
        fullName: 'Tên cũ',
        role: 'doctor',
        status: 'active',
      },
      {
        fullName: '  BS Dương Hải Đăng  ',
        workplace: 'BV 175',
        specialty: 'Chẩn đoán hình ảnh',
        phone: '0909123456',
      },
    );

    expect(res.success).toBe(true);
    expect(res.profile?.fullName).toBe('BS Dương Hải Đăng');
    expect(res.profile?.phone).toBe('0909123456');
    expect(res.profile?.role).toBe('doctor');
    expect(res.profile?.status).toBe('active');

    const updatePayload = (fbFirestore.updateDoc as jest.Mock).mock.calls[0][1];
    expect(updatePayload).toEqual(
      expect.objectContaining({
        fullName: 'BS Dương Hải Đăng',
        workplace: 'BV 175',
        specialty: 'Chẩn đoán hình ảnh',
        phone: '0909123456',
      }),
    );
    expect(updatePayload.role).toBeUndefined();
    expect(updatePayload.status).toBeUndefined();
    expect(updatePayload.id).toBeUndefined();
  });

  test('11. CN1: firebaseUpdateUserProfile báo lỗi rõ ràng khi Firestore ghi thất bại (không mock thành công)', async () => {
    (fbFirestore.doc as jest.Mock).mockReturnValue('users/uid-doc-1');
    (fbFirestore.updateDoc as jest.Mock).mockRejectedValue(new Error('network-request-failed'));

    const res = await firebaseUpdateUserProfile(
      {
        id: 'uid-doc-1',
        email: 'doc@example.com',
        fullName: 'Tên cũ',
        role: 'doctor',
        status: 'active',
      },
      { fullName: 'Tên mới hợp lệ' },
    );

    expect(res.success).toBe(false);
    expect(res.error).toContain('network-request-failed');
  });
});
