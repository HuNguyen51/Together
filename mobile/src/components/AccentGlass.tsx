import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { withAlpha } from '@/constants/backgrounds';
import { Colors } from '@/constants/theme';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';

const canUseLiquidGlass = isLiquidGlassAvailable();

/**
 * Màu chữ / icon đặt trên AccentGlass, theo màu nhấn (`tint`) của phông nền đang chọn ở Hồ sơ.
 * Kính chỉ nhuộm nhẹ nên nền phía sau vẫn tối: chữ mang màu nhấn. Nền đặc (máy không có Liquid Glass)
 * thì chữ tối `onAccent` (màu nhấn của mọi phông đều sáng).
 */
export function useAccentGlassContentColor(strength: AccentGlassStrength = 'subtle'): string {
  const { theme } = useBackgroundTheme();
  if (!canUseLiquidGlass) return Colors.onAccent;
  // Nhuộm đậm thì nền nút đã mang màu nhấn: chữ/icon trắng để nổi trên cả phông sáng.
  return strength === 'strong' ? Colors.text : theme.tint;
}

/**
 * `subtle`: nhuộm 22%, chữ màu nhấn (nút chữ to như Xem chi tiết, Đăng nhập).
 * `strong`: nhuộm 60%, icon trắng (nút icon nhỏ như nút gửi ở Chat, cần nổi trên phông sáng).
 */
export type AccentGlassStrength = 'subtle' | 'strong';
const TINT_ALPHA: Record<AccentGlassStrength, number> = { subtle: 0.22, strong: 0.6 };

type Props = {
  /** Hình dạng + bố cục bên trong (bo góc, padding, flexDirection...). Không truyền màu nền. */
  style?: StyleProp<ViewStyle>;
  strength?: AccentGlassStrength;
  children: ReactNode;
};

/**
 * Nền cho nút hành động chính: Liquid Glass nhuộm nhẹ bằng màu nhấn của phông nền, phản hồi khi chạm.
 * Phông Mặc định có màu nhấn lime nên nút giống cũ; đổi phông ở Hồ sơ thì nút đổi màu theo.
 * Hưng yêu cầu nút chính theo kiểu Liquid Glass (21/12), nên đây là ngoại lệ có chủ đích của
 * liquid-glass-rule §1.2 / §1.5: vẫn đúng một điểm nhấn, chỉ đổi chất liệu sang kính.
 * iOS cũ / Android: không có kính thật, dùng nền đặc màu nhấn để chữ luôn đọc rõ.
 */
export function AccentGlass({ style, strength = 'subtle', children }: Props) {
  const { theme } = useBackgroundTheme();
  if (canUseLiquidGlass) {
    // Không nhuộm đặc 100%: nhuộm đặc thì trông y nút nền đặc, mất cảm giác kính.
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={withAlpha(theme.tint, TINT_ALPHA[strength])}
        isInteractive
        colorScheme="dark"
        style={style}>
        {children}
      </GlassView>
    );
  }
  return <View style={[{ backgroundColor: theme.tint }, style]}>{children}</View>;
}
