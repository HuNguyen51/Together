import * as SecureStore from 'expo-secure-store';

import type { User } from '@/types/user';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

/** Lưu token và thông tin người dùng vào kho bảo mật của máy (Keychain / Keystore). */
export async function saveSession(token: string, user: User): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

/** Đọc phiên đăng nhập đã lưu. Trả về null nếu chưa đăng nhập. */
export async function loadSession(): Promise<{ token: string; user: User } | null> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const userJson = await SecureStore.getItemAsync(USER_KEY);
  if (token === null || userJson === null) return null;
  return { token, user: JSON.parse(userJson) as User };
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
}
