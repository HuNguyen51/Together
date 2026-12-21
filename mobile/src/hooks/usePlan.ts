import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { getPlan } from '@/services/planService';
import type { MyPlansResponse, Plan, PlanDetail, PlanListResponse } from '@/types/plan';

import { QueryKeys } from './queryKeys';

/**
 * Tìm buổi trong cache của Khám phá (mọi bộ lọc) và Buổi của tôi, để màn chi tiết vẽ ngay phần đã biết
 * (bìa, tiêu đề, giờ, khu vực, số chỗ) thay vì hiện vòng xoay. Các trường chỉ chi tiết mới có
 * (mô tả, thành viên, vai trò) để trống; màn chi tiết dựa vào `isPlaceholderData` để chờ phần đó.
 */
function findCachedPlan(queryClient: QueryClient, id: string): PlanDetail | undefined {
  let found: Plan | undefined;
  for (const [, data] of queryClient.getQueriesData<PlanListResponse>({ queryKey: QueryKeys.plans })) {
    found = data?.items.find((plan) => plan.id === id);
    if (found) break;
  }
  // Buổi của tôi: mọi bộ lọc thời gian (key có tiền tố `my-plans`).
  for (const [, mine] of queryClient.getQueriesData<MyPlansResponse>({ queryKey: QueryKeys.myPlans })) {
    if (found) break;
    found = mine && [...mine.hosting, ...mine.joined, ...mine.pending].find((plan) => plan.id === id);
  }
  if (!found) return undefined;
  return {
    ...found,
    description: null,
    // Danh sách chỉ có thumbnail: hiện tạm ảnh đó, đủ bộ ảnh tới khi chi tiết tải xong.
    images: found.thumbnailUrl ? [{ id: 'thumbnail', url: found.thumbnailUrl }] : [],
    members: [],
    myRole: 'NONE',
    myJoinRequestId: null,
    pendingCount: 0,
  };
}

/** Chi tiết một buổi đi chơi (M-04). */
export function usePlan(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: QueryKeys.plan(id ?? ''),
    queryFn: () => getPlan(id as string),
    enabled: id !== undefined && id.length > 0,
    placeholderData: () => (id ? findCachedPlan(queryClient, id) : undefined),
  });
}
