import { useQuery } from '@tanstack/react-query';

import { getMyPlans } from '@/services/planService';

import { QueryKeys } from './queryKeys';

/** Buổi của tôi (M-06): 3 nhóm đã tạo / đã tham gia / đang chờ duyệt. */
export function useMyPlans() {
  return useQuery({
    queryKey: QueryKeys.myPlans,
    queryFn: getMyPlans,
  });
}
