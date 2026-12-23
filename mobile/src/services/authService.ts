import type { AuthResponse, LoginRequest, RegisterRequest } from '@/types/auth';
import type { UpdateProfileRequest, User } from '@/types/user';

import { api } from './api';

/** POST /auth/login */
export async function login(body: LoginRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/login', body);
  return response.data;
}

/** POST /auth/register */
export async function register(body: RegisterRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/register', body);
  return response.data;
}

/** GET /me 🔒 — người dùng đang đăng nhập. Dùng để kiểm tra token đã lưu còn dùng được. */
export async function getMe(): Promise<User> {
  const response = await api.get<User>('/me');
  return response.data;
}

/** PATCH /me 🔒 — sửa hồ sơ của tôi, trả về hồ sơ sau khi sửa. */
export async function updateMe(body: UpdateProfileRequest): Promise<User> {
  const response = await api.patch<User>('/me', body);
  return response.data;
}
