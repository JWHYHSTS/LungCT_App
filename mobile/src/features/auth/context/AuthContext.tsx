import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, firestore } from '../../../services/firebase/firebaseConfig';
import {
  firebaseLogin,
  firebaseRegisterDoctor,
  firebaseLogout,
  firebaseResetPassword,
  firebaseUpdateUserProfile,
  RegisterDoctorParams,
  UpdateProfileParams,
  UpdateProfileResult,
} from '../../../services/firebase/authService';
import { SyncEngine } from '../../../services/sync';
import {
  initializeFcmForUser,
  notifyLocalSystem,
  subscribeFcmEvents,
} from '../../../services/firebase/fcmService';
import { CryptoVault } from '../../../services/storage/cryptoVault';
import { localStorageService } from '../../../services/storage';
import { resetDoctorStore } from '../../../mocks/doctorMocks';

export type UserRole = 'doctor' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  workplace?: string;
  specialty?: string;
  phone?: string;
  status: 'active' | 'pending' | 'locked';
}

export interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isOnline: boolean;
  setIsOnline: (val: boolean) => void;
  /**
   * Đăng nhập người dùng qua Firebase Authentication & Cloud Firestore.
   * Phân quyền thực tế và trạng thái phê duyệt (active/pending/locked)
   * được kiểm soát nghiêm ngặt từ Firestore; không gán admin theo từ khóa email.
   */
  login: (
    email: string,
    password?: string,
  ) => Promise<{ success: boolean; status?: 'active' | 'pending' | 'locked'; error?: string }>;
  logout: () => Promise<void>;
  /**
   * Đăng ký tài khoản bác sĩ mới trên Firebase Authentication.
   * Trạng thái ban đầu bắt buộc là 'pending' (Chờ duyệt) theo đặc tả SCR-A04.
   */
  registerDoctor: (data: RegisterDoctorParams) => Promise<{ success: boolean; error?: string }>;
  /**
   * Gửi liên kết đặt lại mật khẩu qua email người dùng bằng Firebase Auth.
   */
  resetPassword: (email: string) => Promise<boolean>;
  /**
   * Cập nhật thông tin hồ sơ cá nhân thật lên Cloud Firestore và đồng bộ vào AuthContext.
   */
  updateUserProfile: (data: UpdateProfileParams) => Promise<UpdateProfileResult>;
}

const CACHED_ACTIVE_PROFILE_KEY = '@lungct_cached_active_profile';

async function saveCachedProfile(profile: UserProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHED_ACTIVE_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Bỏ qua trong môi trường test không có native AsyncStorage
  }
}

