import { isAxiosError } from 'axios';

import { Strings } from '@/constants/strings';
import type { ApiErrorBody } from '@/types/api';

/** Mã lỗi server (docs/03-api.md) → câu tiếng Việt cho người dùng. */
const MESSAGE_BY_CODE: Record<string, string> = {
  UNAUTHORIZED: Strings.errors.wrongCredentials,
  USERNAME_TAKEN: Strings.errors.usernameTaken,
  VALIDATION_ERROR: Strings.errors.validation,
  NOT_FOUND: Strings.errors.notFound,
  FORBIDDEN: Strings.errors.forbidden,
  ALREADY_REQUESTED: Strings.errors.alreadyRequested,
  PLAN_FULL: Strings.errors.planFull,
  PLAN_CLOSED: Strings.errors.planClosed,
  CANNOT_JOIN_OWN_PLAN: Strings.errors.cannotJoinOwnPlan,
  REQUEST_NOT_PENDING: Strings.errors.requestNotPending,
  FILE_TOO_LARGE: Strings.errors.fileTooLarge,
  CAPACITY_BELOW_MEMBERS: Strings.errors.capacityBelowMembers,
};

/** Đổi một lỗi bất kỳ (từ axios hoặc từ dữ liệu giả) thành câu hiển thị được. */
export function getErrorMessage(error: unknown): string {
  if (!isAxiosError<ApiErrorBody>(error)) return Strings.errors.unknown;

  if (error.code === 'ECONNABORTED') return Strings.errors.timeout;
  // Không có response nghĩa là request không tới được server (mất mạng, sai IP...).
  if (error.response === undefined) return Strings.errors.network;

  const code = error.response.data?.error?.code;
  return (code !== undefined && MESSAGE_BY_CODE[code]) || Strings.errors.unknown;
}
