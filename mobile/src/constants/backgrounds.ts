import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';

/**
 * Phông nền (gradient) người dùng chọn trên máy. Mỗi phông kèm một bộ màu chủ đề đi cùng,
 * để màn nào dùng phông nền cũng đổi tông theo (hiện mới áp dụng cho trang Hồ sơ).
 * Muốn áp dụng toàn app sau này: các màn đọc `useBackgroundTheme().theme` thay cho `Colors` cố định.
 */
export type BackgroundTheme = {
  id: string;
  name: string;
  /** 3 điểm màu, vẽ từ trên xuống. */
  gradient: readonly [string, string, string];
  /** Màu nhấn của chủ đề: viền ô đang chọn, icon nhỏ, viền nút. */
  tint: string;
  /** Nền card nằm trên phông. */
  surface: string;
  /** Viền card. */
  border: string;
  /** Chữ phụ (đọc được trên phông này). */
  textSecondary: string;
  /** Phông người dùng tự tạo (xoá được). */
  custom: boolean;
};

/**
 * Màu nền + viền cho thẻ/chip/ô nhập khi đặt trên phông nền. Component dùng chung nhận prop `tone` kiểu này;
 * không truyền thì giữ màu Cinematic Night như cũ.
 */
export type SurfaceTone = Pick<BackgroundTheme, 'surface' | 'border' | 'textSecondary'>;

/** Phông người dùng tự tạo: chỉ lưu 2 màu, phần còn lại tính ra. */
export type CustomBackground = {
  id: string;
  top: string;
  bottom: string;
};

export const DEFAULT_BACKGROUND_ID = 'default';
export const MAX_CUSTOM_BACKGROUNDS = 3;

const names = Strings.profile.backgroundNames;
const tintedSurface = 'rgba(0, 0, 0, 0.22)';
const tintedBorder = 'rgba(255, 255, 255, 0.14)';
const tintedTextSecondary = 'rgba(255, 255, 255, 0.72)';

export const BackgroundPresets: readonly BackgroundTheme[] = [
  {
    // Giữ nguyên Cinematic Night để ai không chọn gì thấy app như cũ.
    id: DEFAULT_BACKGROUND_ID,
    name: names.default,
    gradient: [Colors.background, '#101217', Colors.surfaceElevated],
    tint: Colors.accent,
    surface: Colors.surface,
    border: Colors.border,
    textSecondary: Colors.textSecondary,
    custom: false,
  },
  {
    id: 'anemone',
    name: names.anemone,
    gradient: ['#1E1F2E', '#4A2A48', '#B0606E'],
    tint: '#F2A7B8',
    surface: tintedSurface,
    border: tintedBorder,
    textSecondary: tintedTextSecondary,
    custom: false,
  },
  {
    id: 'ocean',
    name: names.ocean,
    gradient: ['#0E1A33', '#2C5C8F', '#8DBFE6'],
    tint: '#9FD2FF',
    surface: tintedSurface,
    border: tintedBorder,
    textSecondary: tintedTextSecondary,
    custom: false,
  },
  {
    id: 'moss',
    name: names.moss,
    gradient: ['#17160F', '#3E3A2C', '#7D7458'],
    tint: '#DCD0A6',
    surface: tintedSurface,
    border: tintedBorder,
    textSecondary: tintedTextSecondary,
    custom: false,
  },
  {
    id: 'sunset',
    name: names.sunset,
    gradient: ['#24132B', '#9A3F2C', '#EE9440'],
    tint: '#FFC27A',
    surface: tintedSurface,
    border: tintedBorder,
    textSecondary: tintedTextSecondary,
    custom: false,
  },
];

/** Bảng màu cho người dùng ghép phông tự tạo. */
export const CustomBackgroundPalette = [
  '#121419',
  '#1E1F2E',
  '#33245C',
  '#7C5CFF',
  '#0E1A33',
  '#2C5C8F',
  '#1F4A38',
  '#3E3A2C',
  '#4A2A48',
  '#B0606E',
  '#9A3F2C',
  '#EE9440',
] as const;

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Màu hex + độ trong suốt → "rgba(...)". `alpha` từ 0 đến 1. */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Trộn 2 màu hex: `t = 0` là `a`, `t = 1` là `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mixed = ca.map((channel, i) => Math.round(channel + (cb[i] - channel) * t));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Dựng chủ đề đầy đủ từ 2 màu người dùng chọn. `index` bắt đầu từ 0, dùng để đặt tên. */
export function toBackgroundTheme(custom: CustomBackground, index: number): BackgroundTheme {
  return {
    id: custom.id,
    name: Strings.profile.backgroundCustomName(index + 1),
    gradient: [custom.top, mixHex(custom.top, custom.bottom, 0.5), custom.bottom],
    // Màu nhấn lấy từ màu dưới, pha sáng để nổi trên nền tối.
    tint: mixHex(custom.bottom, '#FFFFFF', 0.45),
    surface: tintedSurface,
    border: tintedBorder,
    textSecondary: tintedTextSecondary,
    custom: true,
  };
}
