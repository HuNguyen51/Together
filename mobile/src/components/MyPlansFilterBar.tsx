import {
  DropdownMenu,
  DropdownMenuItem,
  Host,
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, Spacing } from '@/constants/theme';

import { segmentLabel, type MyPlansFilterBarProps } from './MyPlansFilterBar.types';

/**
 * Bộ lọc M-06 trên Android bằng Material 3 native (@expo/ui/jetpack-compose):
 * - Nhóm buổi: SingleChoiceSegmentedButtonRow.
 * - Thời gian: nút chữ mở DropdownMenu (Mọi lúc / Sắp tới / Đã qua).
 */
export function MyPlansFilterBar({ groups, group, onGroupChange, times, time, onTimeChange }: MyPlansFilterBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const timeLabel = times.find((item) => item.key === time)?.label ?? Strings.myPlans.timeAll;
  const options = [{ key: null, label: Strings.myPlans.timeAll }, ...times];

  return (
    <View style={styles.root}>
      <Host matchContents={{ vertical: true }} style={styles.fullWidth}>
        <SingleChoiceSegmentedButtonRow>
          {groups.map((item) => (
            <SegmentedButton
              key={item.key}
              selected={group === item.key}
              onClick={() => onGroupChange(item.key)}
              colors={{
                activeContainerColor: Colors.cream,
                activeContentColor: Colors.onCream,
                inactiveContainerColor: 'transparent',
                inactiveContentColor: Colors.text,
                activeBorderColor: Colors.borderStrong,
                inactiveBorderColor: Colors.borderStrong,
              }}>
              <SegmentedButton.Label>
                <Text>{segmentLabel(item.label, item.count)}</Text>
              </SegmentedButton.Label>
            </SegmentedButton>
          ))}
        </SingleChoiceSegmentedButtonRow>
      </Host>

      <Host matchContents>
        <DropdownMenu expanded={menuOpen} onDismissRequest={() => setMenuOpen(false)}>
          <DropdownMenu.Trigger>
            <TextButton onClick={() => setMenuOpen(true)} colors={{ contentColor: Colors.text }}>
              <Text>{`${timeLabel} ▾`}</Text>
            </TextButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {options.map((item) => (
              <DropdownMenuItem
                key={item.key ?? 'all'}
                onClick={() => {
                  onTimeChange(item.key);
                  setMenuOpen(false);
                }}>
                <DropdownMenuItem.Text>
                  <Text>{item.key === time ? `✓ ${item.label}` : item.label}</Text>
                </DropdownMenuItem.Text>
              </DropdownMenuItem>
            ))}
          </DropdownMenu.Items>
        </DropdownMenu>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.sm,
    alignItems: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
