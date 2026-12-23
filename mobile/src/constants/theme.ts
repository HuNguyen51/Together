import type { PlanCategory } from '@/types/plan';

/**
 * Token thiết kế "Cinematic Night" — chép từ together-mobile (.claude/rules/design-rule.md).
 * Giao diện chỉ có nền tối. Mọi màu, cỡ chữ, khoảng cách trong app lấy từ file này.
 */

export const Colors = {
  background: '#08090B',
  surface: '#141619',
  surfaceElevated: '#1D2026',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  glass: 'rgba(255, 255, 255, 0.12)',
  text: '#FFFFFF',
  textSecondary: '#9AA1AA',
  // Sáng vừa đủ để chữ nhỏ đạt tương phản ≥ 4.5:1 trên background, surface và surfaceElevated.
  textMuted: '#828A94',
  accent: '#C8F14E',
  onAccent: '#0A0F02',
  violet: '#7C5CFF',
  cream: '#EFE6D4',
  onCream: '#16130E',
} as const;

/**
 * Bộ màu trạng thái, nguồn duy nhất cho mọi chỗ báo trạng thái trong app. Không viết mã màu trạng thái ở nơi khác.
 * Mỗi trạng thái có `color` (chữ, biểu tượng, chấm), `container` (nền nhạt) và `border` (viền nhạt).
 */
export const StatusColors = {
  /** Đang mở, còn chỗ. */
  open: { color: '#3DDC84', container: 'rgba(61, 220, 132, 0.14)', border: 'rgba(61, 220, 132, 0.28)' },
  /** Đang chờ người khác xử lý (chờ duyệt). */
  pending: { color: '#FFC45C', container: 'rgba(255, 196, 92, 0.12)', border: 'rgba(255, 196, 92, 0.28)' },
  /** Đã được nhận vào buổi. */
  joined: { color: '#6CB6FF', container: 'rgba(108, 182, 255, 0.12)', border: 'rgba(108, 182, 255, 0.28)' },
  /** Không còn nhận người: đã đủ, đã qua giờ, đã huỷ. */
  closed: { color: Colors.textSecondary, container: Colors.surface, border: Colors.border },
  /** Lỗi hoặc việc phá huỷ (huỷ buổi, đăng xuất, xoá). `overlay` để phủ lên ảnh bị lỗi. */
  danger: {
    color: '#FF6B6B',
    container: 'rgba(255, 107, 107, 0.14)',
    border: 'rgba(255, 107, 107, 0.4)',
    overlay: 'rgba(255, 107, 107, 0.55)',
  },
} as const;

export type StatusTone = keyof typeof StatusColors;

/** Thẻ và chữ phụ đặt trên nền hoà theo ảnh (PhotoBackdrop): đen trong suốt để màu ảnh xuyên qua. */
export const OnPhoto = {
  surface: 'rgba(0, 0, 0, 0.34)',
  /** Nhãn nhỏ có chữ màu: tối hơn thẻ để màu trạng thái đọc rõ trên mọi ảnh. */
  surfaceStrong: 'rgba(0, 0, 0, 0.5)',
  border: 'rgba(255, 255, 255, 0.10)',
  textSecondary: 'rgba(255, 255, 255, 0.78)',
  /** Chữ gợi ý trong ô chưa nhập: mờ hẳn so với chữ đã nhập để không nhầm là đã điền. */
  placeholder: 'rgba(255, 255, 255, 0.5)',
} as const;

/** Thang 4px. `xl` (24) là lề ngang của mọi màn hình. */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Bán kính tỉ lệ với diện tích: càng to càng bo nhiều. Nút, chip, avatar luôn là `pill`. */
export const Radius = {
  sm: 12,
  md: 18,
  lg: 26,
  xl: 34,
  pill: 999,
} as const;

export const FontSize = {
  caption: 11,
  meta: 12,
  label: 13,
  bodyStrong: 14,
  body: 15,
  button: 16,
  input: 17,
  headline: 20,
  displayXs: 24,
  displaySm: 32,
  displayMd: 34,
  displayLg: 38,
} as const;

/** Nhãn nhỏ in hoa đứng trên mọi tiêu đề. Dùng: `{ ...Typography.eyebrow }`. */
export const Typography = {
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: Colors.textMuted,
  },
} as const;

/** Lớp gradient đè lên ảnh/bìa để chữ phía trên luôn đọc được. */
export const Gradients = {
  cardScrim: {
    colors: ['rgba(8,9,11,0.55)', 'rgba(8,9,11,0.10)', 'rgba(8,9,11,0.92)'],
    locations: [0, 0.35, 0.78],
  },
  /** Sau tiêu đề nằm trên phần chân ảnh đang tan dần: tối nhẹ, nhạt lại ở đáy để không lộ vạch với nền. */
  titleScrim: {
    colors: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.38)', 'rgba(0,0,0,0)'],
    locations: [0.45, 0.78, 1],
  },
  /** Đỉnh ảnh, sau tiêu đề và nút của header trong suốt. */
  topScrim: {
    colors: ['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'],
  },
  /** Phủ lên nền ảnh mờ của trang chi tiết: tối vừa để giữ màu ảnh, đậm dần ở nửa dưới nơi có nhiều chữ. */
  backdropScrim: {
    colors: ['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.38)', 'rgba(0,0,0,0.52)'],
    locations: [0, 0.5, 1],
  },
  /** Đè lên ảnh thật (thumbnail, carousel): trong suốt ở trên, đen dần về chân để chữ trắng dễ đọc. */
  photoScrim: {
    colors: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0.92)'],
    locations: [0.25, 0.55, 1],
  },
} as const;

/** Thông số hiệu ứng bấm (PressableScale) và hiệu ứng xuất hiện. */
export const Motion = {
  pressScale: 0.97,
  pressScaleLarge: 0.98,
  pressSpring: { damping: 18, stiffness: 260 },
  enterScreen: 420,
} as const;

/**
 * Bìa gradient cho card buổi đi chơi, mỗi danh mục một màu.
 * Bản demo chưa có ảnh nên bìa chính là nền của card.
 */
export const PlanCovers = {
  coffee: ['#4A3524', '#1A120C'],
  food: ['#5A2A1C', '#1C0D08'],
  drink: ['#5C2440', '#1E0C16'],
  movie: ['#33245C', '#110C20'],
  walk: ['#1F4A38', '#0A1912'],
  sport: ['#1F3560', '#0A1220'],
  music: ['#4A2458', '#180C1E'],
  game: ['#24485C', '#0C181E'],
  travel: ['#1F4A52', '#0A181B'],
  study: ['#4A4424', '#1A180C'],
  other: ['#34343E', '#121216'],
} as const satisfies Record<PlanCategory, readonly [string, string]>;

/** Màu bìa của một danh mục; danh mục lạ (server thêm mà app chưa biết) dùng màu của `other`. */
export function planCover(category: string): readonly [string, string] {
  return PlanCovers[category as PlanCategory] ?? PlanCovers.other;
}

/** Khoảng trống dưới đáy list để item cuối không bị thanh tab (Liquid Glass nổi trên nội dung) che. */
export const Layout = {
  tabBarClearance: 120,
} as const;
