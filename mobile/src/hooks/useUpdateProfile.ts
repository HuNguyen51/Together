import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { updateMe } from '@/services/authService';

import { QueryKeys } from './queryKeys';

/**
 * Sửa hồ sơ của tôi (F-04). Chỉ gửi trường đã đổi.
 * Xong thì ghi ngay bản mới vào cache và phiên đã lưu (Hồ sơ, Tài khoản đổi tức thì), rồi làm mới
 * những nơi hiện tên / ảnh của tôi với vai trò chủ buổi hoặc thành viên.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: async (user) => {
      // Huỷ lượt GET /me đang chạy dở để nó không ghi đè bản cũ lên bản vừa lưu.
      await queryClient.cancelQueries({ queryKey: QueryKeys.me });
      queryClient.setQueryData(QueryKeys.me, user);
      updateUser(user);
      // Không chờ: form đóng ngay, các danh sách tự tải lại ở nền.
      void queryClient.invalidateQueries({ queryKey: QueryKeys.plans });
      void queryClient.invalidateQueries({ queryKey: QueryKeys.myPlans });
      void queryClient.invalidateQueries({ queryKey: QueryKeys.planDetails });
    },
  });
}
