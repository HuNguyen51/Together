# 07 — Ngôn ngữ thiết kế "Night Glass"

Tài liệu này tổng kết ngôn ngữ thiết kế rút ra từ các màn vừa làm lại trong `mobile/`: **Khám phá** (feed vuốt toàn màn hình), **Buổi của tôi**, **Hồ sơ** và **Tài khoản**. Nó mô tả code *đang chạy*, không phải bản vẽ mong muốn. Khi code và tài liệu lệch nhau, sửa tài liệu cho khớp code (hoặc ghi lệch vào mục 12).

"Night Glass" là tên gọi tạm: **Cinematic Night** (nền tối, token trong `src/constants/theme.ts`) + **Liquid Glass** cho lớp nổi (`.claude/rules/liquid-glass-rule.md`) + **Phông nền theo chủ đề** cho các trang cá nhân (`src/constants/backgrounds.ts`).

> Nguồn đọc: `src/app/(tabs)/index.tsx`, `PlanFeedItem.tsx`, `GlassSurface.tsx`, `src/app/(tabs)/my-plans.tsx`, `PlanRow.tsx`, `FilterChip.tsx`, `KeywordSearchField.tsx`, `src/app/(tabs)/profile.tsx`, `src/app/account.tsx`, `backgrounds.ts`, `useBackgroundTheme.ts`, `BackgroundPicker.tsx`, `BackgroundSheet.tsx`, `PressableScale.tsx`, `PrimaryButton.tsx`, `theme.ts`, `src/app/(tabs)/_layout.tsx`. Các màn này có thể vẫn đang được sửa ở thread khác.

---

## 1. Năm ý chính

1. **Nội dung là nhân vật chính, kính chỉ là đồ nổi.** Ảnh, tiêu đề, thẻ là tầng nội dung. Chỉ thứ *đè lên* nội dung (pill trên ảnh, nút tròn, thanh tab, header) mới là kính.
2. **Ba kiểu màn, ba "nhịp":**
   - **Toàn màn hình nhập vai** (Khám phá): ảnh tràn viền, chữ cực to, nút kính nổi.
   - **Danh sách dày** (Buổi của tôi): nền tối phẳng, thẻ to, lề hẹp 12pt.
   - **Trang cá nhân** (Hồ sơ, Tài khoản): phông gradient người dùng chọn, thẻ mờ đổi tông theo phông.
3. **Một điểm nhấn lime cho mỗi màn.** Lime `accent` chỉ dành cho hành động chính. Trạng thái "đang chọn" dùng **kem `cream`**, không dùng lime.
4. **Chữ to, đậm, khít.** Tiêu đề màn và tiêu đề buổi dùng weight 800, letter-spacing âm. Chữ trên ảnh luôn có scrim + bóng chữ.
5. **Mọi thứ bấm được đều co nhẹ.** Bọc bằng `PressableScale`, hình dạng pill hoặc bo lớn.

---

## 2. Hai tầng: nội dung và kính

| Tầng | Gồm | Vẽ bằng | Ví dụ trong code |
|---|---|---|---|
| **Nền** | Màu nền màn, bìa gradient theo danh mục, phông gradient chủ đề | `Colors.background`, `planCover()`, `theme.gradient` | `PlanFeedItem` (bìa), `profile.tsx` (phông) |
| **Nội dung** | Ảnh, tiêu đề, meta, thẻ, ô tìm kiếm, chip lọc trong danh sách, form | Màu đặc: `surface`, `surfaceElevated`, `theme.surface` + viền `border` | `PlanRow`, `FilterChip`, `KeywordSearchField`, thẻ số liệu Hồ sơ |
| **Scrim** | Gradient tối giữa ảnh và chữ | `LinearGradient` | Scrim trên của feed, `BOTTOM_SCRIM` của trang feed |
| **Kính (nổi)** | Thanh tab, header, pill trên ảnh, nút tròn nổi, chip lọc *nằm trên ảnh* | `NativeTabs`, `Stack` header, `GlassSurface`, `GlassContainer` | Cụm nút phải của feed, pill "Có lịch · CÀ PHÊ" |

