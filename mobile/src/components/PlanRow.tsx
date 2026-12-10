import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, planCover, Radius, Spacing } from '@/constants/theme';
import type { Plan } from '@/types/plan';
import { formatPlanTime } from '@/utils/formatPlan';

import { PressableScale } from './PressableScale';

type Props = {
  plan: Plan;
  onPress: (plan: Plan) => void;
  /** Có thì hiện nút chat tròn thay cho mũi tên (chỉ cho buổi mình tạo / đã tham gia). */
  onChatPress?: (plan: Plan) => void;
};

/** Nhãn trạng thái ngắn: đã huỷ / đã qua giờ / đã đủ, còn mở thì không có nhãn. */
function statusLabel(plan: Plan): string | null {
  if (plan.status === 'CANCELLED') return Strings.myPlans.statusCancelled;
  if (plan.kind === 'SCHEDULED' && plan.startAt !== null && Date.parse(plan.startAt) < Date.now()) {
    return Strings.myPlans.statusPast;
  }
  if (plan.status === 'FULL') return Strings.myPlans.statusFull;
  return null;
}

/**
 * Dòng gọn của một buổi ở M-06: thumbnail (hoặc ô màu theo danh mục nếu không có ảnh), tiêu đề, giờ + khu vực, số người.
 * Card lớn của Khám phá quá cao cho một danh sách chia nhóm.
 */
function PlanRowBase({ plan, onPress, onChatPress }: Props) {
  const status = statusLabel(plan);
  const closed = plan.status === 'CANCELLED' || status === Strings.myPlans.statusPast;

  return (
    <PressableScale style={[styles.row, closed && styles.closed]} onPress={() => onPress(plan)}>
      <LinearGradient colors={planCover(plan.category)} style={styles.swatch}>
        {plan.thumbnailUrl !== null ? (
          <Image
            source={{ uri: plan.thumbnailUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            recyclingKey={plan.id}
          />
        ) : (
          <Text style={styles.swatchText}>
            {(Strings.categories[plan.category] ?? Strings.categories.other).charAt(0)}
          </Text>
        )}
      </LinearGradient>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {plan.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatPlanTime(plan.startAt)} · {plan.area}
        </Text>
        <View style={styles.tags}>
          <Text style={styles.members}>{Strings.myPlans.members(plan.memberCount, plan.capacity)}</Text>
          {status !== null && (
            <View style={[styles.badge, plan.status === 'FULL' && !closed && styles.badgeFull]}>
              <Text style={[styles.badgeText, plan.status === 'FULL' && !closed && styles.badgeTextFull]}>{status}</Text>
            </View>
          )}
        </View>
      </View>
      {onChatPress ? (
        <PressableScale
          style={styles.chatButton}
          onPress={() => onChatPress(plan)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={Strings.myPlans.openChat}>
          <SymbolView
            name={{ ios: 'bubble.left.and.bubble.right.fill', android: 'forum' }}
            tintColor={Colors.text}
            size={16}
          />
        </PressableScale>
      ) : (
        <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right' }} tintColor={Colors.textMuted} size={14} />
      )}
    </PressableScale>
  );
}

export const PlanRow = memo(PlanRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  closed: {
    opacity: 0.55,
  },
  swatch: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  meta: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
  },
  tags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  members: {
    color: Colors.textMuted,
    fontSize: FontSize.meta,
    fontWeight: '600',
  },
  chatButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  badgeFull: {
    backgroundColor: Colors.liveContainer,
  },
  badgeText: {
    color: Colors.textSecondary,
    fontSize: FontSize.caption,
    fontWeight: '700',
  },
  badgeTextFull: {
    color: Colors.live,
  },
});
