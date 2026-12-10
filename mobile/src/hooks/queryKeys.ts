/**
 * Key của mọi query, để một chỗ cho dễ làm mới đúng chỗ sau khi gửi / duyệt yêu cầu.
 * Key là tiền tố: invalidate `['plans']` làm mới mọi danh sách Khám phá (mọi bộ lọc).
 */
export const QueryKeys = {
  me: ['me'] as const,
  plans: ['plans'] as const,
  plan: (id: string) => ['plan', id] as const,
  myPlans: ['my-plans'] as const,
  joinRequests: (planId: string) => ['join-requests', planId] as const,
  messages: (planId: string) => ['messages', planId] as const,
};
