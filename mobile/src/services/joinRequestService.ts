import type {
  CreatedJoinRequest,
  CreateJoinRequestBody,
  JoinDecision,
  JoinRequest,
  JoinRequestListResponse,
  MyJoinRequestsResponse,
} from '@/types/joinRequest';

import { api } from './api';

/** POST /plans/:id/join-requests — xin tham gia một buổi. */
export async function sendJoinRequest(planId: string, body: CreateJoinRequestBody): Promise<CreatedJoinRequest> {
  const response = await api.post<CreatedJoinRequest>(`/plans/${encodeURIComponent(planId)}/join-requests`, body);
  return response.data;
}

/** GET /plans/:id/join-requests — host xem các yêu cầu đang chờ (M-07). */
export async function getJoinRequests(planId: string): Promise<JoinRequest[]> {
  const response = await api.get<JoinRequestListResponse>(`/plans/${encodeURIComponent(planId)}/join-requests`);
  return Array.isArray(response.data?.items) ? response.data.items : [];
}

/** GET /me/join-requests — mọi yêu cầu đang chờ trên các buổi tôi tạo, gom theo buổi (M-14). */
export async function getMyJoinRequests(): Promise<MyJoinRequestsResponse> {
  const response = await api.get<MyJoinRequestsResponse>('/me/join-requests');
  return response.data;
}

/** POST /join-requests/:id/approve — host duyệt. Người cuối được duyệt làm buổi thành "Đã đủ". */
export async function approveJoinRequest(requestId: string): Promise<JoinDecision> {
  const response = await api.post<JoinDecision>(`/join-requests/${encodeURIComponent(requestId)}/approve`);
  return response.data;
}

/** POST /join-requests/:id/decline — host từ chối. */
export async function declineJoinRequest(requestId: string): Promise<JoinDecision> {
  const response = await api.post<JoinDecision>(`/join-requests/${encodeURIComponent(requestId)}/decline`);
  return response.data;
}
