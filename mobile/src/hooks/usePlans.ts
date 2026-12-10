import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getPlans } from '@/services/planService';
import type { PlanCategory } from '@/types/plan';

import { QueryKeys } from './queryKeys';

/** Danh sách buổi đi chơi đang mở, có thể lọc theo danh mục. */
export function usePlans(category?: PlanCategory) {
  return useQuery({
    // Mỗi danh mục là một key riêng nên được cache riêng.
    queryKey: [...QueryKeys.plans, { category }],
    queryFn: () => getPlans({ category }),
    // Đổi danh mục chưa có cache: giữ list cũ trên màn trong lúc tải, không xoá trắng rồi hiện vòng xoay.
    placeholderData: keepPreviousData,
  });
}