### Quy tắc phân tầng

- **Cùng một thành phần có thể là kính hoặc đặc, tuỳ nó nằm ở đâu.** Chip lọc danh mục ở Khám phá nằm trên ảnh → kính. Chip lọc ở Buổi của tôi nằm trong danh sách → đặc (`FilterChip`).
- **Trạng thái "đang chọn" luôn là đặc**, kể cả khi các chip khác là kính: chip đang chọn ở Khám phá là `View` nền đặc. Riêng hàng chip Khám phá theo phông nền (Hồ sơ): chip đang chọn nền đặc `theme.tint` chữ `onAccent`, chip còn lại `AccentGlass` chữ màu nhấn (thay đổi 22/12 theo yêu cầu).
- **Kính không lồng kính.** Nhiều khối kính đứng sát nhau thì gom vào `GlassContainer` (hàng chip ở Khám phá, cụm nút phải của feed).
- **Kính không chứa nội dung dài.** Trong kính chỉ có icon, nhãn ngắn hoặc eyebrow.
- **Nút hành động chính là kính nhuộm lime** (đổi 21/12 theo yêu cầu của Hưng): iOS 26 dùng Liquid Glass có `tintColor` lime, phản hồi khi chạm (`AccentGlass`); iOS cũ / Android giữ lime đặc.

---

## 3. Màu

Toàn bộ lấy từ `Colors` trong `theme.ts`. Không có chế độ sáng.

| Vai trò | Token | Giá trị | Dùng cho |
|---|---|---|---|
| Nền màn | `background` | `#08090B` | Nền mọi màn, nền trang feed khi chưa có ảnh |
| Thẻ | `surface` | `#141619` | `PlanRow`, chip đặc, ô tìm kiếm |
| Thẻ nổi / nút phụ | `surfaceElevated` | `#1D2026` | Nút chat tròn trong thẻ, badge trạng thái, avatar chưa có ảnh |
| Viền mảnh | `border` | trắng 8% | Viền thẻ, ô tìm kiếm |
| Viền rõ | `borderStrong` | trắng 16% | Viền chip, nút tròn đặc, fallback kính, vạch chia trong pill |
| Kính phẳng (fallback) | `glass` | trắng 12% | Nền `GlassSurface` khi không có Liquid Glass |
| Chữ chính / phụ / mờ | `text` / `textSecondary` / `textMuted` | `#FFF` / `#9AA1AA` / `#828A94` | Tiêu đề / meta / eyebrow, số đếm, icon phụ |
| **Hành động chính** | `accent` + `onAccent` | lime `#C8F14E` / `#0A0F02` | Chỉ nút chính: CTA feed, `PrimaryButton` |
| **Đang chọn** | `cream` + `onCream` | `#EFE6D4` / `#16130E` | Chip đang chọn, màu tint của tab bar |
| Trạng thái | `StatusColors` | xem bảng dưới | Mọi chỗ báo trạng thái |

**Bộ màu trạng thái (`StatusColors`)**, nguồn duy nhất, mỗi trạng thái có `color` / `container` (nền nhạt) / `border`:

| Trạng thái | Màu | Dùng cho |
|---|---|---|
| `open` | xanh lá `#3DDC84` | Còn chỗ: chấm trong pill, "còn 2 chỗ", số người trong `PlanRow` (chỉ buổi còn mở) |
| `pending` | vàng `#FFC45C` | Đang chờ duyệt |
| `joined` | xanh dương `#6CB6FF` | Đã được nhận vào buổi |
| `closed` | xám `#9AA1AA` | Đã đủ, đã diễn ra, đã huỷ |
| `danger` | đỏ `#FF6B6B` | Lỗi, huỷ buổi, đăng xuất, xoá |

