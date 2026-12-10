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
  glassTag: 'rgba(255, 255, 255, 0.10)',
  text: '#FFFFFF',
  textSecondary: '#9AA1AA',
  textMuted: '#666D76',
  accent: '#C8F14E',
  onAccent: '#0A0F02',
  violet: '#7C5CFF',
  cream: '#EFE6D4',
  onCream: '#16130E',
  live: '#3DDC84',
  liveContainer: 'rgba(61, 220, 132, 0.14)',
  danger: '#FF6B6B',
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
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: Colors.textMuted,
  },
} as const;

/** Lớp gradient đè lên ảnh/bìa để chữ phía trên luôn đọc được. */
export const Gradients = {
  cardScrim: {
    colors: ['rgba(8,9,11,0.55)', 'rgba(8,9,11,0.10)', 'rgba(8,9,11,0.92)'],
    locations: [0, 0.35, 0.78],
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
  enterItem: 320,
  enterStagger: 60,
  maxStaggerItems: 6,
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
