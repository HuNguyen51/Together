import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, tint } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

import type { DateTimeFieldProps } from './DateTimeField.types';

/**
 * Chọn ngày giờ trên iOS bằng DatePicker native của SwiftUI (kiểu compact: bấm vào mở lịch / bánh xe giờ).
 * Dùng bản native theo rule Liquid Glass §1.1, không tự vẽ lịch.
 */
export function DateTimeField({ label, value, minimumDate, onChange }: DateTimeFieldProps) {
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <Host matchContents colorScheme="dark">
          <DatePicker
            selection={value}
            range={{ start: minimumDate }}
            displayedComponents={['date', 'hourAndMinute']}
            onDateChange={onChange}
            modifiers={[datePickerStyle('compact'), tint(Colors.accent)]}
          />
        </Host>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.eyebrow,
  },
  box: {
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
