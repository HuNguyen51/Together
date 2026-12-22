import { GlassContainer } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, planCover, Radius, Spacing, Typography } from '@/constants/theme';
import type { Plan } from '@/types/plan';
import { formatPlanTime } from '@/utils/formatPlan';

import { Avatar } from './Avatar';
import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

type Props = {
  plan: Plan;
  /** Chiều cao một trang = chiều cao vùng hiển thị của list, để mỗi lần vuốt dừng đúng một buổi. */
  height: number;
  /** Khoảng chừa dưới đáy để nội dung không bị thanh tab nổi che. */
  bottomInset: number;
  /** Chiều cao phần đầu màn nổi trên feed (tiêu đề + chip lọc); bố cục không ảnh căn giữa phía dưới phần này. */
  topInset?: number;
  onOpen: (plan: Plan) => void;
  onShare: (plan: Plan) => void;
};

/** Scrim dưới: trong suốt ở nửa trên, tối dần về đáy để tiêu đề chữ to luôn đọc được trên mọi ảnh. */
const BOTTOM_SCRIM = {
  colors: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.85)'],
  locations: [0.35, 0.6, 1],
} as const;

/** Viền tối nhẹ trên/dưới và hai bên cho trang không ảnh, để mắt dồn vào giữa. */
const VIGNETTE = {
  colors: ['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.45)'],
  locations: [0, 0.3, 0.7, 1],
} as const;
const VIGNETTE_SIDES = {
  colors: ['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.25)'],
  locations: [0, 0.2, 0.8, 1],
} as const;

/** Mô tả trên feed chỉ là đoạn ngắn: tối đa ngần này ký tự và số dòng, phần còn lại xem ở chi tiết. */
const DESCRIPTION_MAX_CHARS = 120;
const DESCRIPTION_LINES = 2;

/** Gom khoảng trắng/xuống dòng thành một dòng và cắt bớt kèm "…" nếu quá dài; null nếu không có mô tả. */
function shortDescription(text: string | null): string | null {
  const flat = text?.replace(/\s+/g, ' ').trim();
  if (!flat) return null;
  return flat.length > DESCRIPTION_MAX_CHARS ? `${flat.slice(0, DESCRIPTION_MAX_CHARS).trimEnd()}…` : flat;
}

const RAIL_BUTTON = 52;
/** Nút tròn phụ (số người, chia sẻ) nhỏ hơn avatar; cột căn giữa nên vẫn thẳng trục với avatar. */
const RAIL_SMALL_BUTTON = 44;

type RailButtonProps = {
  /** Biểu tượng trong nút; hoặc dùng `value` để hiện chữ/số trực tiếp trong nút. */
  icon?: SymbolViewProps['name'];
  value?: string;
  label?: string;
  accessibilityLabel: string;
  onPress: () => void;
};

