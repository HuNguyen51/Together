import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Mỗi lần quay về màn hình thì tải nền một lần (dữ liệu cũ vẫn hiện ngay, không có vòng xoay).
 * React Native không có sự kiện "focus cửa sổ" như web, nên thay đổi do người khác làm
 * (host vừa duyệt mình, có người mới xin vào) hiện ra khi màn được mở lại hoặc kéo tải lại.
 *
 * `cancelRefetch: false`: nếu đang có lần tải dở (mở màn lần đầu, mutation vừa invalidate),
 * dùng chung lần tải đó thay vì gọi lần hai.
 */
export function useRefetchOnFocus(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  // Giữ key mới nhất trong ref để callback ổn định: callback đổi sẽ làm useFocusEffect chạy lại khi đang focus.
  const keyRef = useRef(queryKey);
  useEffect(() => {
    keyRef.current = queryKey;
  });

  useFocusEffect(
    useCallback(() => {
      void queryClient.refetchQueries({ queryKey: keyRef.current, exact: true }, { cancelRefetch: false });
    }, [queryClient]),
  );
}
