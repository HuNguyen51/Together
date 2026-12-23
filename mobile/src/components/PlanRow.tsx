import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { SurfaceTone } from '@/constants/backgrounds';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, planCover, Radius, Spacing, StatusColors } from '@/constants/theme';
import type { Plan } from '@/types/plan';
import { formatPlanShortTime } from '@/utils/formatPlan';

import { PressableScale } from './PressableScale';

type Props = {
  plan: Plan;
  /** Mở trang chi tiết buổi (M-04). */
  onPress: (plan: Plan) => void;
  /**
   * Có thì bấm phần chữ của thẻ sẽ vào thẳng chat (M-08); chỉ truyền cho buổi mình tạo / đã được duyệt.
   * Không truyền thì bấm chỗ nào trên thẻ cũng mở chi tiết.
   */
  onChatPress?: (plan: Plan) => void;
  /** Màu chữ phụ theo phông nền. Bỏ trống thì dùng màu mặc định. */
  tone?: SurfaceTone;
};

/**
 * Trạng thái kết thúc của buổi: đã huỷ / đã qua giờ, còn mở thì null.
 * Không vẽ nhãn chữ trên thẻ (chỉ dùng cho VoiceOver); thẻ thể hiện bằng hiệu ứng, xem PlanRowBase.
 */
function statusLabel(plan: Plan): string | null {
  if (plan.status === 'CANCELLED') return Strings.myPlans.statusCancelled;
  if (plan.kind === 'SCHEDULED' && plan.startAt !== null && Date.parse(plan.startAt) < Date.now()) {
    return Strings.myPlans.statusPast;
  }
  return null;
}

/**
 * Thẻ một buổi ở M-06, không có khung nền bao quanh để thumbnail sát mép và to hơn.
 * Trái: thumbnail (hoặc ô màu theo danh mục). Phải: tiêu đề (tối đa 2 dòng), khu vực, hàng giờ hẹn + số người.
 *
 * Hai vùng bấm (hướng dẫn: docs/08-user-guide.md):
 * - Bấm ảnh: luôn mở trang chi tiết.
 * - Bấm phần còn lại: vào chat nhanh nếu đã ở trong buổi (`onChatPress`), chưa thì mở trang chi tiết.
 *
 * Buổi đã kết thúc không có nhãn, chỉ đổi hiệu ứng: ảnh phủ lớp tối, chữ mờ đi;
 * riêng buổi đã huỷ thì tiêu đề bị gạch ngang để phân biệt với buổi đã qua.
 */
function PlanRowBase({ plan, onPress, onChatPress, tone }: Props) {
  const status = statusLabel(plan);
  const closed = status !== null;
  const cancelled = plan.status === 'CANCELLED';
  // Còn chỗ (vẫn tham gia được): số người xanh lá; đủ người: trắng như chữ thường.
  const full = plan.memberCount >= plan.capacity;
  const membersColor = full ? Colors.text : StatusColors.open.color;
  const openDetail = () => onPress(plan);
  const openBody = onChatPress ? () => onChatPress(plan) : openDetail;

  return (
    <View style={styles.row}>
      <PressableScale
        onPress={openDetail}
        accessibilityRole="button"
        accessibilityLabel={Strings.myPlans.openDetail(plan.title)}>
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
          {closed && <View style={styles.dim} />}
        </LinearGradient>
      </PressableScale>

      <PressableScale
        style={[styles.body, closed && styles.closed]}
        onPress={openBody}
        accessibilityRole="button"
        accessibilityValue={status !== null ? { text: status } : undefined}
        accessibilityHint={onChatPress ? Strings.myPlans.openChatHint : Strings.myPlans.openDetailHint}>
        <Text style={[styles.title, cancelled && styles.titleCancelled]} numberOfLines={2}>
          {plan.title}
        </Text>
        <Text style={[styles.meta, tone !== undefined && { color: tone.textSecondary }]} numberOfLines={1}>
          {plan.area}
        </Text>
        {/* Hàng thông tin kẻ như bảng: cột số người rộng cố định + số cùng độ rộng (tabular-nums),
            nên icon đồng hồ của mọi thẻ thẳng một hàng dọc dù "0/1" hay "10/12". */}
        <View style={styles.tags}>
          <View
            style={[styles.tag, styles.membersCell]}
            accessible
            accessibilityLabel={Strings.myPlans.membersA11y(plan.memberCount, plan.capacity)}>
            <SymbolView name={{ ios: 'person.fill', android: 'person' }} tintColor={membersColor} size={13} />
            <Text style={[styles.tagText, { color: membersColor }]} numberOfLines={1}>
              {Strings.myPlans.members(plan.memberCount, plan.capacity)}
            </Text>
          </View>
          <View style={styles.tag}>
            <SymbolView name={{ ios: 'clock.fill', android: 'schedule' }} tintColor={Colors.text} size={13} />
            <Text style={styles.tagText}>{formatPlanShortTime(plan.startAt)}</Text>
          </View>
        </View>
      </PressableScale>
    </View>
  );
}

export const PlanRow = memo(PlanRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  // Buổi đã huỷ / đã qua: chữ mờ đi, ảnh phủ lớp tối (`dim`).
  closed: {
    opacity: 0.55,
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  titleCancelled: {
    textDecorationLine: 'line-through',
  },
  // Ảnh ngang 3:2 (thấp hơn 4:3 cũ) cho danh sách gọn, giống kiểu thẻ bài viết Hưng gửi làm mẫu.
  swatch: {
    width: 136,
    aspectRatio: 3 / 2,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: {
    color: Colors.text,
    fontSize: FontSize.displayXs,
    fontWeight: '800',
  },
  // Vùng chữ cao bằng cả thẻ để dễ bấm vào chat nhanh.
  body: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    gap: Spacing.xs + 2,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.input,
    lineHeight: FontSize.input + 5,
    fontWeight: '700',
  },
  meta: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
  },
  // Giờ hẹn · số người · nhãn trạng thái; màn hẹp thì xuống dòng thay vì bị cắt.
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.sm,
    rowGap: Spacing.xs,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  tagText: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '400',
    fontVariant: ['tabular-nums'],
  },
  // Vừa khít "2/4" kèm icon để hai cột đứng gần nhau; số 2 chữ số ("10/12") chỉ đẩy cột giờ ra một chút.
  membersCell: {
    minWidth: 50,
  },
});
