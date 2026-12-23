---
name: design-rule
description: Ngôn ngữ thiết kế "Night Glass" của Together (nền tối Cinematic Night + Liquid Glass cho lớp nổi + phông nền theo chủ đề). Đọc và tuân theo trước khi tạo mới hoặc sửa bất kỳ màn hình hay component nào.
---

# Night Glass — quy tắc thiết kế của Together

**Đọc file này trước khi làm bất kỳ giao diện nào**, cùng với `liquid-glass-rule.md`. File này quy định *màu, chữ, khoảng cách, bo góc, thành phần, chuyển động, phông nền*. `liquid-glass-rule.md` quy định *cách dùng native và Liquid Glass*; khi hai file khác nhau ở cách vẽ thanh tab, header, sheet, nút nổi thì `liquid-glass-rule.md` thắng.

Tài liệu đầy đủ, có giải thích và bảng lệch: `../docs/07-design-language.md`. Màn mẫu để chép theo:

| Kiểu màn | Màn mẫu |
|---|---|
| Toàn màn hình nhập vai | `src/app/(tabs)/index.tsx` + `src/components/PlanFeedItem.tsx` |
| Danh sách dày | `src/app/(tabs)/my-plans.tsx` + `PlanRow.tsx`, `FilterChip.tsx`, `KeywordSearchField.tsx` |
| Trang cá nhân trên phông | `src/app/(tabs)/profile.tsx`, `src/app/account.tsx` |

## 1. Năm nguyên tắc

1. **Nội dung là nhân vật chính, kính chỉ là đồ nổi.** Ảnh, tiêu đề, thẻ, ô nhập là nội dung: màu đặc. Chỉ thứ *đè lên* nội dung mới là kính (`GlassSurface`, thanh tab, header native).
2. **Lime là hành động, kem là lựa chọn.** Đúng một nút `accent` (lime) mỗi màn. Trạng thái đang chọn (chip, tab) dùng `cream` + `onCream`, không bao giờ dùng lime.
3. **Chữ to, đậm, khít.** Tiêu đề weight `'800'`, letter-spacing âm. Chữ trên ảnh luôn có scrim *và* bóng chữ.
4. **Mọi thứ bấm được đều co nhẹ.** Bọc bằng `PressableScale`. Thứ bấm được cỡ nhỏ luôn là pill. Vùng chạm ≥ 44pt.
5. **Chỉ dùng token.** Màu, cỡ chữ, khoảng cách, bo góc, chuyển động lấy từ `src/constants/theme.ts` (và `backgrounds.ts` cho phông). Không viết mã hex hay số lẻ mới trong màn hình; nếu thiếu, thêm token vào `theme.ts` trước.

## 2. Chọn kiểu màn trước khi vẽ

| Kiểu màn | Nền | Lề ngang | Dùng khi |
|---|---|---|---|
| **Toàn màn hình** | Ảnh / bìa danh mục tràn viền | `Spacing.lg` (16) trái, `Spacing.md` (12) phải nếu có cụm nút | Nội dung chủ yếu là ảnh, vuốt từng trang |
| **Danh sách dày** | `Colors.background` phẳng | `Spacing.md` (12) | Danh sách thẻ, chip lọc, tìm kiếm |
| **Trang cá nhân / form / sheet** | Phông `theme.gradient` (trang cá nhân) hoặc `Colors.background` | `Spacing.xl` (24) | Hồ sơ, tài khoản, cài đặt, form, sheet |
| **Tạo / sửa buổi** | `PhotoBackdrop` theo ảnh bìa, giống trang chi tiết | `Spacing.lg` (16) | `PlanForm`: ảnh bìa + tên buổi gõ trên ảnh, thẻ `OnPhoto.surface` gom các ô nhập |

Màn mới không thuộc kiểu nào thì hỏi lại trước khi tự đặt nhịp mới.

## 3. Phân tầng nội dung và kính

Lớp từ dưới lên: **nền** (background / bìa danh mục / phông) → **nội dung** (ảnh, thẻ, chữ) → **scrim** (chỉ khi có chữ trên ảnh) → **kính** (lớp nổi).

