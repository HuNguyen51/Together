import { memo } from 'react';
import { StyleSheet, Text } from 'react-native';

import type { SurfaceTone } from '@/constants/backgrounds';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Số hiện sau nhãn (vd. số buổi trong nhóm). Bỏ trống thì không hiện. */
  count?: number;
  /** Màu nền/viền theo phông nền (chip chưa chọn). Bỏ trống thì dùng màu mặc định. */
  tone?: SurfaceTone;
};

/**
 * Chip lọc dạng pill. Đang chọn: nền cream (không dùng lime `accent`, để màn vẫn chỉ có một điểm nhấn).
 * Chip nằm trong nội dung nên không dùng glass (liquid-glass-rule §1.2).
 */
function FilterChipBase({ label, selected, onPress, count, tone }: Props) {
  return (
    <PressableScale
      style={[
        styles.chip,
        tone !== undefined && { backgroundColor: tone.surface, borderColor: tone.border },
        selected && styles.chipSelected,
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}>
      <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
        {label}
        {count !== undefined && <Text style={[styles.count, selected && styles.countSelected]}> {count}</Text>}
      </Text>
    </PressableScale>
  );
}

export const FilterChip = memo(FilterChipBase);

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
  },
  chipSelected: {
    backgroundColor: Colors.cream,
    borderColor: Colors.cream,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
  labelSelected: {
    color: Colors.onCream,
  },
  count: {
    color: Colors.textMuted,
    fontWeight: '600',
  },
  countSelected: {
    color: Colors.onCream,
    opacity: 0.6,
  },
});
