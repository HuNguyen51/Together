import { Host, Menu, Picker, Text } from '@expo/ui/swift-ui';
import { pickerStyle, tag, tint } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, Spacing } from '@/constants/theme';
import type { MyPlansGroup, MyPlansTime } from '@/types/plan';

import { segmentLabel, type MyPlansFilterBarProps } from './MyPlansFilterBar.types';

const ALL = 'all';

/**
 * Bộ lọc M-06 trên iOS, toàn bộ bằng SwiftUI native (rule Liquid Glass §1.1):
 * - Nhóm buổi: Picker kiểu segmented (một hàng, chọn đúng một).
 * - Thời gian: Menu native, bên trong là Picker nên mục đang chọn có dấu tích.
 */
export function MyPlansFilterBar({ groups, group, onGroupChange, times, time, onTimeChange }: MyPlansFilterBarProps) {
  const timeLabel = times.find((item) => item.key === time)?.label ?? Strings.myPlans.timeAll;

  return (
    <View style={styles.root}>
      <Host matchContents={{ vertical: true }} colorScheme="dark" style={styles.fullWidth}>
        <Picker<MyPlansGroup>
          selection={group}
          onSelectionChange={onGroupChange}
          modifiers={[pickerStyle('segmented')]}>
          {groups.map((item) => (
            <Text key={item.key} modifiers={[tag(item.key)]}>
              {segmentLabel(item.label, item.count)}
            </Text>
          ))}
        </Picker>
      </Host>

      <Host matchContents colorScheme="dark">
        <Menu label={timeLabel} systemImage="calendar" modifiers={[tint(Colors.text)]}>
          <Picker<string>
            selection={time ?? ALL}
            onSelectionChange={(value) => onTimeChange(value === ALL ? null : (value as MyPlansTime))}>
            <Text modifiers={[tag(ALL)]}>{Strings.myPlans.timeAll}</Text>
            {times.map((item) => (
              <Text key={item.key} modifiers={[tag(item.key)]}>
                {item.label}
              </Text>
            ))}
          </Picker>
        </Menu>
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.md,
    alignItems: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