- **Cùng thành phần, tầng khác nhau tuỳ vị trí.** Chip nằm *trên ảnh* → `GlassSurface interactive`; chip nằm *trong danh sách* → `FilterChip` (nền `surface`). Áp dụng tương tự cho nút tròn.
- **Thứ đang được chọn luôn là màu đặc** (`cream`), kể cả khi các chip cùng hàng là kính.
- **Nút chính không bao giờ là kính**, kể cả khi nằm trên ảnh (CTA "Xem chi tiết" của feed là lime đặc).
- **Trong kính chỉ có icon, nhãn ngắn hoặc eyebrow.** Không đặt đoạn văn, form hay thẻ vào kính.
- Nhiều khối kính đứng sát nhau → gom vào `GlassContainer`. Không lồng kính trong kính.

## 4. Màu

| Vai trò | Token |
|---|---|
| Nền màn | `Colors.background` |
| Thẻ, chip đặc, ô nhập | `Colors.surface` + viền `Colors.border` |
| Nút tròn đặc, badge, avatar chưa có ảnh | `Colors.surfaceElevated` (+ viền `borderStrong` nếu là nút) |
| Viền chip, vạch chia trong pill kính | `Colors.borderStrong` |
| Chữ chính / phụ / mờ | `text` / `textSecondary` / `textMuted` |
| Hành động chính | `accent` + `onAccent` |
| Đang chọn, tint thanh tab | `cream` + `onCream` |
| Trạng thái (còn chỗ, chờ duyệt, đã tham gia, đã đóng, lỗi / nguy hiểm) | `StatusColors.<trạng thái>` (xem dưới) |

- **Chữ trên ảnh luôn `Colors.text` (trắng).** Phân cấp bằng cỡ, weight, opacity (0.85), không dùng `textSecondary` trên ảnh.
- **Buổi không có ảnh** dùng bìa `planCover(category)`; trong thẻ thì hiện chữ cái đầu của danh mục trên bìa.
- **Trạng thái đã đóng** (đã huỷ, đã qua giờ): làm mờ cả thẻ `opacity: 0.55`, không đổi màu.
- **Màu trạng thái chỉ lấy từ `StatusColors`** trong `theme.ts`, không viết mã màu ở nơi khác. Mỗi trạng thái có `color`, `container`, `border`: `open` (xanh lá: còn chỗ), `pending` (vàng: chờ duyệt), `joined` (xanh dương: đã được nhận), `closed` (xám: đã đủ, đã qua, đã huỷ), `danger` (đỏ: lỗi, huỷ, xoá). Xanh lá **không** dùng cho "đang chờ".
- **Nền hoà theo ảnh** (trang chi tiết): `PhotoBackdrop`; thẻ và chữ phụ trên nền này dùng token `OnPhoto`, không dùng `surface` / `textSecondary`.
- Báo trạng thái trên trang chi tiết dùng `StatusPill` với `tone`; việc phụ (chat, chia sẻ, sửa, huỷ) gom vào `HeaderMenu`. Mỗi trạng thái chỉ nói một lần trên màn, không vẽ thành nút bị khoá.

## 5. Chữ

| Cấp | Cỡ / weight / letter-spacing |
|---|---|
| Tiêu đề hero trên ảnh | 40 (`FontSize.displayLg + 2`) / 800 / −1.2, lineHeight 44, tối đa 4 dòng |
| Tiêu đề màn danh sách | `displayLg` 38 / 800 / −1.4, có eyebrow phía trên |
| Tiêu đề màn nổi trên ảnh | 28 / 800 / −0.8 + bóng chữ |
| Tên người (Hồ sơ / Tài khoản) | `displayMd` 34 / 800 / −0.8 · `displayXs` 24 / 800 / −0.5 |
| Tiêu đề khối, tiêu đề sheet | `headline` 20 / 800 / −0.4 |
| Số liệu | `displayXs` 24 / 800 |
| Tiêu đề thẻ, nhãn hàng cài đặt | `input` 17 / 700, tối đa 2 dòng |
| Meta trên ảnh | `bodyStrong` 14 / 600 + bóng chữ, 1 dòng |
| Meta trong thẻ | `label` 13, `textSecondary`, 1 dòng |
| Nhãn chip | 14 / 700 (chip đặc) · 13 / 600 (chip kính) |
| Eyebrow | `Typography.eyebrow` (11 / 700 / +1.2, IN HOA); trong pill kính đổi màu sang `text` |