`textMuted` đạt tương phản ≥ 4,5:1 trên `background`, `surface` và `surfaceElevated`, nên dùng được cho chữ nhỏ.

### Quy tắc màu

- **Lime = hành động, kem = lựa chọn.** Không dùng lime cho chip/tab đang chọn; không dùng kem cho nút chính.
- **Chữ trên ảnh luôn trắng thuần** (`Colors.text`), kể cả meta; độ phân cấp tạo bằng cỡ/weight/opacity (`hostName` opacity 0.85), không bằng `textSecondary` (xám trên ảnh khó đọc).
- **Bìa theo danh mục** (`PlanCovers`, 2 màu tối) là nền dự phòng dưới ảnh, và là ô màu trong `PlanRow` khi buổi không có ảnh (kèm chữ cái đầu của danh mục).
- **Trạng thái "đã đóng"** (đã huỷ, đã qua giờ) làm mờ cả thẻ `opacity: 0.55` thay vì đổi màu.

---

## 4. Chữ

Cỡ chữ lấy từ `FontSize`. Font hệ thống (SF Pro / Roboto).

| Cấp | Cỡ / weight / tracking | Dùng ở |
|---|---|---|
| **Tiêu đề hero trên ảnh** | 40 / 800 / −1.2, lineHeight 44, tối đa 4 dòng | Tiêu đề buổi trên feed |
| **Tiêu đề màn (lớn)** | 38 / 800 / −1.4 | Buổi của tôi |
| **Tên người** | 34 / 800 / −0.8 (Hồ sơ), 24 / 800 / −0.5 (Tài khoản) | Hồ sơ, Tài khoản |
| **Tiêu đề màn nổi trên ảnh** | 28 / 800 / −0.8 + bóng chữ | "Khám phá" |
| Tiêu đề khối | 20 / 800 / −0.4 | "Ảnh", tiêu đề sheet |
| Số liệu | 24 / 800 | Thẻ số liệu Hồ sơ |
| Tiêu đề thẻ / nhãn hàng | 17 / 700 | `PlanRow` (2 dòng), hàng cài đặt |
| Meta trên ảnh | 14 / 600 + bóng chữ | Giờ, địa chỉ trên feed |
| Meta trong thẻ | 13 / 400 `textSecondary` | Giờ · khu vực trong `PlanRow` |
| Nhãn chip | 14 / 700 (chip đặc), 13 / 600 (chip kính) | |
| **Eyebrow** | 11 / 700 / +1.2, IN HOA | Trên tiêu đề màn, trong pill kính, nhãn thẻ số liệu |
| Nhãn nút tròn | 12 / 700 | Dưới nút trong cụm phải của feed |

### Quy tắc chữ

- **Tiêu đề luôn weight 800 và letter-spacing âm**, càng to càng âm nhiều (khoảng −3% cỡ chữ).
- **Eyebrow đi cùng tiêu đề** ở màn danh sách (`Typography.eyebrow`). Trong pill kính, eyebrow đổi sang màu trắng.
- **Chữ trên ảnh**: thêm `textShadow` (đen 45%, offset y 1, radius 6) *và* nằm trên scrim. Bóng chữ không thay scrim. Ngoại lệ: tiêu đề trang chi tiết không có bóng chữ vì chân ảnh tan dần vào nền và đã có `Gradients.titleScrim`.
- **Giới hạn dòng rõ ràng**: tiêu đề feed 4 dòng, tiêu đề thẻ 2 dòng, meta 1 dòng.

---

## 5. Khoảng cách và lề

Thang 4px trong `Spacing`: 4 · 8 · 12 · 16 · 24 · 32 · 48.

