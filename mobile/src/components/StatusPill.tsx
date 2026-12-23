import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { FontSize, OnPhoto, Radius, Spacing, StatusColors, type StatusTone } from '@/constants/theme';

const ICONS: Record<StatusTone, SymbolViewProps['name']> = {
  open: { ios: 'person.badge.plus', android: 'person_add' },
  pending: { ios: 'clock.fill', android: 'schedule' },
  joined: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  closed: { ios: 'lock.fill', android: 'lock' },
  danger: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
};

/** Nhãn trạng thái nhỏ, ôm nội dung, căn giữa, đặt trên nền hoà theo ảnh. Chỉ để đọc, không bấm. */
export function StatusPill({ tone, label }: { tone: StatusTone; label: string }) {
  // Xám của `closed` chìm trên nền ảnh sáng nên dùng chữ phụ trắng mờ.
  const color = tone === 'closed' ? OnPhoto.textSecondary : StatusColors[tone].color;
  return (
    <View style={styles.pill} accessible accessibilityLabel={label}>
      <SymbolView name={ICONS[tone]} tintColor={color} size={14} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    borderRadius: Radius.pill,
    backgroundColor: OnPhoto.surfaceStrong,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  label: {
    fontSize: FontSize.label,
    fontWeight: '700',
  },
});
