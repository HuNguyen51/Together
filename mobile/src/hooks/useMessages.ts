import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { getMessages, MESSAGE_PAGE_MAX, sendMessage } from '@/services/messageService';
import type { Message } from '@/types/message';

import { QueryKeys } from './queryKeys';

/** Roadmap bước 5: tải tin mới mỗi 3 giây khi đang mở màn chat. */
const POLL_INTERVAL_MS = 3000;
/** Bị bỏ lỡ rất nhiều tin (> 100) thì gọi nối tiếp, nhưng không quá bấy nhiêu lần trong một lượt. */
const MAX_CATCH_UP_PAGES = 5;

/**
 * Dữ liệu chat lưu trong cache của TanStack Query.
 * `cursor` = createdAt của tin mới nhất NHẬN TỪ GET (không lấy từ tin mình vừa gửi), xem docs/03 "Cách app dùng":
 * nếu lấy theo tin vừa gửi thì tin người khác gửi ngay trước đó (chưa kịp polling) sẽ bị sót.
 */
export type ChatData = {
  items: Message[];
  cursor: string | null;
};

/** createdAt có độ dài cố định nên so sánh chuỗi là đủ; trùng giờ thì theo id cho ổn định. */
function compareMessages(a: Message, b: Message): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Nối tin mới vào danh sách, bỏ trùng theo id. Không có gì mới thì trả nguyên mảng cũ (không vẽ lại). */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const known = new Set(current.map((m) => m.id));
  const fresh = incoming.filter((m) => !known.has(m.id));
  if (fresh.length === 0) return current;
  return [...current, ...fresh].sort(compareMessages);
}

function maxCursor(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return a > b ? a : b;
}

/** 403 (không còn là thành viên) hoặc 404 (buổi bị xoá): polling tiếp cũng vô ích. */
export function isAccessError(error: unknown): boolean {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return status === 403 || status === 404;
}

/**
 * Tin nhắn của một buổi (M-08). Lần đầu lấy 100 tin mới nhất, sau đó mỗi 3 giây chỉ lấy tin mới hơn `cursor`
 * và nối vào. `polling = false` khi màn không còn được nhìn thấy.
 */
export function useMessages(planId: string, polling: boolean) {
  const queryClient = useQueryClient();
  const queryKey = QueryKeys.messages(planId);

  return useQuery({
    queryKey,
    queryFn: async (): Promise<ChatData> => {
      const before = queryClient.getQueryData<ChatData>(queryKey);
      let cursor = before?.cursor ?? null;
      let page = await getMessages(planId, cursor ?? undefined);
      const received = [...page];
      // Chỉ khi polling (đã có cursor) mới cần gọi nối: lần đầu server đã trả đúng 100 tin mới nhất.
      for (let i = 0; cursor !== null && page.length >= MESSAGE_PAGE_MAX && i < MAX_CATCH_UP_PAGES; i++) {
        cursor = page[page.length - 1].createdAt;
        page = await getMessages(planId, cursor);
        received.push(...page);
      }
      const newestReceived = received.length > 0 ? received[received.length - 1].createdAt : null;
      // Đọc cache lần nữa SAU khi chờ mạng: trong lúc đó tin mình vừa gửi có thể đã được thêm vào.
      const now = queryClient.getQueryData<ChatData>(queryKey);
      const items = mergeMessages(now?.items ?? [], received);
      const nextCursor = maxCursor(now?.cursor ?? null, newestReceived);
      if (now && items === now.items && nextCursor === now.cursor) return now;
      return { items, cursor: nextCursor };
    },
    enabled: planId.length > 0,
    // Luôn coi là cũ: mở lại màn thì hiện ngay tin trong cache và tải phần mới.
    staleTime: 0,
    refetchInterval: (query) => (polling && !isAccessError(query.state.error) ? POLL_INTERVAL_MS : false),
    retry: (failureCount, error) => !isAccessError(error) && failureCount < 1,
  });
}

/** Gửi tin. Xong thì nối ngay vào danh sách, không chờ lượt polling sau; cursor giữ nguyên. */
export function useSendMessage(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => sendMessage(planId, { body }),
    onSuccess: (message) => {
      queryClient.setQueryData<ChatData>(QueryKeys.messages(planId), (current) => ({
        items: mergeMessages(current?.items ?? [], [message]),
        cursor: current?.cursor ?? null,
      }));
    },
  });
}