- Tiêu đề luôn weight `'800'`, letter-spacing âm (khoảng −3% cỡ chữ).
- **Chữ trên ảnh**: bóng chữ `textShadowColor: 'rgba(0,0,0,0.45)'`, offset `{0, 1}`, radius 6, *và* nằm trên scrim. Bóng chữ không thay được scrim. Ngoại lệ: tiêu đề trang chi tiết không cần bóng chữ vì chân ảnh tan dần vào nền và đã có `Gradients.titleScrim`.
- Luôn đặt `numberOfLines` cho tiêu đề và meta.

## 6. Khoảng cách và bo góc

- Thang `Spacing` 4px. Giữa các khối lớn: `xl` (24). Giữa các phần trong một khối: `lg` (16). Giữa phần tử cùng nhóm (chip–chip, eyebrow–tiêu đề): `sm` (8). Giữa các thẻ trong danh sách: `md` (12).
- Danh sách nằm dưới thanh tab: `paddingBottom: Layout.tabBarClearance`.
- **Bo góc theo diện tích**: nút, chip, pill, ô tìm kiếm, nút tròn, avatar, badge → `Radius.pill`; thẻ lớn → `Radius.lg`; thumbnail trong thẻ, thẻ số liệu nhỏ → `Radius.md`; trang toàn màn hình → 0.
- Ảnh trong thẻ bo nhỏ hơn thẻ một bậc (`md` trong `lg`).

## 7. Thành phần (dùng lại, đừng viết lại)

| Thành phần | Dùng | Quy cách |
|---|---|---|
| Nút chính đầy đủ | `PrimaryButton` | Rộng hết khung, lime, mũi tên phải. Form, sheet |
| Nút Huỷ / xác nhận ở đầu sheet nhập liệu | `SheetHeaderActions` | Header native. Nút xác nhận nền `theme.tint`, tắt khi chưa đủ thông tin; không đặt thêm nút chính ở cuối form |
| Nút chính gọn trên ảnh | Theo CTA trong `PlanFeedItem` | Ôm nội dung, pill lime, chữ 14/800, chevron phải |
| Chip trong danh sách | `FilterChip` | Có thể kèm `count`. Nhóm chọn-một và nhóm bật/tắt dùng cùng hình thức |
| Chip trên ảnh | `GlassSurface interactive` trong `GlassContainer` | Đang chọn: `View` nền `cream` |
| Pill thông tin trên ảnh | `PlanKindPill` | `[chấm còn chỗ] NHÃN │ DANH MỤC`, eyebrow trắng |
| Nút tròn kính | `GlassSurface interactive` | 52 trong cụm hành động (icon 24, nhãn 12/700 bên dưới); 44 cho nút nổi đơn |
| Vuốt trái hàng danh sách | `SwipeActionRow` | Một nút phụ, nền `tone.surface` theo phông + viền `borderStrong`; phải có `accessibilityActions` tương đương |
| Thẻ buổi | `PlanRow` | Không khung, thumbnail 136 (3:2) bo `sm`, tiêu đề 2 dòng; chạm cả thẻ mở chi tiết, vuốt trái ra Vào chat |
| Ảnh nhỏ của buổi | `PlanThumbnail` | Ảnh hoặc ô màu danh mục, bo `sm`; kích thước do nơi dùng đặt |
| Yêu cầu tham gia | `JoinRequestRow` | Avatar, tên, lời nhắn, Từ chối / Duyệt (kem); đặt trong thẻ, không tự có khung |
| Ô tìm kiếm | `KeywordSearchField` | Pill cao ≥ 54, nền `surface`. Không dùng kính |
| Nhãn trạng thái | `StatusPill` | `tone` lấy màu từ `StatusColors`, nhỏ, căn giữa, chỉ để đọc |
| Menu ba chấm trên header | `HeaderMenu` | Menu native; việc phá huỷ đặt cuối, `destructive` |
| Thẻ thành viên | `PlanMembersCard` | Số người · số chỗ, avatar + tên, ghế trống viền đứt |
| Avatar | `Avatar` | Avatar "nhân vật chính" có vòng viền: Hồ sơ trắng 3pt, chủ buổi trên feed 2pt `theme.tint`; hành động phụ là badge tròn 26 màu `theme.tint` |
| Trạng thái tải / lỗi / rỗng | `LoadingView`, `ErrorView`, `EmptyView` | Bắt buộc với mọi màn có dữ liệu |

