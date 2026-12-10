import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Colors, FontSize, Motion, Radius, Spacing } from '@/constants/theme';

import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** `cream`: nút nổi bật vừa phải (không thay nút lime); `surface`: nút nền tối viền mảnh. */
  tone?: 'cream' | 'surface';
  /** `small`: nút nhỏ trong hàng danh sách. */
  size?: 'regular' | 'small';
};

/** Nút phụ dạng viên thuốc. Nút chính lime vẫn là PrimaryButton, mỗi màn chỉ một cái. */
export function SecondaryButton({ label, onPress, disabled = false, loading = false, tone = 'surface', size = 'regular' }: Props) {
  const cream = tone === 'cream';
  return (
    <PressableScale
      style={[
        styles.button,
        size === 'small' && styles.small,
        cream ? styles.cream : styles.surface,
        (disabled || loading) && styles.disabled,
      ]}
      to={Motion.pressScale}
      disabled={disabled || loading}
      accessibilityRole="button"
      onPress={onPress}>
      {loading ? (
        <ActivityIndicator color={cream ? Colors.onCream : Colors.text} size="small" />
      ) : (
        <Text style={[styles.label, size === 'small' && styles.labelSmall, cream && styles.labelCream]}>{label}</Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  small: {
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.lg,
    minWidth: 84,
  },
  surface: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  cream: {
    backgroundColor: Colors.cream,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.button,
    fontWeight: '700',
  },
  labelSmall: {
    fontSize: FontSize.label,
  },
  labelCream: {
    color: Colors.onCream,
  },
});