| Kiểu màn | Lề ngang | Lý do |
|---|---|---|
| Toàn màn hình (Khám phá) | **16** trái, 12 phải (cụm nút) | Nội dung tràn ảnh, cần gần mép hơn chuẩn |
| Danh sách dày (Buổi của tôi) | **12** | Thẻ và chip rộng gần sát mép, theo mẫu Hưng gửi |
| Trang cá nhân, form, sheet | **24** (`Spacing.xl`) | Chuẩn gốc của Cinematic Night, thoáng |
| Tạo / sửa buổi (`PlanForm`) | **16** (`Spacing.lg`) | Cùng lề với trang chi tiết để hai trang nhìn như một tấm thiệp |

- **Khoảng giữa các khối lớn**: 24 (Hồ sơ, Tài khoản, header Buổi của tôi → danh sách).
- **Trong một khối**: 16 giữa các phần (tiêu đề → ô tìm → chip), 8 giữa phần tử cùng nhóm (chip với chip, eyebrow với tiêu đề).
- **Giữa các thẻ trong danh sách**: 12.
- **Đáy danh sách**: luôn chừa `Layout.tabBarClearance` (120) để thanh tab nổi không che item cuối.
- **Vùng chạm** tối thiểu 44pt: nút "+" 40 (cùng hàng chip), nút tròn feed 52 (avatar) / 44 (số người, chia sẻ).

---

## 6. Bo góc

`Radius`: 12 · 18 · 26 · 34 · pill. Nguyên tắc **"càng to càng bo nhiều"**, và **mọi thứ bấm được cỡ nhỏ là pill**.

| Thành phần | Bo |
|---|---|
| Nút chính, chip, pill, ô tìm kiếm, nút tròn, avatar, badge | `pill` |
| Thẻ lớn (`PlanRow`, thẻ cài đặt, bảng ảnh, preview phông) | `lg` 26 |
| Thumbnail trong thẻ, thẻ số liệu nhỏ | `md` 18 |
| Trang feed | 0 (tràn viền) |

Ảnh trong thẻ bo nhỏ hơn thẻ một bậc (`md` trong `lg`) để hai đường cong song song.

---

## 7. Thành phần

### 7.1 Nút chính lime (kính nhuộm lime)
- Nền vẽ bằng `AccentGlass` (`mobile/src/components/AccentGlass.tsx`), **màu theo phông nền đang chọn ở Hồ sơ** (`theme.tint`; phông Mặc định = lime): iOS 26+ là `GlassView` nhuộm nhẹ 22% + `isInteractive`, chữ/icon mang màu nhấn; không có Liquid Glass thì nền đặc màu nhấn, chữ `onAccent`.
- **Bản đầy đủ** (`PrimaryButton`): rộng hết khung, padding dọc 18, chữ 16/700, mũi tên phải, co 0.98 khi bấm. Dùng ở form, sheet.
- **Bản ở header** (`SheetHeaderActions`): Huỷ bên trái, Đăng / Lưu bên phải, dùng cho sheet tạo và sửa buổi.
- **Bản gọn trên ảnh** (CTA feed): ôm nội dung, padding 16×10, chữ 14/800, chevron phải.
- Đúng **một** nút lime mỗi màn (mỗi trang feed tính là một màn).

### 7.2 Chip
| Biến thể | Nền | Chữ | Khi nào |
|---|---|---|---|
| Chip đặc (`FilterChip`) | `surface` + viền `borderStrong` | 14/700 trắng, số đếm `textMuted` | Chip trong danh sách |
| Chip kính | `GlassSurface interactive` | 13/600 trắng | Chip nằm trên ảnh |
| Đang chọn (cả hai) | `cream`, chữ `onCream` | | Một chip trong nhóm |

- Chip có thể kèm **số đếm** sau nhãn (Buổi của tôi: "Tôi tạo 3").
- Nhóm bắt buộc chọn một (Nhóm) và nhóm bật/tắt được (Thời gian, bấm lại để bỏ) dùng cùng hình thức; khác nhau ở hành vi.
- Chip trên ảnh cuộn ngang một hàng; chip trong danh sách xuống dòng (`flexWrap`).