/** Nút tròn kính trong cụm hành động bên phải, nhãn nhỏ nằm dưới (kiểu TikTok). */
function RailButton({ icon, value, label, accessibilityLabel, onPress }: RailButtonProps) {
  return (
    <PressableScale
      style={styles.railItem}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}>
      <GlassSurface interactive style={styles.railCircle}>
        {value !== undefined ? (
          <Text style={styles.railValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
        ) : (
          icon !== undefined && <SymbolView name={icon} tintColor={Colors.text} size={20} weight="semibold" />
        )}
      </GlassSurface>
      {label !== undefined && (
        <Text style={styles.railLabel} numberOfLines={1}>
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

type PartProps = {
  plan: Plan;
  onOpen: () => void;
};

/**
 * Khối thông tin của một buổi (dùng chung cho cả hai bố cục): pill loại · danh mục, tiêu đề,
 * giờ · khu vực, địa điểm, tên chủ buổi. Luôn căn trái.
 */
function KindPill({ plan }: { plan: Plan }) {
  const kindLabel = plan.kind === 'SCHEDULED' ? Strings.plans.kindScheduled : Strings.plans.kindOpen;
  const category = Strings.categories[plan.category] ?? Strings.categories.other;
  const isOpen = plan.status === 'OPEN';
  return (
    <GlassSurface style={styles.pill}>
      {isOpen && <View style={styles.liveDot} />}
      <Text style={styles.pillText}>{kindLabel}</Text>
      <View style={styles.pillDivider} />
      <Text style={styles.pillText}>{category.toUpperCase()}</Text>
    </GlassSurface>
  );
}

function HostLine({ plan }: { plan: Plan }) {
  const description = shortDescription(plan.description);
  return (
    // Tên chủ buổi (avatar đã có ở cột nút bên phải) và mô tả ngắn ngay bên dưới.
    <View style={styles.hostBlock}>
      <Text style={styles.hostName} numberOfLines={1}>
        {plan.host.displayName}
      </Text>
      {description !== null && (
        <Text style={styles.description} numberOfLines={DESCRIPTION_LINES}>
          {description}
        </Text>
      )}
    </View>
  );
}

/**
 * centered: dùng cho bố cục không ảnh. Khi đó tên chủ buổi không nằm ở đây
 * mà nằm riêng ở góc dưới trái (xem TextLayout).
 */
function PlanInfo({ plan, onOpen, centered = false }: PartProps & { centered?: boolean }) {
  return (
    <View style={[styles.info, centered && styles.infoCentered]} pointerEvents="box-none">
      <KindPill plan={plan} />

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

      {!centered && <HostLine plan={plan} />}

    </View>
  );
}

/** Cột nút tròn bên phải (dùng chung): avatar chủ buổi, số người, Gửi. Vị trí giống nhau ở cả hai bố cục. */
function ActionRail({ plan, onOpen, onShare }: PartProps & { onShare: () => void }) {
  return (
    // Các nút kính đứng sát nhau nên gom vào GlassContainer để iOS 26 hoà chúng như nút hệ thống.
    <GlassContainer spacing={Spacing.md} style={styles.rail}>
      <PressableScale
        style={styles.railItem}
        accessibilityRole="button"
        accessibilityLabel={Strings.plans.hostA11y(plan.host.displayName)}
        onPress={onOpen}>
        <View style={styles.hostRing}>
          <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={RAIL_BUTTON - 4} />
        </View>
      </PressableScale>
      <RailButton
        value={Strings.plans.members(plan.memberCount, plan.capacity)}
        accessibilityLabel={Strings.plans.membersA11y(plan.memberCount, plan.capacity)}
        onPress={onOpen}
      />
      <RailButton
        icon={{ ios: 'square.and.arrow.up', android: 'share' }}
        accessibilityLabel={Strings.plans.share}
        onPress={onShare}
      />
    </GlassContainer>
  );
}

type LayoutProps = PartProps & {
  onShare: () => void;
  topInset: number;
  bottomInset: number;
};

/** Bố cục buổi CÓ ảnh (giữ như cũ): ảnh phủ kín trang + scrim chân, khối thông tin ở đáy cạnh cột nút. */
function PhotoLayout({ plan, onOpen, onShare, bottomInset }: LayoutProps) {
  return (
    <>
      {/* Bấm vào vùng trống của trang để mở chi tiết. Không co giãn vì cả trang co lại trông rất lạ. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onOpen} accessibilityRole="button" accessibilityLabel={plan.title}>
        <LinearGradient colors={planCover(plan.category)} style={StyleSheet.absoluteFill} />
        <Image
          source={{ uri: plan.thumbnailUrl ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          cachePolicy="memory-disk"
          recyclingKey={plan.id}
          priority="high"
          accessibilityIgnoresInvertColors
        />
        <LinearGradient colors={BOTTOM_SCRIM.colors} locations={BOTTOM_SCRIM.locations} style={StyleSheet.absoluteFill} />
      </Pressable>

      {/* box-none: phần trống trong lớp nội dung để chạm xuyên xuống vùng bấm của cả trang. */}
      <View style={[styles.content, { paddingBottom: bottomInset }]} pointerEvents="box-none">
        <PlanInfo plan={plan} onOpen={onOpen} />
        <ActionRail plan={plan} onOpen={onOpen} onShare={onShare} />
      </View>
    </>
  );
}

/**
 * Bố cục buổi KHÔNG có ảnh: nền gradient theo danh mục + viền tối nhẹ 4 góc (không cần scrim chân vì không có ảnh).
 * Khối thông tin (vẫn căn trái) nằm giữa màn theo chiều dọc, trong khoảng từ dưới hàng chip lọc tới trên thanh tab.
 * Tên chủ buổi nằm ở góc dưới trái; cột nút bên phải đứng đúng vị trí như bố cục có ảnh.
 */
function TextLayout({ plan, onOpen, onShare, topInset, bottomInset }: LayoutProps) {
  // Vùng căn giữa: từ mép dưới hàng chip lọc tới mép trên nhóm "Tạo bởi" (đo chiều cao nhóm khi hiển thị).
  const [tagGroupHeight, setTagGroupHeight] = useState(0);
  const handleTagGroupLayout = (event: LayoutChangeEvent) => {
    setTagGroupHeight(Math.round(event.nativeEvent.layout.height));
  };

  return (
    <>
      <Pressable style={StyleSheet.absoluteFill} onPress={onOpen} accessibilityRole="button" accessibilityLabel={plan.title}>
        <LinearGradient colors={planCover(plan.category)} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={VIGNETTE.colors} locations={VIGNETTE.locations} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={VIGNETTE_SIDES.colors}
          locations={VIGNETTE_SIDES.locations}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Pressable>

      <View
        style={[styles.centerContent, { paddingTop: topInset, paddingBottom: bottomInset + tagGroupHeight }]}
        pointerEvents="box-none">
        <PlanInfo plan={plan} onOpen={onOpen} centered />
      </View>

      {/* Hàng đáy giống PhotoLayout: tên chủ buổi bên trái, cột nút bên phải ở đúng vị trí cũ. */}
      <View style={[styles.content, { paddingBottom: bottomInset }]} pointerEvents="box-none">
        <View style={styles.tagGroup} pointerEvents="box-none" onLayout={handleTagGroupLayout}>
          <HostLine plan={plan} />
        </View>
        <ActionRail plan={plan} onOpen={onOpen} onShare={onShare} />
      </View>
    </>
  );
}

/**
 * Một buổi đi chơi chiếm trọn một trang của feed Khám phá (vuốt dọc kiểu TikTok).
 * Thẻ cha: chọn bố cục theo việc buổi có ảnh bìa hay không; dữ liệu đổ vào PlanInfo + ActionRail dùng chung.
 * Chỉ các lớp nổi (pill, nút tròn) dùng Liquid Glass; ảnh và chữ là nội dung chính nên không bọc kính.
 */
function PlanFeedItemBase({ plan, height, topInset = 0, bottomInset, onOpen, onShare }: Props) {
  const open = () => onOpen(plan);
  const share = () => onShare(plan);
  const Layout = plan.thumbnailUrl !== null ? PhotoLayout : TextLayout;

  return (
    <View style={[styles.page, { height }]}>
      <Layout plan={plan} onOpen={open} onShare={share} topInset={topInset} bottomInset={bottomInset} />
    </View>
  );
}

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
  // Bố cục không ảnh: khối thông tin căn giữa theo chiều dọc; chừa bên phải đúng bề rộng cột nút để không đè lên.
  centerContent: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.md + RAIL_BUTTON + Spacing.md,
  },
  tagGroup: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  info: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  // Trong cột căn giữa: chỉ cao bằng nội dung (flex: 1 sẽ kéo khối cao hết màn và dồn chữ lên trên).
  infoCentered: {
    flex: 0,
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
  hostBlock: {
    alignSelf: 'stretch',
    gap: 2,
  },
  description: {
    color: Colors.text,
    opacity: 0.85,
    fontSize: FontSize.meta,
    lineHeight: FontSize.meta + 5,
    ...textShadow,
  },
  // Tên đậm hơn mô tả để tách hai dòng.
  hostName: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.meta,
    fontWeight: '700',
    ...textShadow,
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
    width: RAIL_SMALL_BUTTON,
    height: RAIL_SMALL_BUTTON,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railValue: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: Spacing.xs,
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
