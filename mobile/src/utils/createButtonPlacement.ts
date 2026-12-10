import { Platform } from 'react-native';

/**
 * Cách đặt nút "+" (tạo buổi mới) cạnh thanh tab, tuỳ khả năng của hệ điều hành:
 * - `prominent`: iOS 27+. Tab "tạo" được UIKit tách ra thành nút tròn Liquid Glass riêng bên phải thanh tab
 *   (`UITabBarController.prominentTabIdentifier`).
 * - `search`: iOS 26.1 đến 26.x. Chưa có `prominent`, nhưng UIKit luôn tách tab vai trò `search` ra nút tròn
 *   riêng bên phải, nên mượn vai trò này cho tab "tạo" (đã chặn chọn tab nên không mở ô tìm kiếm).
 * - `floating`: iOS cũ và Android. Thanh tab native không có chỗ cho nút tách riêng, nên màn Khám phá
 *   tự vẽ nút tròn glass nổi phía trên thanh tab, sát lề phải.
 */
export type CreateButtonPlacement = 'prominent' | 'search' | 'floating';

function iosVersion(): { major: number; minor: number } | null {
  if (Platform.OS !== 'ios') return null;
  const [major = 0, minor = 0] = String(Platform.Version)
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
  return { major, minor };
}

function detectPlacement(): CreateButtonPlacement {
  const version = iosVersion();
  if (!version) return 'floating';
  if (version.major >= 27) return 'prominent';
  if (version.major === 26 && version.minor >= 1) return 'search';
  return 'floating';
}

// Phiên bản hệ điều hành không đổi khi app đang chạy: tính một lần.
export const createButtonPlacement: CreateButtonPlacement = detectPlacement();
