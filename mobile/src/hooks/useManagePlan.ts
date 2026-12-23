import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { cancelPlan, updatePlan } from '@/services/planService';
import type { CancelPlanRequest, PlanDetail, UpdatePlanRequest } from '@/types/plan';

import { QueryKeys } from './queryKeys';

/**
 * Sau khi sửa / huỷ: ghi ngay chi tiết server trả về vào cache (màn chi tiết đổi tức thì, không nháy),
 * rồi làm mới những nơi khác đang hiện buổi này: Khám phá, Buổi của tôi, chat (có tin báo mới), yêu cầu chờ duyệt.
 */
async function refreshAfterChange(queryClient: QueryClient, planId: string, detail?: PlanDetail) {
  if (detail) queryClient.setQueryData(QueryKeys.plan(planId), detail);
  await Promise.all([
    // Lỗi (ví dụ PLAN_CLOSED: buổi vừa bị huỷ ở máy khác) nghĩa là dữ liệu trên máy đã cũ: tải lại chi tiết.
    detail ? Promise.resolve() : queryClient.invalidateQueries({ queryKey: QueryKeys.plan(planId) }),
    queryClient.invalidateQueries({ queryKey: QueryKeys.plans }),
    queryClient.invalidateQueries({ queryKey: QueryKeys.myPlans }),
    queryClient.invalidateQueries({ queryKey: QueryKeys.messages(planId) }),
    // Buổi vừa huỷ thì các yêu cầu đang chờ của nó không còn trong danh sách chờ duyệt.
    queryClient.invalidateQueries({ queryKey: QueryKeys.myJoinRequests }),
  ]);
}

/** Host sửa buổi (F-14). Chỉ gửi trường đã đổi. */
export function useUpdatePlan(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdatePlanRequest) => updatePlan(planId, body),
    onSettled: (detail) => refreshAfterChange(queryClient, planId, detail),
  });
}

/** Host huỷ buổi (F-14), không hoàn tác. */
export function useCancelPlan(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CancelPlanRequest) => cancelPlan(planId, body),
    onSettled: (detail) => refreshAfterChange(queryClient, planId, detail),
  });
}