Cần biến thể mới: mở rộng component sẵn có bằng prop, không chép style sang màn khác.

## 8. Ảnh và scrim

- Lớp: bìa `planCover()` → `expo-image` (`contentFit="cover"`, `cachePolicy="memory-disk"`, `transition` 150–300, `recyclingKey`) → scrim → chữ/kính.
- Scrim dưới cho chữ ở chân ảnh: trong suốt ở 35% trên, tối dần tới đen 85% ở đáy (xem `BOTTOM_SCRIM` trong `PlanFeedItem`). Ảnh nhỏ hơn dùng `Gradients.photoScrim`.
- Scrim trên cho tiêu đề/chip nổi: đen 55% → trong suốt, vẽ **một lần cho cả màn**, không lặp theo từng trang.
- Danh sách ảnh lớn: tải trước ảnh vài item kế tiếp (`Image.prefetch`).

## 9. Chuyển động

- Bấm: `PressableScale` mặc định `Motion.pressScale` (0.97); bề mặt lớn như `PrimaryButton` dùng `Motion.pressScaleLarge` (0.98). Spring `Motion.pressSpring`.
- **Không co cả trang toàn màn hình**: vùng bấm phủ cả trang dùng `Pressable` thường.
- Vào màn: khối đầu trang `FadeInDown.duration(Motion.enterScreen)`. Mở/thu khối: `FadeIn.duration(200)`.
- Kính bấm được đặt `interactive` để iOS 26 tự phản hồi chạm.
- Feed vuốt trang: `pagingEnabled` + `disableIntervalMomentum` + `decelerationRate="fast"`, chiều cao trang đo bằng `onLayout`.
- Không dùng chuyển động trang trí lặp lại.

## 10. Phông nền theo chủ đề

- Áp dụng cho **trang cá nhân** (hiện là Hồ sơ, Tài khoản). Khám phá và danh sách giữ nền `Colors.background`, trừ khi Hưng yêu cầu khác.
- Màn theo chủ đề: `const { theme } = useBackgroundTheme();` rồi vẽ `LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]}` phủ cả màn.
- **Đổi theo `theme`**: nền thẻ (`theme.surface`), viền thẻ (`theme.border`), chữ phụ (`theme.textSecondary`), icon nhỏ / màu nhấn (`theme.tint`), viền nút phụ, màu vòng xoay kéo-tải-lại.
- **Không đổi theo `theme`**: chữ chính (`Colors.text`), `danger`, nút chính lime.
- Thêm phông có sẵn: thêm vào `BackgroundPresets` trong `backgrounds.ts`, dùng lại `tintedSurface` / `tintedBorder` / `tintedTextSecondary`. Không sửa phông `default` (phải giữ đúng Cinematic Night).

## 11. Không được làm

- Dùng lime cho trạng thái đang chọn, hoặc có hơn một nút lime trên một màn.
- Đặt kính lên thẻ, ô nhập, đoạn văn; dùng kính cho chip/nút nằm trong danh sách.
- Chữ trên ảnh không có scrim, hoặc chữ xám `textSecondary` trên ảnh.
- Viết mã hex, cỡ chữ, khoảng cách mới ngay trong màn hình thay vì token.
- Chép style thẻ / chip / nút sang màn khác thay vì dùng component.
- Dùng `Dimensions` để tính chiều cao trang toàn màn hình.

## 12. Checklist trước khi xong một màn hình

- [ ] Đã chọn kiểu màn (mục 2) và đúng lề ngang
- [ ] Nội dung đặc, lớp nổi là kính; thứ đang chọn là kem đặc
- [ ] Đúng một nút lime
- [ ] Tiêu đề 800 + letter-spacing âm; chữ trên ảnh có scrim + bóng chữ
- [ ] Mọi thứ bấm được bọc `PressableScale`, vùng chạm ≥ 44
- [ ] Có đủ tải / lỗi / rỗng; danh sách chừa `Layout.tabBarClearance`
- [ ] Trang cá nhân lấy màu từ `useBackgroundTheme().theme`
- [ ] Không có mã màu hay số lẻ mới ngoài `theme.ts`
- [ ] Đã qua checklist của `liquid-glass-rule.md`
