import type { Message, MessageListResponse, SendMessageBody } from '@/types/message';

import { api } from './api';

/** Server trả tối đa bấy nhiêu tin mỗi lần (backend: domain.MessagePageMax). */
export const MESSAGE_PAGE_MAX = 100;

/**
 * GET /plans/:id/messages — không `after`: 100 tin mới nhất; có `after`: tin mới hơn mốc đó.
 * Luôn sắp cũ → mới. axios tự mã hoá `after` (dấu `+` của múi giờ không bị hỏng).
 */
export async function getMessages(planId: string, after?: string): Promise<Message[]> {
  const response = await api.get<MessageListResponse>(`/plans/${encodeURIComponent(planId)}/messages`, {
    params: after !== undefined ? { after } : undefined,
  });
  return Array.isArray(response.data?.items) ? response.data.items : [];
}

/** POST /plans/:id/messages — gửi một tin, nhận lại tin đã lưu (có id, createdAt, sender). */
export async function sendMessage(planId: string, body: SendMessageBody): Promise<Message> {
  const response = await api.post<Message>(`/plans/${encodeURIComponent(planId)}/messages`, body);
  return response.data;
}
