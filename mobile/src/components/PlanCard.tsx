import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Gradients, Motion, planCover, Radius, Spacing, Typography } from '@/constants/theme';
import type { Plan } from '@/types/plan';
import { formatPlanTime, formatSlots } from '@/utils/formatPlan';

import { Avatar } from './Avatar';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

/** Card rộng đúng bề ngang màn hình trừ hai lề 24. */
const CARD_WIDTH = Dimensions.get('window').width - Spacing.xl * 2;

type Props = {
  plan: Plan;
  onPress?: (plan: Plan) => void;
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

/**
 * Card một buổi đi chơi. Xếp lớp từ dưới lên: bìa gradient theo danh mục → thumbnail (nếu có) → scrim → nội dung.
 * Có thumbnail: scrim trong suốt ở trên, đen dần về chân card để chữ trắng dễ đọc.
 * Không có: giữ bìa gradient màu như cũ. Bố cục theo design-rule.md §5 "Card hoạt động".
 */
function PlanCardBase({ plan, onPress }: Props) {
  const kindLabel = plan.kind === 'SCHEDULED' ? Strings.plans.kindScheduled : Strings.plans.kindOpen;
  const isOpen = plan.status === 'OPEN';
  const hasPhoto = plan.thumbnailUrl !== null;

  return (
    <PressableScale style={styles.card} to={Motion.pressScaleLarge} onPress={() => onPress?.(plan)}>
      {/* Gradient luôn vẽ trước: là nền khi không có ảnh, và là chỗ giữ chỗ trong lúc ảnh đang tải. */}
      <LinearGradient colors={planCover(plan.category)} style={StyleSheet.absoluteFill} />
      {plan.thumbnailUrl !== null && (
        <Image
          source={{ uri: plan.thumbnailUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          recyclingKey={plan.id}
          accessibilityIgnoresInvertColors
        />
      )}
      <LinearGradient
        colors={hasPhoto ? Gradients.photoScrim.colors : Gradients.cardScrim.colors}
        locations={hasPhoto ? Gradients.photoScrim.locations : Gradients.cardScrim.locations}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topRow}>
        <GlassSurface style={styles.glassPill}>
          {isOpen && <View style={styles.liveDot} />}
          <Text style={styles.glassPillText}>{kindLabel}</Text>
        </GlassSurface>
      </View>

      <View style={styles.bottom}>
        <Text style={styles.title} numberOfLines={3}>
          {plan.title}
        </Text>
        <Text style={styles.place} numberOfLines={1}>
          {plan.address ?? Strings.plans.noAddress}
        </Text>

        <View style={styles.hostRow}>
          <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={22} />
          <Text style={styles.hostName}>{Strings.plans.hostedBy(plan.host.displayName)}</Text>
        </View>

        <View style={styles.tags}>
          <View style={styles.tag}>
            <Text style={styles.tagText}>{Strings.categories[plan.category] ?? Strings.categories.other}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <Stat label={Strings.plans.statTime} value={formatPlanTime(plan.startAt)} />
          <Stat label={Strings.plans.statSlots} value={formatSlots(plan)} />
          <Stat label={Strings.plans.statArea} value={plan.area} />
        </View>
      </View>
    </PressableScale>
  );
}

/** memo: card chỉ vẽ lại khi dữ liệu plan đổi, giúp list cuộn mượt. */
export const PlanCard = memo(PlanCardBase);

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    aspectRatio: 0.68,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.live,
  },
  glassPillText: {
    ...Typography.eyebrow,
    color: Colors.text,
  },
  bottom: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayMd,
    lineHeight: FontSize.displayMd + 2,
    fontWeight: '800',
    letterSpacing: -1.2,
  },
  place: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  hostName: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
  },
  tag: {
    backgroundColor: Colors.glassTag,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
  },
  tagText: {
    color: Colors.text,
    fontSize: FontSize.caption,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderStrong,
    paddingTop: Spacing.md,
    marginTop: Spacing.xs,
  },
  stat: {
    flex: 1,
    gap: Spacing.xs,
  },
  statLabel: {
    ...Typography.eyebrow,
    color: Colors.textSecondary,
  },
  statValue: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
});
