import type { User } from './user';

export type LoginRequest = {
  username: string;
  password: string;
};

export type RegisterRequest = {
  username: string;
  password: string;
  displayName: string;
};

/** Đăng ký và đăng nhập trả về cùng một dạng. */
export type AuthResponse = {
  token: string;
  user: User;
};
