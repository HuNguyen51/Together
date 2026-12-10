import { useCallback, useState } from 'react';

/**
 * Trạng thái cho `RefreshControl`: vòng xoay chỉ hiện khi người dùng tự kéo để tải lại,
 * không hiện khi app tự tải nền (focus lại màn, invalidate sau khi gửi / duyệt yêu cầu).
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  }, [refresh]);

  return { refreshing, onRefresh };
}
