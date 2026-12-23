import type { MyPlansTime } from '@/types/plan';

/**
 * Key của mọi query, để một chỗ cho dễ làm mới đúng chỗ sau khi gửi / duyệt yêu cầu.
 * Key là tiền tố: invalidate `['plans']` làm mới mọi danh sách Khám phá (mọi bộ lọc).
 */
export const QueryKeys = {
  me: ['me'] as const,
  plans: ['plans'] as const,
  /** Tiền tố chung của mọi trang chi tiết buổi. */
  planDetails: ['plan'] as const,
  plan: (id: string) => ['plan', id] as const,
  myPlans: ['my-plans'] as const,
  /** Buổi của tôi có lọc thời gian. Không lọc dùng đúng `myPlans` (Hồ sơ đếm số buổi từ đó). */
  myPlansByTime: (time: MyPlansTime | null) => (time ? (['my-plans', time] as const) : (['my-plans'] as const)),
  joinRequests: (planId: string) => ['join-requests', planId] as const,
  /** Yêu cầu đang chờ trên mọi buổi tôi tạo (M-14, dòng nhắc và số trên tab Buổi của tôi). */
  myJoinRequests: ['my-join-requests'] as const,
  messages: (planId: string) => ['messages', planId] as const,
};
