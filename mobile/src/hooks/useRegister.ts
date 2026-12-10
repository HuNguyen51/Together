import { useMutation } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { register } from '@/services/authService';

/** Gửi đăng ký; server trả token luôn nên đăng nhập ngay sau khi tạo tài khoản. */
export function useRegister() {
  const { signIn } = useAuth();
  return useMutation({
    mutationFn: register,
    onSuccess: signIn,
  });
}
