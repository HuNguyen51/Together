import { Host, Picker, Text } from '@expo/ui/swift-ui';
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { StyleSheet } from 'react-native';

import type { PlanKind } from '@/types/plan';

import type { PlanKindPickerProps } from './PlanKindPicker.types';

/** Chọn loại bài (Có lịch / Tìm bạn) bằng thanh phân đoạn native của SwiftUI. */
export function PlanKindPicker({ options, value, onChange }: PlanKindPickerProps) {
  return (
    <Host matchContents={{ vertical: true }} ignoreSafeArea="all" colorScheme="dark" style={styles.fullWidth}>
      <Picker<PlanKind> selection={value} onSelectionChange={onChange} modifiers={[pickerStyle('segmented')]}>
        {options.map((option) => (
          <Text key={option.key} modifiers={[tag(option.key)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: 'stretch',
  },
});
