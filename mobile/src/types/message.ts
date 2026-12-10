import type { UserSummary } from './user';

/** Một tin nhắn trong phòng chat của buổi (`GET/POST /plans/:id/messages`, docs/03 "Tin nhắn"). */
export type Message = {
  id: string;
  body: string;
  /** ISO 8601 UTC, luôn đủ 6 chữ số micro giây: so sánh chuỗi = so sánh thời gian. */
  createdAt: string;
  sender: UserSummary;
};

export type MessageListResponse = {
  items: Message[];
};

/** Body của `POST /plans/:id/messages`. 1–2000 ký tự. */
export type SendMessageBody = {
  body: string;
};
