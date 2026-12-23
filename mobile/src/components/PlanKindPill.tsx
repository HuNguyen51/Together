import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, Radius, Spacing, StatusColors, Typography } from '@/constants/theme';
import type { Plan } from '@/types/plan';

import { GlassSurface } from './GlassSurface';

/**
 * Pill kính trên ảnh: `[chấm còn chỗ] LOẠI │ DANH MỤC`, buổi đã huỷ thêm `│ ĐÃ HUỶ`. Chỉ để đọc, không bấm.
 * Dùng cho feed Khám phá.
 */
export function PlanKindPill({ plan }: { plan: Pick<Plan, 'kind' | 'category' | 'status'> }) {
  const labels = [
    plan.kind === 'SCHEDULED' ? Strings.plans.kindScheduled : Strings.plans.kindOpen,
    (Strings.categories[plan.category] ?? Strings.categories.other).toUpperCase(),
  ];
  if (plan.status === 'CANCELLED') labels.push(Strings.planDetail.cancelledPill);

  return (
    <GlassSurface style={styles.pill}>
      {plan.status === 'OPEN' && <View style={styles.openDot} />}
      {labels.map((label, index) => (
        <View key={label} style={styles.part}>
          {index > 0 && <View style={styles.divider} />}
          <Text style={styles.text}>{label}</Text>
        </View>
      ))}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  part: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  openDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: StatusColors.open.color,
  },
  divider: {
    width: 1,
    height: 12,
    backgroundColor: Colors.borderStrong,
  },
  text: {
    ...Typography.eyebrow,
    color: Colors.text,
  },
});