async function loadCachedProfile(expectedUid: string): Promise<UserProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHED_ACTIVE_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (parsed && parsed.id === expectedUid && parsed.status === 'active') {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

async function clearCachedProfile(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHED_ACTIVE_PROFILE_KEY);
  } catch {
    // ignore
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Lắng nghe trạng thái kết nối mạng thực tế của thiết bị Android
  useEffect(() => {
    let sub: { remove: () => void } | undefined;
    try {
      if (typeof Network?.getNetworkStateAsync === 'function') {
        Network.getNetworkStateAsync()
          .then((state) => {
            if (typeof state.isConnected === 'boolean') {
              const reachable = state.isInternetReachable !== false;
              setIsOnline(state.isConnected && reachable);
            }
          })
          .catch(() => {});
      }
      if (typeof Network?.addNetworkStateListener === 'function') {
        sub = Network.addNetworkStateListener((state) => {
          const connected = Boolean(state.isConnected);
          const reachable = state.isInternetReachable !== false;
          setIsOnline(connected && reachable);
        });
      }
    } catch {
      // Bỏ qua trong môi trường test không có native module expo-network
    }
    return () => {
      try {
        sub?.remove();
      } catch {
        // ignore
      }
    };
  }, []);

  // Tự động đồng bộ Outbox nền khi Bác sĩ đăng nhập hợp lệ và thiết bị trực tuyến
  useEffect(() => {
    if (user && user.status === 'active' && user.role === 'doctor' && isOnline) {
      SyncEngine.syncAll(user.id, true)
        .then((summary) => {
          const totalPushed = summary.pushedPatients + summary.pushedCases;
          if (totalPushed > 0) {
            notifyLocalSystem(
              'LungCT — Đồng bộ hoàn tất',
              `Đã đồng bộ an toàn ${summary.pushedPatients} bệnh nhân và ${summary.pushedCases} ca khám lên đám mây.`,
            ).catch(() => {});
          }
        })
        .catch((err) => {
          console.warn('[AuthContext] Đồng bộ nền gặp lỗi:', err);
        });
    }
  }, [user, isOnline]);

  // Đăng ký nhận thông báo đẩy Firebase Cloud Messaging (FCM) khi người dùng hoạt động
  useEffect(() => {
    if (!user || user.status !== 'active' || !isOnline) {
      return;
    }

    initializeFcmForUser(user.id).catch(() => {});
    CryptoVault.getKeyHardwareSecurityInfo(user.id).catch(() => {});
    const unsubscribeFcm = subscribeFcmEvents(user.id);
    return () => {
      unsubscribeFcm();
    };
  }, [user, isOnline]);

  // Lắng nghe trạng thái phiên đăng nhập Firebase khi khởi chạy app
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        return;
      }

      try {
        const userDocRef = doc(firestore, 'users', fbUser.uid);
        const userSnap = await getDoc(userDocRef);

        if (userSnap.exists()) {
          const docData = userSnap.data();
          const role: UserRole = docData.role === 'admin' ? 'admin' : 'doctor';
          const status: 'active' | 'pending' | 'locked' =
            docData.status === 'locked'
              ? 'locked'
              : docData.status === 'pending'
                ? 'pending'
                : 'active';

          if (status === 'active') {
            const activeProfile: UserProfile = {
              id: fbUser.uid,
              email: fbUser.email || '',
              fullName: docData.fullName || fbUser.displayName || 'Bác sĩ',
              role,
              workplace: docData.workplace,
              specialty: docData.specialty,
              phone: docData.phone || undefined,
              status: 'active',
            };
            setUser(activeProfile);
            void saveCachedProfile(activeProfile);
            return;
          }
          if (status === 'locked') {
            // AUTH-08: Khi tài khoản bị khóa, dọn hồ sơ đã đồng bộ nhưng giữ nguyên ca nháp chưa đồng bộ
            try {
              await localStorageService.initialize();
              await localStorageService.purgeSyncedDataOnAccountLocked(fbUser.uid);
            } catch {
              // Không chặn bước đăng xuất nếu storage cục bộ chưa sẵn sàng
            }
          }
        }
        // Nếu chưa được duyệt hoặc bị khóa, không duy trì phiên hoạt động
        await clearCachedProfile();
        await firebaseLogout();
        setUser(null);
      } catch {
        // Ngoại tuyến hoặc không kết nối được Firestore: khôi phục phiên hoạt động đã xác thực trước đó trên máy
        const cached = await loadCachedProfile(fbUser.uid);
        if (cached) {
          setUser(cached);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password?: string) => {
    if (!isOnline) {
      return {
        success: false,
        error:
          'Thiết bị đang ở chế độ ngoại tuyến. Vui lòng kết nối Internet để xác thực tài khoản.',
      };
    }

    const res = await firebaseLogin(email, password);
    if (res.success && res.profile) {
      setUser(res.profile);
      void saveCachedProfile(res.profile);
      return { success: true, status: 'active' as const };
    }

    return {
      success: false,
      status: res.status,
      error: res.error,
    };
  };

  const logout = async () => {
    try {
      await clearCachedProfile();
      await firebaseLogout();
    } finally {
      resetDoctorStore();
      setUser(null);
    }
  };

  const registerDoctor = async (data: RegisterDoctorParams) => {
    if (!isOnline) {
      return {
        success: false,
        error: 'Thiết bị đang ở chế độ ngoại tuyến. Không thể đăng ký tài khoản mới.',
      };
    }

    const res = await firebaseRegisterDoctor(data);
    return {
      success: res.success,
      error: res.error,
    };
  };

  const resetPassword = async (targetEmail: string) => {
    if (!isOnline) {
      return false;
    }
    return await firebaseResetPassword(targetEmail);
  };

  const updateUserProfile = async (data: UpdateProfileParams): Promise<UpdateProfileResult> => {
    if (!user) {
      return { success: false, error: 'Chưa có phiên đăng nhập hợp lệ.' };
    }
    if (!isOnline) {
      return {
        success: false,
        error: 'Thiết bị đang ngoại tuyến. Vui lòng kết nối Internet để lưu thay đổi hồ sơ.',
      };
    }

    const res = await firebaseUpdateUserProfile(user, data);
    if (res.success && res.profile) {
      setUser(res.profile);
      await saveCachedProfile(res.profile);
    }
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null && user.status === 'active',
        isOnline,
        setIsOnline,
        login,
        logout,
        registerDoctor,
        resetPassword,
        updateUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