### 7.3 Pill thông tin trên ảnh
`PlanKindPill` (`GlassSurface` không interactive), padding 12×8: `[chấm còn chỗ] NHÃN │ DANH MỤC`, chữ eyebrow trắng, vạch chia 1×12 `borderStrong`. Chỉ để đọc, không bấm.

### 7.4 Nút tròn kính
- **Cụm hành động bên phải feed**: tròn 52, icon 24 semibold, nhãn 12/700 bên dưới, gom trong `GlassContainer` (khoảng cách 16). Phần tử đầu là avatar chủ buổi trong vòng viền 2pt màu `theme.tint`.
- **Thanh tab**: 3 tab chỉ có biểu tượng, không nhãn chữ. **Nút "+"**: `GlassSurface` tròn 40, icon 18, cố định ở cuối hàng chip lọc của Khám phá; màn này không có tiêu đề lớn (mọi nền tảng).

### 7.5 Nút tròn đặc (trong nội dung)
- Nút hiện khi vuốt trái (`SwipeActionRow`): rộng 92, cao bằng thẻ, bo `sm`, nền `theme.surface` theo phông, viền `borderStrong`, biểu tượng trên nhãn.
- Nút sửa ở Tài khoản: tròn 40, nền trong suốt, viền 1.5 màu `theme.textSecondary`.

### 7.6 Thẻ
- **Thẻ buổi (`PlanRow`)**: không khung nền. Trái: thumbnail rộng 136 tỉ lệ 3:2 bo `sm`. Phải: tiêu đề 2 dòng, khu vực, số người + giờ. Chạm cả thẻ (co 0.97) mở chi tiết; vuốt trái hiện nút Vào chat.
- **Thẻ trên phông** (Hồ sơ, Tài khoản): nền `theme.surface`, viền `theme.border`, bo 26 (thẻ số liệu bo 18).
- **Badge trạng thái**: pill nhỏ padding 8×2, chữ 11/700. Mặc định `surfaceElevated`/`textSecondary`; trạng thái có nghĩa riêng lấy màu từ `StatusColors`.
- **Trang chi tiết (thiệp mời)**: nền `PhotoBackdrop` (ảnh đang xem làm mờ mạnh + `Gradients.backdropScrim`, đổi ảnh thì chuyển mờ 500ms), thẻ trên nền này dùng token `OnPhoto` (đen 34%, viền trắng 10%, chữ phụ trắng 78%), nội dung căn giữa, lề 16, cách nhau 12.
- **Menu header (`HeaderMenu`)**: nút ba chấm mở menu native, gom các việc phụ để màn chỉ còn tối đa một nút.
- **Nhãn trạng thái (`StatusPill`)**: pill nhỏ ôm nội dung, căn giữa, nền `OnPhoto.surfaceStrong`, biểu tượng 14 + chữ 13/700 màu `StatusColors.*.color`. Chỉ để đọc.

### 7.7 Ô tìm kiếm
Pill cao tối thiểu 54, nền `surface`, viền `border`, kính lúp `textMuted` bên trái, chữ nhập 17/600. Là nội dung nên **không** dùng kính, không dùng thanh tìm kiếm native.

### 7.8 Avatar
Tròn; chưa có ảnh thì chữ cái đầu trên `surfaceElevated`. Avatar "nhân vật chính" có vòng viền: Hồ sơ (112) **trắng** 3pt, chủ buổi trên feed 2pt màu **`theme.tint`** theo phông nền. Avatar có hành động phụ thêm **badge tròn 26** màu `theme.tint` viền trắng (Tài khoản: nút đổi ảnh).

### 7.9 Hàng cài đặt
Thẻ chứa tiêu đề thu gọn được (icon, chữ 17/700, chevron lên/xuống); mỗi hàng: icon `theme.tint` trong cột 28, nhãn 17, gợi ý 12 `textSecondary`, chevron nhỏ. Hàng nguy hiểm (Đăng xuất) là một thẻ riêng, icon và chữ `danger`.

