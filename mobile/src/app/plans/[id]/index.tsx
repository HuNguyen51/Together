import RNMaskedView from '@react-native-masked-view/masked-view';
import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ComponentType, type ReactElement } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { HeaderMenu } from '@/components/HeaderMenu';
import type { HeaderMenuItem } from '@/components/HeaderMenu.types';
import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { PageDots, PhotoCarousel } from '@/components/PhotoCarousel';
import { PhotoViewer } from '@/components/PhotoViewer';
import { PlanMembersCard } from '@/components/PlanMembersCard';
import { PressableScale } from '@/components/PressableScale';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { StatusPill } from '@/components/StatusPill';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Gradients, Motion, OnPhoto, Radius, Spacing } from '@/constants/theme';
import { usePlan } from '@/hooks/usePlan';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { PlanDetail } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';
import { canManagePlan, formatPlanTime, isPlanPast } from '@/utils/formatPlan';
import { sharePlan } from '@/utils/sharePlan';

/** Chiều cao phần đầu trang (tiêu đề nằm ở đáy) khi buổi không có ảnh. */
const COVER_HEIGHT = 300;
/** Có ảnh thì phần đầu cao hơn để ảnh đáng xem. */
const PHOTO_COVER_HEIGHT = 480;

// Kiểu khai báo của masked-view 0.3.2 không khớp kiểu JSX của RN 0.88; ép lại về đúng props dùng.
const MaskedView = RNMaskedView as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

/** Mô tả dài hơn mức này thì thu gọn, để khối trạng thái và nút tham gia không bị đẩy quá xa. */
const LONG_DESCRIPTION_CHARS = 320;
const LONG_DESCRIPTION_BREAKS = 6;
const COLLAPSED_LINES = 5;

const HOST_AVATAR = 48;

/**
 * M-04 Chi tiết bài đăng, trình bày như một tấm thiệp mời: ảnh bìa tan vào nền cùng màu với ảnh, tiêu đề · giờ · nơi
 * căn giữa, một dòng trạng thái hoặc nút chính theo `myRole` (docs/04), thẻ lời rủ của chủ buổi, thẻ thành viên.
 * Chat, chia sẻ, sửa, huỷ (F-14) nằm trong menu ba chấm ở góc phải header native trong suốt
 * (header khai báo ở `app/_layout.tsx`).
 */
export default function PlanDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const planQuery = usePlan(id);
  // Quay lại từ màn khác thì tải lại: host có thể vừa duyệt mình, hoặc có người mới xin vào.
  useRefetchOnFocus(QueryKeys.plan(id ?? ''));
  const pull = usePullToRefresh(planQuery.refetch);

  if (planQuery.isPending) {
    return (
      <View style={styles.centered}>
        <LoadingView />
      </View>
    );
  }

  if (planQuery.isError) {
    const notFound = isAxiosError(planQuery.error) && planQuery.error.response?.status === 404;
    return (
      <View style={styles.centered}>
        {notFound ? (
          <EmptyView title={Strings.planDetail.notFound} hint={Strings.errors.notFound} />
        ) : (
          <ErrorView
            message={getErrorMessage(planQuery.error)}
            onRetry={() => {
              void planQuery.refetch();
            }}
          />
        )}
      </View>
    );
  }

  return (
    <PlanDetailContent
      plan={planQuery.data}
      // Đang hiện tạm dữ liệu từ card ở list: phần chỉ chi tiết mới có thì chờ.
      detailLoading={planQuery.isPlaceholderData}
      refreshing={pull.refreshing}
      onRefresh={pull.onRefresh}
    />
  );
}

