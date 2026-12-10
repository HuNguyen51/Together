import { Redirect } from 'expo-router';

/**
 * Route giữ chỗ cho nút "+" tách riêng cạnh thanh tab (xem `src/app/(tabs)/_layout.tsx`).
 * Tab này bị chặn chọn: bấm vào chỉ mở form tạo buổi (/plans/new), không bao giờ hiện màn này.
 * Nếu vẫn tới được đây (deep link), đưa người dùng về màn Khám phá.
 */
export default function CreateTabPlaceholder() {
  return <Redirect href="/" />;
}
