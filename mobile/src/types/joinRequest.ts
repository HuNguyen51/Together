import type { Plan, PlanStatus } from './plan';
import type { UserSummary } from './user';

export type JoinRequestStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'WITHDRAWN' | 'LEFT';

/** Một dòng ở M-07: người xin vào và lời nhắn (`GET /plans/:id/join-requests`). */
export type JoinRequest = {
  id: string;
  status: JoinRequestStatus;
  message: string | null;
  /** ISO 8601 (UTC). */
  createdAt: string;
  user: UserSummary;
};

export type JoinRequestListResponse = {
  items: JoinRequest[];
};

/** Một buổi của tôi kèm những người đang chờ duyệt vào buổi đó (không bao giờ rỗng). */
export type PlanJoinRequests = {
  plan: Plan;
  requests: JoinRequest[];
};

/** `GET /me/join-requests` (M-14): `total` là tổng số yêu cầu của mọi buổi. */
export type MyJoinRequestsResponse = {
  total: number;
  items: PlanJoinRequests[];
};

export type JoinDecisionAction = 'approve' | 'decline';

/** Body của `POST /plans/:id/join-requests`. Lời nhắn tuỳ chọn, tối đa 300 ký tự. */
export type CreateJoinRequestBody = {
  message?: string;
};

/** `201` của `POST /plans/:id/join-requests`. */
export type CreatedJoinRequest = {
  id: string;
  status: JoinRequestStatus;
};

/** Kết quả duyệt / từ chối: yêu cầu sau khi xử lý + trạng thái plan lúc đó. */
export type JoinDecision = {
  id: string;
  status: JoinRequestStatus;
  planId: string;
  planStatus: PlanStatus;
  memberCount: number;
};
