import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { FontSize, Motion, Radius, Spacing } from '@/constants/theme';

import { AccentGlass, useAccentGlassContentColor } from './AccentGlass';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

/** Nút chính: Liquid Glass nhuộm lime (xem AccentGlass). Mỗi màn hình chỉ có đúng một nút này. */
export function PrimaryButton({ label, onPress, disabled = false, loading = false }: Props) {
  const contentColor = useAccentGlassContentColor();
  return (
    <PressableScale
      style={disabled && styles.disabled}
      to={Motion.pressScaleLarge}
      disabled={disabled || loading}
      onPress={onPress}>
      <AccentGlass style={styles.button}>
        <Text style={[styles.label, { color: contentColor }]}>{label}</Text>
        {loading ? (
          <ActivityIndicator color={contentColor} size="small" />
        ) : (
          <SymbolView
            name={{ ios: 'arrow.right', android: 'arrow_forward' }}
            tintColor={contentColor}
            size={16}
          />
        )}
      </AccentGlass>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg + 2,
  },
  disabled: {
    opacity: 0.35,
  },
  label: {
    fontSize: FontSize.button,
    fontWeight: '700',
  },
});
