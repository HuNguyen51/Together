import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { getMe } from '@/services/authService';

import { QueryKeys } from './queryKeys';

/**
 * Thông tin của tôi (`GET /me`) cho màn Hồ sơ.
 * Hiện ngay bản đã lưu lúc đăng nhập (placeholder), rồi thay bằng bản mới nhất từ server.
 */
export function useMe() {
  const { user } = useAuth();
  return useQuery({
    queryKey: QueryKeys.me,
    queryFn: getMe,
    placeholderData: user ?? undefined,
  });
}
