/** Người dùng như server trả về (docs/03-api.md). */
export type User = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
};

/** Body của PATCH /me. Chỉ gửi trường đã đổi; `bio`, `avatarKey` gửi chuỗi rỗng = xoá. */
export type UpdateProfileRequest = {
  displayName?: string;
  bio?: string;
  /** `key` nhận từ POST /plan-images. */
  avatarKey?: string;
};

/** Thông tin rút gọn của một người, đi kèm plan (host, thành viên). */
export type UserSummary = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};
