import { DatePickerDialog, Host, TimePickerDialog } from '@expo/ui/jetpack-compose';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, Typography } from '@/constants/theme';
import { formatDateLabel, formatTimeLabel } from '@/utils/formatPlan';

import type { DateTimeFieldProps } from './DateTimeField.types';
import { PressableScale } from './PressableScale';

type Open = 'none' | 'date' | 'time';

/**
 * Chọn ngày giờ trên Android: hai ô bấm mở hộp thoại chọn ngày / chọn giờ Material 3 native (@expo/ui).
 * iOS dùng `DateTimeField.ios.tsx`.
 */
export function DateTimeField({ label, value, minimumDate, onChange }: DateTimeFieldProps) {
  const [open, setOpen] = useState<Open>('none');

  // Giữ giờ:phút khi đổi ngày, giữ ngày khi đổi giờ.
  const pickDate = (picked: Date) => {
    const next = new Date(value);
    next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    onChange(next);
    setOpen('none');
  };
  const pickTime = (picked: Date) => {
    const next = new Date(value);
    next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    onChange(next);
    setOpen('none');
  };

  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <PressableScale style={styles.box} onPress={() => setOpen('date')}>
          <Text style={styles.value}>{formatDateLabel(value)}</Text>
        </PressableScale>
        <PressableScale style={styles.box} onPress={() => setOpen('time')}>
          <Text style={styles.value}>{formatTimeLabel(value)}</Text>
        </PressableScale>
      </View>

      {open !== 'none' && (
        <Host>
          {open === 'date' ? (
            <DatePickerDialog
              initialDate={value.toISOString()}
              selectableDates={{ start: minimumDate }}
              confirmButtonLabel={Strings.createPlan.confirm}
              dismissButtonLabel={Strings.createPlan.dismiss}
              onDateSelected={pickDate}
              onDismissRequest={() => setOpen('none')}
            />
          ) : (
            <TimePickerDialog
              initialDate={value.toISOString()}
              is24Hour
              confirmButtonLabel={Strings.createPlan.confirm}
              dismissButtonLabel={Strings.createPlan.dismiss}
              onDateSelected={pickTime}
              onDismissRequest={() => setOpen('none')}
            />
          )}
        </Host>
      )}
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
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  box: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  value: {
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '600',
  },
});
