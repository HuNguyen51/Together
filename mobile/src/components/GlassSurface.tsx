import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/constants/theme';

// Chỉ cần kiểm tra một lần: khả năng của máy không đổi khi app đang chạy.
const canUseLiquidGlass = isLiquidGlassAvailable();

type Props = {
  /** Hình dạng: kích thước, bo góc, padding, bố cục bên trong. Không truyền màu nền hay viền. */
  style?: StyleProp<ViewStyle>;
  /** Kính phản hồi khi chạm (co giãn, loé sáng) trên iOS 26+. Dùng cho nút bấm được. */
  interactive?: boolean;
  children: ReactNode;
};

/**
 * Nền cho lớp nổi trên nội dung (pill trên ảnh, nút tròn nổi...), theo `.claude/rules/liquid-glass-rule.md`.
 * iOS 26+: Liquid Glass thật. iOS cũ / Android: glass phẳng của Cinematic Night (trắng 12% + viền 16%).
 */
export function GlassSurface({ style, interactive = false, children }: Props) {
  if (canUseLiquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="dark" isInteractive={interactive} style={style}>
        {children}
      </GlassView>
    );
  }
  return <View style={[styles.fallback, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
});