### 7.10 Ô chọn phông
Ô gradient tròn 46, đang chọn có vòng trắng 2pt; tên chỉ hiện dưới ô đang chọn nhưng ô nào cũng giữ chỗ để hàng không nhảy. Ô "+" viền đứt trắng 70%. Giữ lâu phông tự tạo để xoá.

---

## 8. Ảnh và scrim

- **Lớp từ dưới lên** của mọi vùng ảnh: bìa gradient danh mục → ảnh (`expo-image`, `cover`, `memory-disk`, `transition` 150–300ms) → scrim → chữ/kính.
- **Scrim dưới** (trang feed): trong suốt ở 35% trên, đen 35% ở 60%, đen 85% ở đáy.
- **Scrim trên** (màn feed): đen 55% → trong suốt, cao `insets.top + 140`, vẽ **một lần cho cả màn** chứ không theo từng trang.
- `theme.ts` còn có `Gradients.cardScrim` và `Gradients.photoScrim` cho ảnh ở chỗ khác.
- Tải trước ảnh 2 trang kế tiếp khi vuốt feed (`Image.prefetch`).

---

## 9. Chuyển động

| Loại | Thông số | Ở đâu |
|---|---|---|
| Bấm | co `0.97` (nút, thẻ), `0.98` (bề mặt to như `PrimaryButton`), spring damping 18 / stiffness 260, chạy trên UI thread | `PressableScale` cho mọi thứ bấm được |
| Kính tương tác | `isInteractive` → iOS 26 tự co giãn, loé sáng | Chip kính, nút tròn kính |
| Vào màn | `FadeInDown` 420ms cho khối đầu trang | Hồ sơ, Tài khoản |
| Mở/thu khối | `FadeIn` 200ms | Khối Cài đặt |
| Vuốt feed | `pagingEnabled` + `disableIntervalMomentum` + `decelerationRate="fast"`: mỗi lần vuốt đúng một trang | Khám phá |
| Ảnh hiện ra | crossfade 150–300ms | Mọi `expo-image` |

- **Không co cả trang toàn màn hình** khi bấm (trang feed dùng `Pressable` thường: cả màn co lại trông lạ).
- Không dùng chuyển động trang trí lặp lại; chuyển động chỉ để phản hồi chạm hoặc báo nội dung mới.

---

## 10. Phông nền và chủ đề

- **Phạm vi hiện tại:** chỉ Hồ sơ và Tài khoản. Khám phá và Buổi của tôi vẫn là Cinematic Night cố định.
- **Một chủ đề (`BackgroundTheme`)** = gradient 3 điểm (vẽ trên xuống, `locations` 0 / 0.45 / 1) + `tint` + `surface` + `border` + `textSecondary`.
- **Mặc định giữ nguyên Cinematic Night**: tint là lime, surface/border như app.
- **Chủ đề màu** (Hải quỳ, Đại dương, Rêu, Hoàng hôn): đáy gradient sáng dần; thẻ là **đen 22% trong suốt** + viền trắng 14% để phông xuyên qua; chữ phụ trắng 72%; tint là màu pastel của phông.
- **Phông tự tạo**: người dùng chọn 2 màu từ bảng 12 màu; màu giữa trộn 50%, tint = màu đáy pha 45% trắng. Tối đa 3 phông, lưu trên máy.
- **Đổi theo chủ đề**: nền thẻ, viền thẻ, chữ phụ, icon nhỏ, viền nút phụ, badge avatar, viền avatar chủ buổi trên feed, màu vòng xoay kéo-tải-lại. **Không đổi**: chữ chính (luôn trắng), màu nguy hiểm, nút chính.
- **Store dùng chung** `useBackgroundTheme()` (không cần Provider). Màn nào muốn theo chủ đề chỉ cần gọi hook và đọc `theme` thay cho `Colors`.
- Sheet tạo phông dùng `Modal presentationStyle="pageSheet"` (sheet native).

---

## 11. Native, nền tảng và đường lui