/** Mô tả của chủ buổi; dài quá thì thu gọn kèm "Xem thêm". */
function Description({ text }: { text: string | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return <Text style={styles.muted}>{Strings.planDetail.noDescription}</Text>;

  const long = text.length > LONG_DESCRIPTION_CHARS || text.split('\n').length > LONG_DESCRIPTION_BREAKS;
  return (
    <View style={styles.description}>
      <Text style={styles.paragraph} numberOfLines={long && !expanded ? COLLAPSED_LINES : undefined}>
        {text}
      </Text>
      {long && (
        <PressableScale
          hitSlop={Spacing.md}
          accessibilityRole="button"
          onPress={() => setExpanded((value) => !value)}>
          <Text style={styles.readMoreText}>
            {expanded ? Strings.planDetail.readLess : Strings.planDetail.readMore}
          </Text>
        </PressableScale>
      )}
    </View>
  );
}

/** Vì sao không xin vào được nữa (null = vẫn mở). "Đã qua giờ" tính khi đọc, giống server (R-06). */
function closedReason(plan: PlanDetail): string | null {
  if (plan.status === 'CANCELLED') return Strings.planDetail.closedCancelled;
  if (isPlanPast(plan)) return Strings.planDetail.closedPast;
  if (plan.status === 'FULL') return Strings.planDetail.closedFull;
  return null;
}

/** Huỷ / đã qua giờ: buổi không còn hoạt động, khác với "đã đủ người" (vẫn hoạt động bình thường). */
function endedReason(plan: PlanDetail): string | null {
  return plan.status === 'CANCELLED' || isPlanPast(plan) ? closedReason(plan) : null;
}

function openChat(planId: string) {
  router.push({ pathname: '/plans/[id]/chat', params: { id: planId } });
}

/**
 * Một dòng duy nhất dưới tiêu đề theo `myRole`: nhãn trạng thái nhỏ, hoặc nút chính nếu còn việc cần làm.
 * Các việc khác (chat, chia sẻ, sửa, huỷ) nằm trong menu ba chấm, xem `menuItems`.
 */
function PlanStatus({ plan }: { plan: PlanDetail }) {
  const ended = endedReason(plan);
  // Buổi đã huỷ / đã qua: yêu cầu không được duyệt nữa (R-07), nên ai cũng chỉ thấy trạng thái đóng.
  if (ended !== null) return <StatusPill tone="closed" label={ended} />;

  switch (plan.myRole) {
    case 'HOST':
      return (
        <PrimaryButton
          label={Strings.planDetail.viewRequests(plan.pendingCount)}
          onPress={() => router.push({ pathname: '/plans/[id]/requests', params: { id: plan.id } })}
        />
      );
    case 'MEMBER':
      return <StatusPill tone="joined" label={Strings.planDetail.joined} />;
    case 'PENDING':
      return <StatusPill tone="pending" label={Strings.planDetail.pending} />;
    default: {
      const reason = closedReason(plan);
      if (reason !== null) return <StatusPill tone="closed" label={reason} />;
      return (
        <PrimaryButton
          label={Strings.planDetail.join}
          onPress={() => router.push({ pathname: '/plans/[id]/join', params: { id: plan.id } })}
        />
      );
    }
  }
}

/** Việc làm được với buổi này, hiện trong menu ba chấm. Chỉ liệt kê việc người xem thật sự làm được. */
function menuItems(plan: PlanDetail): HeaderMenuItem[] {
  const items: HeaderMenuItem[] = [];
  const ended = endedReason(plan) !== null;
  const isHost = plan.myRole === 'HOST';

  if (isHost || plan.myRole === 'MEMBER') {
    // Buổi đã qua thì thành viên vẫn nhắn tiếp được; đã huỷ thì chỉ đọc lại.
    const readOnly = plan.status === 'CANCELLED' || (isHost && ended);
    items.push({
      key: 'chat',
      label: readOnly ? Strings.planDetail.reviewChat : Strings.planDetail.openChat,
      icon: 'bubble.left.and.bubble.right',
      onPress: () => openChat(plan.id),
    });
  }
  // Buổi đã huỷ / đã qua thì không còn gì để rủ.
  if (!ended) {
    items.push({
      key: 'share',
      label: Strings.planDetail.share,
      icon: 'square.and.arrow.up',
      onPress: () => sharePlan(plan),
    });
  }
  if (isHost && canManagePlan(plan)) {
    items.push(
      {
        key: 'edit',
        label: Strings.planDetail.edit,
        icon: 'pencil',
        onPress: () => router.push({ pathname: '/plans/[id]/edit', params: { id: plan.id } }),
      },
      // Bấm vào còn một bước xác nhận ở sheet huỷ.
      {
        key: 'cancel',
        label: Strings.planDetail.cancelPlan,
        icon: 'xmark.circle',
        destructive: true,
        onPress: () => router.push({ pathname: '/plans/[id]/cancel', params: { id: plan.id } }),
      },
    );
  }
  return items;
}

type ContentProps = {
  plan: PlanDetail;
  /** true khi `plan` là bản tạm lấy từ cache list: chưa có vai trò, thành viên. */
  detailLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
};

function PlanDetailContent({ plan, detailLoading, refreshing, onRefresh }: ContentProps) {
  const insets = useSafeAreaInsets();
  const ended = endedReason(plan) !== null;
  const menu = menuItems(plan);
  const images = plan.images ?? [];
  const hasPhotos = images.length > 0;
  const [photoIndex, setPhotoIndex] = useState(0);
  // Host vừa bỏ bớt ảnh thì vị trí cũ có thể vượt quá số ảnh còn lại.
  const currentPhoto = Math.max(0, Math.min(photoIndex, images.length - 1));
  // Chạm ảnh bìa: mở trình xem toàn màn tại ảnh đó (null = đóng).
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  return (
    <View style={styles.root}>
      <PhotoBackdrop photoUrl={images[currentPhoto]?.url ?? plan.thumbnailUrl} category={plan.category} />
      {menu.length > 0 && <HeaderMenu items={menu} accessibilityLabel={Strings.planDetail.menu} />}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxxl }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.text} />}>
        {/*
          Có ảnh: băng ảnh vuốt trái/phải, chân ảnh trong suốt dần để tan vào nền cùng màu phía sau.
          Không có ảnh: nền gradient của danh mục đã phủ cả trang.
          Chữ để pointerEvents="none" để cú vuốt đi xuống băng ảnh bên dưới.
        */}
        <View style={[styles.cover, { minHeight: hasPhotos ? PHOTO_COVER_HEIGHT : COVER_HEIGHT }]}>
          {hasPhotos && (
            <MaskedView
              style={styles.photo}
              maskElement={
                <LinearGradient
                  colors={['#000', '#000', 'transparent']}
                  locations={[0, 0.5, 0.92]}
                  style={StyleSheet.absoluteFill}
                />
              }>
              <PhotoCarousel
                images={images}
                height={PHOTO_COVER_HEIGHT}
                onIndexChange={setPhotoIndex}
                onPressImage={setViewerIndex}
                pressLabel={Strings.planDetail.openPhoto}
              />
            </MaskedView>
          )}
          {hasPhotos && (
            <LinearGradient
              colors={Gradients.titleScrim.colors}
              locations={Gradients.titleScrim.locations}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
          )}
          <View style={styles.coverContent} pointerEvents="none">
            <Text style={styles.title}>{plan.title}</Text>
            <View style={styles.meta}>
              <Text style={styles.metaText}>
                {plan.address ? `${formatPlanTime(plan.startAt)} · ${plan.area}` : formatPlanTime(plan.startAt)}
              </Text>
              <Text style={styles.metaText}>{plan.address || plan.area}</Text>
            </View>
            <PageDots count={images.length} index={currentPhoto} />
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.body}>
          {detailLoading ? <LoadingView /> : <PlanStatus plan={plan} />}

          <View style={styles.card}>
            <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={HOST_AVATAR} />
            <Text style={styles.hostText}>
              {!detailLoading && plan.myRole === 'HOST'
                ? Strings.planDetail.hostIsMe
                : Strings.planDetail.hostInvites(plan.host.displayName)}
            </Text>
            <Description text={plan.description} />
          </View>

          {!detailLoading && <PlanMembersCard plan={plan} ended={ended} />}
        </Animated.View>
      </ScrollView>
      {hasPhotos && <PhotoViewer images={images} startIndex={viewerIndex} onClose={() => setViewerIndex(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  cover: {
    justifyContent: 'flex-end',
  },
  photo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: PHOTO_COVER_HEIGHT,
  },
  coverContent: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayMd,
    lineHeight: FontSize.displayMd + 4,
    fontWeight: '800',
    letterSpacing: -1,
    textAlign: 'center',
  },
  meta: {
    alignItems: 'center',
    gap: 2,
  },
  metaText: {
    color: Colors.text,
    fontSize: FontSize.button,
    lineHeight: 23,
    fontWeight: '500',
    textAlign: 'center',
  },
  // Thẻ rộng gần sát mép như thiệp mời, các khối cách nhau hẹp để đọc thành một cụm.
  body: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  card: {
    alignItems: 'center',
    backgroundColor: OnPhoto.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: OnPhoto.border,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  hostText: {
    color: Colors.text,
    fontSize: FontSize.button,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  paragraph: {
    color: Colors.text,
    fontSize: FontSize.button,
    lineHeight: 24,
    textAlign: 'center',
  },
  muted: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.body,
    lineHeight: 22,
    textAlign: 'center',
  },
  readMoreText: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
});
