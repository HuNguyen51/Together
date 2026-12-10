/**
 * Cấu hình chung của app.
 *
 * API_URL đọc từ file `.env` (biến EXPO_PUBLIC_API_URL). Khi chạy trên điện thoại thật,
 * `localhost` là chính điện thoại, nên phải dùng IP LAN của máy tính, ví dụ http://192.168.1.10:3000/api
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api';

/** Thời gian tối đa chờ server trả lời (ms). */
export const API_TIMEOUT_MS = 10_000;
