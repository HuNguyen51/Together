/** Người dùng như server trả về (docs/03-api.md). */
export type User = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
};

/** Thông tin rút gọn của một người, đi kèm plan (host, thành viên). */
export type UserSummary = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};
