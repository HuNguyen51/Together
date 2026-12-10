import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { login } from '@/services/authService';

/** Gửi đăng nhập; thành công thì lưu phiên, layout tự chuyển vào trong app. */
export function useLogin() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: login,
    onSuccess: signIn,
  });
}
