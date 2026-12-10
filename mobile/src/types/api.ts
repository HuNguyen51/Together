/** Mọi lỗi từ server có dạng `{ error: { code, message } }` (docs/03-api.md). */
export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};
