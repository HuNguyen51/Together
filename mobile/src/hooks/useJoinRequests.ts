import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  approveJoinRequest,
  declineJoinRequest,
  getJoinRequests,
  getMyJoinRequests,
  sendJoinRequest,
} from '@/services/joinRequestService';
import type { JoinDecisionAction } from '@/types/joinRequest';

import { QueryKeys } from './queryKeys';

/** Host xem yêu cầu đang chờ của một buổi (M-07). */
export function useJoinRequests(planId: string | undefined) {
  return useQuery({
    queryKey: QueryKeys.joinRequests(planId ?? ''),
    queryFn: () => getJoinRequests(planId as string),
    enabled: planId !== undefined && planId.length > 0,
  });
}

/** Chưa có thông báo đẩy nên lúc app đang mở thì hỏi lại mỗi phút để số trên tab không cũ quá lâu. */
const PENDING_POLL_MS = 60_000;

/** Mọi yêu cầu đang chờ trên các buổi mình tạo. Tab, Buổi của tôi và M-14 dùng chung một cache. */
export function useMyJoinRequests() {
  return useQuery({
    queryKey: QueryKeys.myJoinRequests,
    queryFn: getMyJoinRequests,
    refetchInterval: PENDING_POLL_MS,
  });
}

/**
 * Xin tham gia (M-04). Xong thì làm mới chi tiết buổi (myRole → PENDING) và Buổi của tôi (nhóm Đang chờ).
 */
export function useSendJoinRequest(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => sendJoinRequest(planId, message.length > 0 ? { message } : {}),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: QueryKeys.plan(planId) }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.myPlans }),
      ]),
  });
}

type Decision = { planId: string; requestId: string; action: JoinDecisionAction };

/**
 * Host duyệt / từ chối (M-07, M-14). Duyệt làm đổi số thành viên và có thể làm buổi thành "Đã đủ",
 * nên làm mới cả danh sách yêu cầu, chi tiết buổi, Khám phá và Buổi của tôi.
 * Làm mới cả khi lỗi (onSettled): lỗi PLAN_FULL nghĩa là dữ liệu trên máy đã cũ.
 */
export function useDecideJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, action }: Decision) =>
      action === 'approve' ? approveJoinRequest(requestId) : declineJoinRequest(requestId),
    onSettled: (_data, _error, { planId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: QueryKeys.myJoinRequests }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.joinRequests(planId) }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.plan(planId) }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.plans }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.myPlans }),
      ]),
  });
}
