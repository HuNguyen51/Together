import { create, isAxiosError } from 'axios';

import { API_TIMEOUT_MS, API_URL } from '@/constants/config';

/** Một axios instance dùng chung cho mọi request tới backend. */
export const api = create({
  baseURL: API_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

// Token hiện tại. AuthContext gọi setAuthToken mỗi khi đăng nhập / đăng xuất.
let authToken: string | null = null;
// Hàm AuthContext đăng ký để được gọi khi server trả 401 (token hết hạn / sai).
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// Tự gắn "Authorization: Bearer <token>" vào mọi request khi đã đăng nhập.
api.interceptors.request.use((config) => {
  if (authToken !== null) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

// Nhận 401 khi đang đăng nhập nghĩa là token không còn dùng được → đăng xuất.
// (401 lúc chưa đăng nhập là sai mật khẩu, để màn hình tự báo lỗi.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (isAxiosError(error) && error.response?.status === 401 && authToken !== null) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);
