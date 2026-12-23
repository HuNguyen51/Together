import { Host, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from '@expo/ui/jetpack-compose';
import { StyleSheet } from 'react-native';

import { Colors } from '@/constants/theme';

import type { PlanKindPickerProps } from './PlanKindPicker.types';

/** Chọn loại bài (Có lịch / Tìm bạn) trên Android bằng nhóm nút phân đoạn Material 3 native. */
export function PlanKindPicker({ options, value, onChange }: PlanKindPickerProps) {
  return (
    <Host matchContents={{ vertical: true }} style={styles.fullWidth}>
      <SingleChoiceSegmentedButtonRow>
        {options.map((option) => (
          <SegmentedButton
            key={option.key}
            selected={value === option.key}
            onClick={() => onChange(option.key)}
            colors={{
              activeContainerColor: Colors.cream,
              activeContentColor: Colors.onCream,
              inactiveContainerColor: 'transparent',
              inactiveContentColor: Colors.text,
              activeBorderColor: Colors.borderStrong,
              inactiveBorderColor: Colors.borderStrong,
            }}>
            <SegmentedButton.Label>
              <Text>{option.label}</Text>
            </SegmentedButton.Label>
          </SegmentedButton>
        ))}
      </SingleChoiceSegmentedButtonRow>
    </Host>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: 'stretch',
  },
});
