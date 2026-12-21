import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getMyPlans } from '@/services/planService';
import type { MyPlansTime } from '@/types/plan';

import { QueryKeys } from './queryKeys';

/**
 * Buổi của tôi (M-06): 3 nhóm đã tạo / đã tham gia / đang chờ duyệt.
 * `time` lọc theo Sắp tới / Đã qua ở server; `null` = tất cả.
 * Đổi bộ lọc thì giữ danh sách cũ trên màn tới khi có dữ liệu mới, không nháy vòng xoay.
 */
export function useMyPlans(time: MyPlansTime | null = null) {
  return useQuery({
    queryKey: QueryKeys.myPlansByTime(time),
    queryFn: () => getMyPlans(time ?? undefined),
    placeholderData: keepPreviousData,
  });
}