| Thành phần | iOS 26+ | iOS cũ | Android |
|---|---|---|---|
| Thanh tab | `NativeTabs`, Liquid Glass thật, tint kem | Thanh tab hệ thống | Material |
| Nút "+" tạo buổi | Cuối hàng chip Khám phá | Cuối hàng chip Khám phá | Cuối hàng chip Khám phá |
| `GlassSurface` | `GlassView` `regular`, `colorScheme="dark"` | Kính phẳng: trắng 12% + viền 16%, **không blur** | Như iOS cũ |
| Header màn con | Trong suốt, hệ thống tự vẽ kính | Trong suốt + `headerBlurEffect` khi cần | **Header đặc** `background` để không đè nội dung |
| Feed | `removeClippedSubviews` tắt (tránh nháy) | | Bật để mượt hơn |

- Kiểm tra `isLiquidGlassAvailable()` **một lần** ở cấp module.
- Fallback không dùng blur: blur trên danh sách đang cuộn làm rớt khung hình trên Android tầm trung.
- Feed chỉ render trang đang xem ±1 (`windowSize` 3), chiều cao trang đo bằng `onLayout`, không dùng `Dimensions`.

---

## 12. Chỗ còn lệch (nên thống nhất dần)

| Chỗ lệch | Hiện tại | Gợi ý |
|---|---|---|
| Cỡ tiêu đề màn | 28 (Khám phá), 38 (Buổi của tôi), 34 (tên ở Hồ sơ) | Chốt 2 cấp: tiêu đề nổi trên ảnh 28, tiêu đề màn danh sách 38 |
| Số tự tính ngoài token | `displayLg + 2`, `displaySm - 4`, `Spacing.xs + 2`, `md - 2`, `lineHeight: 38` | Thêm token (vd. `FontSize.hero = 40`, `FontSize.screenTitleOverlay = 28`) |
| Kích thước nút tròn | 52 / 44 / 42 / 40 rải rác | Thêm `Size.circleLg = 52`, `circleMd = 44`, `circleSm = 40` |
| Bóng chữ | Khai báo lại ở `index.tsx` và `PlanFeedItem.tsx` | Đưa vào `theme.ts` (vd. `Shadows.textOnPhoto`) |
| Scrim | `BOTTOM_SCRIM` và scrim trên nằm trong file màn, `Gradients.photoScrim` gần giống | Gom về `Gradients` |
| Thẻ trên phông | Component `Card` cục bộ trong `profile.tsx`, `account.tsx` tự viết lại style thẻ | Tách `ThemedCard` dùng chung |
| Lề ngang | 3 mức (12/16/24) chưa ghi trong token | Thêm `Layout.gutterDense = 12`, `gutterImmersive = 16`, `gutter = 24` |
| Comment trong `theme.ts` | "`xl` (24) là lề ngang của mọi màn hình" | Sửa thành 3 mức như mục 5 |

---

## 13. Checklist khi làm một màn mới

- [ ] Xác định kiểu màn: toàn màn hình / danh sách / trang cá nhân → chọn lề 16 / 12 / 24.
- [ ] Phân tầng: cái gì là nội dung (đặc), cái gì nổi trên nội dung (kính qua `GlassSurface`).
- [ ] Đúng một nút lime; trạng thái đang chọn dùng kem.
- [ ] Tiêu đề 800 + tracking âm; chữ trên ảnh có scrim + bóng chữ.
- [ ] Mọi thứ bấm được bọc `PressableScale`, cỡ nhỏ là pill, vùng chạm ≥ 44.
- [ ] Có đủ ba trạng thái tải / lỗi / rỗng (`StateViews`).
- [ ] Danh sách chừa `Layout.tabBarClearance` ở đáy.
- [ ] Màn cá nhân: đọc `useBackgroundTheme().theme` cho surface, border, textSecondary, tint.
- [ ] Kiểm tra trên iOS cũ hoặc Android: fallback kính phẳng, header đặc trên Android.
