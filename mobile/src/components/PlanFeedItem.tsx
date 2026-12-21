import { GlassContainer } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, planCover, Radius, Spacing, Typography } from '@/constants/theme';
import type { Plan } from '@/types/plan';
import { formatPlanTime } from '@/utils/formatPlan';

import { AccentGlass, useAccentGlassContentColor } from './AccentGlass';
import { Avatar } from './Avatar';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

type Props = {
  plan: Plan;
  /** Chiều cao một trang = chiều cao vùng hiển thị của list, để mỗi lần vuốt dừng đúng một buổi. */
  height: number;
  /** Khoảng chừa dưới đáy để nội dung không bị thanh tab nổi che. */
  bottomInset: number;
  onOpen: (plan: Plan) => void;
  onShare: (plan: Plan) => void;
};

/** Scrim dưới: trong suốt ở nửa trên, tối dần về đáy để tiêu đề chữ to luôn đọc được trên mọi ảnh. */
const BOTTOM_SCRIM = {
  colors: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.85)'],
  locations: [0.35, 0.6, 1],
} as const;

const RAIL_BUTTON = 52;

type RailButtonProps = {
  icon: SymbolViewProps['name'];
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
};

/** Nút tròn kính trong cụm hành động bên phải, nhãn nhỏ nằm dưới (kiểu TikTok). */
function RailButton({ icon, label, accessibilityLabel, onPress }: RailButtonProps) {
  return (
    <PressableScale
      style={styles.railItem}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}>
      <GlassSurface interactive style={styles.railCircle}>
        <SymbolView name={icon} tintColor={Colors.text} size={24} weight="semibold" />
      </GlassSurface>
      <Text style={styles.railLabel} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

/**
 * Một buổi đi chơi chiếm trọn một trang của feed Khám phá (vuốt dọc kiểu TikTok).
 * Lớp từ dưới lên: bìa gradient theo danh mục → ảnh (nếu có) → scrim → nội dung.
 * Chỉ các lớp nổi (pill, nút tròn) dùng Liquid Glass; ảnh và chữ là nội dung chính nên không bọc kính.
 */
function PlanFeedItemBase({ plan, height, bottomInset, onOpen, onShare }: Props) {
  const kindLabel = plan.kind === 'SCHEDULED' ? Strings.plans.kindScheduled : Strings.plans.kindOpen;
  const category = Strings.categories[plan.category] ?? Strings.categories.other;
  const isOpen = plan.status === 'OPEN';
  const open = () => onOpen(plan);
  const ctaColor = useAccentGlassContentColor();

  return (
    <View style={[styles.page, { height }]}>
      {/* Bấm vào vùng trống của trang để mở chi tiết. Không co giãn vì cả trang co lại trông rất lạ. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={open} accessibilityRole="button" accessibilityLabel={plan.title}>
        <LinearGradient colors={planCover(plan.category)} style={StyleSheet.absoluteFill} />
        {plan.thumbnailUrl !== null && (
          <Image
            source={{ uri: plan.thumbnailUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            recyclingKey={plan.id}
            priority="high"
            accessibilityIgnoresInvertColors
          />
        )}
        <LinearGradient
          colors={BOTTOM_SCRIM.colors}
          locations={BOTTOM_SCRIM.locations}
          style={StyleSheet.absoluteFill}
        />
      </Pressable>

      {/* box-none: phần trống trong lớp nội dung để chạm xuyên xuống vùng bấm của cả trang. */}
      <View style={[styles.content, { paddingBottom: bottomInset }]} pointerEvents="box-none">
        <View style={styles.info} pointerEvents="box-none">
          <GlassSurface style={styles.pill}>
            {isOpen && <View style={styles.liveDot} />}
            <Text style={styles.pillText}>{kindLabel}</Text>
            <View style={styles.pillDivider} />
            <Text style={styles.pillText}>{category.toUpperCase()}</Text>
          </GlassSurface>

          <Text style={styles.title} numberOfLines={4}>
            {plan.title}
          </Text>

          <View style={styles.metaRow}>
            <SymbolView name={{ ios: 'clock.fill', android: 'schedule' }} tintColor={Colors.text} size={14} />
            <Text style={styles.meta} numberOfLines={1}>
              {formatPlanTime(plan.startAt)} · {plan.area}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <SymbolView name={{ ios: 'mappin.and.ellipse', android: 'location_on' }} tintColor={Colors.text} size={14} />
            <Text style={styles.meta} numberOfLines={1}>
              {plan.address ?? Strings.plans.noAddress}
            </Text>
          </View>

          <View style={styles.hostRow}>
            <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={22} />
            <Text style={styles.hostName} numberOfLines={1}>
              {Strings.plans.hostedBy(plan.host.displayName)}
            </Text>
          </View>

          {/* Nút hành động chính duy nhất trên trang: Liquid Glass nhuộm lime (AccentGlass, theo yêu cầu của Hưng). */}
          <PressableScale style={styles.ctaWrap} accessibilityRole="button" onPress={open}>
            <AccentGlass style={styles.cta}>
              <Text style={[styles.ctaText, { color: ctaColor }]}>{Strings.plans.viewDetail}</Text>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right' }} tintColor={ctaColor} size={14} weight="bold" />
            </AccentGlass>
          </PressableScale>
        </View>

        {/* Các nút kính đứng sát nhau nên gom vào GlassContainer để iOS 26 hoà chúng như nút hệ thống. */}
        <GlassContainer spacing={Spacing.md} style={styles.rail}>
          <PressableScale
            style={styles.railItem}
            accessibilityRole="button"
            accessibilityLabel={Strings.plans.hostA11y(plan.host.displayName)}
            onPress={open}>
            <View style={styles.hostRing}>
              <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={RAIL_BUTTON - 4} />
            </View>
          </PressableScale>
          <RailButton
            icon={{ ios: 'person.2.fill', android: 'group' }}
            label={Strings.plans.members(plan.memberCount, plan.capacity)}
            accessibilityLabel={Strings.plans.membersA11y(plan.memberCount, plan.capacity)}
            onPress={open}
          />
          <RailButton
            icon={{ ios: 'paperplane.fill', android: 'send' }}
            label={Strings.plans.share}
            accessibilityLabel={Strings.plans.share}
            onPress={() => onShare(plan)}
          />
        </GlassContainer>
      </View>
    </View>
  );
}

/** memo: chỉ vẽ lại khi dữ liệu buổi hoặc kích thước trang đổi, giúp vuốt mượt. */
export const PlanFeedItem = memo(PlanFeedItemBase);

const textShadow = {
  textShadowColor: 'rgba(0,0,0,0.45)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
} as const;

const styles = StyleSheet.create({
  page: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.md,
    gap: Spacing.md,
  },
  info: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.live,
  },
  pillText: {
    ...Typography.eyebrow,
    color: Colors.text,
  },
  pillDivider: {
    width: 1,
    height: 12,
    backgroundColor: Colors.borderStrong,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayLg + 2,
    lineHeight: FontSize.displayLg + 6,
    fontWeight: '800',
    letterSpacing: -1.2,
    ...textShadow,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  meta: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '600',
    ...textShadow,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  hostName: {
    flexShrink: 1,
    color: Colors.text,
    opacity: 0.85,
    fontSize: FontSize.meta,
    ...textShadow,
  },
  ctaWrap: {
    alignSelf: 'flex-start',
    marginTop: Spacing.sm,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md - 2,
  },
  ctaText: {
    fontSize: FontSize.bodyStrong,
    fontWeight: '800',
  },
  rail: {
    alignItems: 'center',
    gap: Spacing.lg,
  },
  railItem: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  railCircle: {
    width: RAIL_BUTTON,
    height: RAIL_BUTTON,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    color: Colors.text,
    fontSize: FontSize.meta,
    fontWeight: '700',
    ...textShadow,
  },
  hostRing: {
    width: RAIL_BUTTON,
    height: RAIL_BUTTON,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
