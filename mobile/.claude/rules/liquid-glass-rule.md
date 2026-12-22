---
name: liquid-glass-rule
description: Ưu tiên ngôn ngữ thiết kế Liquid Glass và thành phần native của iOS khi dựng giao diện. Đọc và tuân theo trước khi tạo mới hoặc sửa bất kỳ màn hình, component, thanh điều hướng nào.
---

# Liquid Glass — ưu tiên giao diện native của iOS

**Đọc file này trước khi làm bất kỳ giao diện nào**, cùng với `design-rule.md` (ngôn ngữ "Night Glass": màu, chữ, khoảng cách, bo góc, thành phần, phông nền; token trong `src/constants/theme.ts`). Khi hai file khác nhau ở cách vẽ thanh điều hướng, nút nổi, sheet: **file này thắng**. Màu, chữ, khoảng cách vẫn theo `design-rule.md`.

## 1. Nguyên tắc

1. **Native trước, tự vẽ sau.** Nếu hệ điều hành đã có thành phần đó (tab bar, header, sheet, menu, switch, picker), dùng bản native. iOS 26 tự cho nó hiệu ứng Liquid Glass; Android tự dùng Material. Chỉ tự vẽ khi native không làm được điều sản phẩm cần, và ghi lý do bằng comment.
2. **Glass chỉ cho lớp nổi.** Liquid Glass dành cho thứ nằm *trên* nội dung: thanh tab, header, nút tròn nổi, pill/badge/chip đè lên ảnh, thanh công cụ, sheet. Không dùng glass cho nội dung chính (card, row danh sách, ô nhập, đoạn văn).
   - **Cùng một thành phần, tầng khác nhau tuỳ vị trí:** chip lọc nằm trên ảnh (feed Khám phá) là glass; chip lọc nằm trong danh sách (Buổi của tôi) là `FilterChip` nền đặc.
   - **Thứ đang được chọn luôn là màu đặc** (`cream`), kể cả khi các chip cùng hàng là glass. Ngoại lệ: hàng chip Khám phá theo phông nền, chip đang chọn đặc `theme.tint`, chip khác `AccentGlass`.
3. **Luôn có đường lui.** Liquid Glass chỉ có trên iOS 26+. Mọi chỗ dùng glass phải có fallback chạy đúng trên iOS cũ và Android (xem mục 3).
4. **Không chồng glass lên glass.** Một lớp glass không nằm trong một lớp glass khác. Nhiều phần tử glass gần nhau thì gom vào `GlassContainer`.
5. **Giữ một điểm nhấn.** Nút hành động chính của màn hình là kính **nhuộm lime** qua `AccentGlass` (iOS 26+: `GlassView` `tintColor` lime; iOS cũ / Android: lime đặc). Không dùng kính trong suốt không nhuộm cho nút chính. (Đổi 21/12 theo yêu cầu của Hưng.)

## 2. Thành phần dùng cho từng việc

| Việc | Dùng | Ghi chú |
|---|---|---|
| Thanh tab | `NativeTabs` từ `expo-router/native-tabs` | Đã áp dụng ở `src/app/(tabs)/_layout.tsx`. Không tự vẽ tab bar. Icon: `sf` cho iOS, `md` cho Android |
| Header màn hình con | `Stack` header native của expo-router (`headerTransparent`, `headerLargeTitle`, `headerBlurEffect` khi cần) | Không tự vẽ thanh header bằng `View` |
| Sheet / hộp thoại | `Stack.Screen` với `presentation: 'formSheet'` hoặc `'modal'` | Không tự làm bottom sheet nếu native đủ dùng |
| Nút tròn nổi, pill/chip trên ảnh, thanh công cụ nổi | `GlassSurface` (`src/components/GlassSurface.tsx`) | Đã bọc sẵn `GlassView` + kiểm tra `isLiquidGlassAvailable()` + fallback. Dùng lại, đừng viết lại |
| Nhiều phần tử glass đứng cạnh nhau | `GlassContainer` từ `expo-glass-effect` | Để các khối glass hoà vào nhau như iOS (hàng chip, cụm nút phải của feed) |
| Nút "+" tạo buổi | `GlassSurface` tròn 40pt cố định ở cuối hàng chip lọc của Khám phá (không còn tiêu đề lớn) | Mọi nền tảng. Tab `create` trong `NativeTabs` để `hidden`. Thanh tab có 3 tab, chỉ hiện biểu tượng (nhãn `hidden`, đọc qua `accessibilityLabel`) |

Cả `expo-router` và `expo-glass-effect` đã có sẵn trong `package.json` và chạy được trên Expo Go. Trước khi dùng API nào, đọc type trong `node_modules` hoặc docs đúng phiên bản SDK (xem `AGENTS.md`), vì API Expo đổi theo từng SDK.

## 3. Mẫu code có fallback

```tsx
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

// iOS 26+: Liquid Glass thật. iOS cũ / Android: glass phẳng của Cinematic Night (trắng 12% + viền 16%).
const canUseLiquidGlass = isLiquidGlassAvailable();

export function FloatingCircle({ children }: { children: React.ReactNode }) {
  if (canUseLiquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" isInteractive style={styles.circle}>
        {children}
      </GlassView>
    );
  }
  return <View style={[styles.circle, styles.fallback]}>{children}</View>;
}

const styles = StyleSheet.create({
  circle: { width: 34, height: 34, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  fallback: { backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.borderStrong },
});
```

- Fallback dùng đúng token `Colors.glass` + `Colors.borderStrong`, không blur (blur trên list đang cuộn làm rớt frame trên Android tầm trung).
- Gọi `isLiquidGlassAvailable()` một lần ở cấp module, không gọi trong render.
- Header trong suốt chỉ trên iOS. Android dùng header đặc `Colors.background` để tiêu đề không đè nội dung. iOS cũ cần `headerBlurEffect`; iOS 26 thì không (hệ thống tự làm mờ mép trên, thêm vào sẽ chồng hai lớp mờ).
- `GlassView` không cần thêm màu nền hay viền: để hệ thống tự vẽ. Chỉ dùng `tintColor` khi thật sự cần nhấn màu.
- Người dùng bật "Giảm độ trong suốt" (Reduce Transparency) thì iOS tự xử lý; không cần tự kiểm tra trừ khi có lý do.

## 4. Không được làm

- Tự vẽ tab bar, header, sheet khi bản native làm được.
- Giả Liquid Glass bằng `expo-blur` + gradient trên iOS 26: dùng `GlassView` thật.
- Dùng `GlassView` mà không có fallback cho iOS cũ / Android.
- Đặt glass lên nội dung chính (card, row, form, ô tìm kiếm) hoặc lồng glass trong glass.
- Dùng glass cho trạng thái đang chọn hoặc cho nút hành động chính.
- Đặt chữ trực tiếp lên ảnh mà không có scrim, kể cả khi nút trên ảnh đã là glass.

## 5. Checklist trước khi xong một màn hình

- [ ] Đã đọc file này, `design-rule.md` và token trong `src/constants/theme.ts`
- [ ] Tab, header, sheet dùng bản native
- [ ] Mọi lớp nổi dùng `GlassView` khi `isLiquidGlassAvailable()`, có fallback glass phẳng
- [ ] Không có glass trên nội dung chính, không glass lồng glass
- [ ] Thứ đang chọn là `cream` đặc, không phải glass
- [ ] Vẫn đúng một nút `accent` trên màn hình
- [ ] `npx tsc --noEmit` và `npx expo lint` sạch
