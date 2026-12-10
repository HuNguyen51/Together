import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Colors, FontSize, Motion, Radius, Spacing } from '@/constants/theme';

import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
};

/** Nút chính (màu lime). Mỗi màn hình chỉ có đúng một nút này. */
export function PrimaryButton({ label, onPress, disabled = false, loading = false }: Props) {
  return (
    <PressableScale
      style={[styles.button, disabled && styles.disabled]}
      to={Motion.pressScaleLarge}
      disabled={disabled || loading}
      onPress={onPress}>
      <Text style={styles.label}>{label}</Text>
      {loading ? (
        <ActivityIndicator color={Colors.onAccent} size="small" />
      ) : (
        <SymbolView
          name={{ ios: 'arrow.right', android: 'arrow_forward' }}
          tintColor={Colors.onAccent}
          size={16}
        />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.accent,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg + 2,
  },
  disabled: {
    opacity: 0.35,
  },
  label: {
    color: Colors.onAccent,
    fontSize: FontSize.button,
    fontWeight: '700',
  },
});
