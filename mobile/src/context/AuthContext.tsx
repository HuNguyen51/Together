import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setAuthToken, setUnauthorizedHandler } from '@/services/api';
import { getMe } from '@/services/authService';
import type { AuthResponse } from '@/types/auth';
import type { User } from '@/types/user';
import { clearSession, loadSession, saveSession } from '@/utils/tokenStorage';

/** loading: đang đọc token đã lưu lúc mở app. */
type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  signIn: (auth: AuthResponse) => Promise<void>;
  signOut: () => Promise<void>;
  /** Ghi lại thông tin tôi vừa sửa vào phiên đang dùng và bản lưu trên máy. */
  updateUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const queryClient = useQueryClient();

  const signIn = useCallback(async ({ token, user: signedInUser }: AuthResponse) => {
    await saveSession(token, signedInUser);
    setAuthToken(token);
    setUser(signedInUser);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setStatus('signedOut');
    // Xoá cache dữ liệu của tài khoản cũ: có staleTime nên nếu giữ lại,
    // tài khoản đăng nhập sau có thể thấy dữ liệu cũ trong tối đa 30 giây.
    queryClient.clear();
    await clearSession();
  }, [queryClient]);

  const updateUser = useCallback((updated: User) => {
    setUser(updated);
    // Bản lưu trên máy chỉ để hiện ngay lúc mở app: ghi lỗi cũng không sao, lần mở sau GET /me lấy lại.
    loadSession()
      .then((session) => (session === null ? undefined : saveSession(session.token, updated)))
      .catch(() => undefined);
  }, []);

  // Mở app: đọc token đã lưu để giữ đăng nhập.
  useEffect(() => {
    loadSession()
      .then((session) => {
        if (session === null) {
          setStatus('signedOut');
          return;
        }
        setAuthToken(session.token);
        setUser(session.user);
        setStatus('signedIn');
        // Vào app ngay bằng dữ liệu đã lưu, rồi hỏi GET /me để lấy thông tin mới nhất.
        // Token hết hạn / sai → server trả 401 → interceptor gọi signOut.
        // Lỗi mạng thì bỏ qua, vẫn giữ đăng nhập.
        getMe()
          .then((freshUser) => {
            setUser(freshUser);
            return saveSession(session.token, freshUser);
          })
          .catch(() => undefined);
      })
      .catch(() => setStatus('signedOut'));
  }, []);

  // Server trả 401 → đăng xuất, layout sẽ tự đưa về màn đăng nhập.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo(() => ({ status, user, signIn, signOut, updateUser }), [status, user, signIn, signOut, updateUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
