import * as SecureStore from 'expo-secure-store';

import type { CustomBackground } from '@/constants/backgrounds';

const KEY = 'background_theme';

export type BackgroundPrefs = {
  selectedId: string;
  customs: CustomBackground[];
};

function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
}

/**
 * Đọc phông nền đã chọn trên máy. Dữ liệu hỏng hoặc chưa lưu thì trả về null (dùng mặc định).
 * Dùng SecureStore vì app đã có sẵn, giá trị rất nhỏ (vài trăm byte), khỏi thêm thư viện lưu trữ mới.
 */
export async function loadBackgroundPrefs(): Promise<BackgroundPrefs | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { selectedId, customs } = parsed as Record<string, unknown>;
    if (typeof selectedId !== 'string' || !Array.isArray(customs)) return null;
    const validCustoms = customs.filter(
      (item): item is CustomBackground =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CustomBackground).id === 'string' &&
        isHex((item as CustomBackground).top) &&
        isHex((item as CustomBackground).bottom),
    );
    return { selectedId, customs: validCustoms };
  } catch {
    return null;
  }
}

export async function saveBackgroundPrefs(prefs: BackgroundPrefs): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(prefs));
  } catch {
    // Lưu hỏng chỉ mất lựa chọn ở lần mở sau, không cần báo người dùng.
  }
}
