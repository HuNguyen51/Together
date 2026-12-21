import { isAxiosError } from 'axios';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GlassSurface } from '@/components/GlassSurface';
import { PageDots, PhotoCarousel } from '@/components/PhotoCarousel';
import { PhotoViewer } from '@/components/PhotoViewer';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Gradients, Motion, planCover, Radius, Spacing, Typography } from '@/constants/theme';
import { usePlan } from '@/hooks/usePlan';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { PlanDetail } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';
import { canManagePlan, formatPlanTime, formatSlots, isPlanPast } from '@/utils/formatPlan';

/** Chiều cao phần bìa gradient ở đầu màn (plan không có ảnh). */
const COVER_HEIGHT = 300;
/** Có ảnh thì cho bìa cao hơn để ảnh đáng xem. */
const PHOTO_COVER_HEIGHT = 400;

// Scrim bìa ảnh: trong suốt ở trên, tối dần cho chữ, kết thúc đúng màu nền trang để chân ảnh tan vào nền
// (không lộ vạch cắt giữa ảnh và phần nội dung bên dưới).
const PHOTO_SCRIM = {
  colors: ['rgba(8,9,11,0)', 'rgba(8,9,11,0.45)', 'rgba(8,9,11,0.88)', Colors.background],
  locations: [0.3, 0.6, 0.88, 1],
} as const;
// Bìa gradient (buổi không có ảnh): kết thúc đúng màu nền trang để không lộ đường cắt.
const NO_PHOTO_SCRIM = {
  colors: [...Gradients.cardScrim.colors, Colors.background],
  locations: [...Gradients.cardScrim.locations, 1],
} as const;

/**
 * M-04 Chi tiết bài đăng. Nút chính đổi theo `myRole` (docs/04): NONE → Xin tham gia, PENDING → Đang chờ,
 * MEMBER → Vào chat, HOST → Xem yêu cầu (n) + Vào chat (M-08) + Sửa buổi, cuối trang có "Huỷ buổi này" (F-14).
 * Buổi đã huỷ / đã qua: ai cũng thấy thông báo đóng; host và thành viên vẫn xem lại được chat.
 * Header là header native trong suốt (khai báo ở `app/_layout.tsx`).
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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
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
  return plan.status === 'FULL' ? null : closedReason(plan);
}

function ClosedNote({ text }: { text: string }) {
  return (
    <View style={styles.closedNote}>
      <Text style={styles.closedText}>{text}</Text>
    </View>
  );
}

function openChat(planId: string) {
  router.push({ pathname: '/plans/[id]/chat', params: { id: planId } });
}

/**
 * Khối hành động theo `myRole`. Mỗi màn chỉ một nút lime:
 * Xin tham gia (khách), Xem yêu cầu (host), Vào chat (thành viên).
 */
function PlanActions({ plan }: { plan: PlanDetail }) {
  const ended = endedReason(plan);
  switch (plan.myRole) {
    case 'HOST':
      // Buổi đã huỷ / đã qua: không duyệt, không sửa được nữa (R-07), chỉ còn xem lại chat.
      if (ended !== null) {
        return (
          <View style={styles.actions}>
            <ClosedNote text={ended} />
            <SecondaryButton label={Strings.planDetail.reviewChat} onPress={() => openChat(plan.id)} />
          </View>
        );
      }
      return (
        <View style={styles.actions}>
          <PrimaryButton
            label={Strings.planDetail.viewRequests(plan.pendingCount)}
            onPress={() => router.push({ pathname: '/plans/[id]/requests', params: { id: plan.id } })}
          />
          <View style={styles.actionRow}>
            <View style={styles.actionCell}>
              <SecondaryButton label={Strings.planDetail.openChat} onPress={() => openChat(plan.id)} />
            </View>
            <View style={styles.actionCell}>
              <SecondaryButton
                label={Strings.planDetail.edit}
                onPress={() => router.push({ pathname: '/plans/[id]/edit', params: { id: plan.id } })}
              />
            </View>
          </View>
        </View>
      );
    case 'MEMBER':
      if (plan.status === 'CANCELLED') {
        return (
          <View style={styles.actions}>
            <ClosedNote text={Strings.planDetail.closedCancelled} />
            <SecondaryButton label={Strings.planDetail.reviewChat} onPress={() => openChat(plan.id)} />
          </View>
        );
      }
      return (
        <View style={styles.actions}>
          <PrimaryButton label={Strings.planDetail.openChat} onPress={() => openChat(plan.id)} />
        </View>
      );
    case 'PENDING':
      // Buổi đã huỷ thì yêu cầu không bao giờ được duyệt nữa: nói rõ thay vì để "Đang chờ" mãi.
      if (ended !== null) return <ClosedNote text={ended} />;
      return (
        <View style={styles.actions}>
          <SecondaryButton label={Strings.planDetail.pending} disabled />
          <Text style={styles.actionHint}>{Strings.planDetail.pendingHint}</Text>
        </View>
      );
    default: {
      const reason = closedReason(plan);
      if (reason !== null) return <ClosedNote text={reason} />;
      return (
        <View style={styles.actions}>
          <PrimaryButton
            label={Strings.planDetail.join}
            onPress={() => router.push({ pathname: '/plans/[id]/join', params: { id: plan.id } })}
          />
        </View>
      );
    }
  }
}

type ContentProps = {
  plan: PlanDetail;
  /** true khi `plan` là bản tạm lấy từ cache list: chưa có vai trò, mô tả, thành viên. */
  detailLoading: boolean;
  refreshing: boolean;
  onRefresh: () => void;
};

function PlanDetailContent({ plan, detailLoading, refreshing, onRefresh }: ContentProps) {
  const insets = useSafeAreaInsets();
  const kindLabel = plan.kind === 'SCHEDULED' ? Strings.plans.kindScheduled : Strings.plans.kindOpen;
  const images = plan.images ?? [];
  const hasPhotos = images.length > 0;
  const [photoIndex, setPhotoIndex] = useState(0);
  // Chạm ảnh bìa: mở trình xem toàn màn tại ảnh đó (null = đóng).
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxxl }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.textSecondary} />}>
        {/*
          Bìa: có ảnh → băng ảnh vuốt trái/phải; không có → gradient theo danh mục như cũ.
          Trên cùng là scrim rồi tiêu đề (không đặt chữ thẳng lên ảnh khi chưa có scrim).
          Scrim và chữ để pointerEvents="none" để cú vuốt đi xuống băng ảnh bên dưới.
        */}
        <View style={[styles.cover, { height: hasPhotos ? PHOTO_COVER_HEIGHT : COVER_HEIGHT }]}>
          {hasPhotos ? (
            <View style={StyleSheet.absoluteFill}>
              <PhotoCarousel
              images={images}
              height={PHOTO_COVER_HEIGHT}
              onIndexChange={setPhotoIndex}
              onPressImage={setViewerIndex}
              pressLabel={Strings.planDetail.openPhoto}
            />
            </View>
          ) : (
            <LinearGradient colors={planCover(plan.category)} style={StyleSheet.absoluteFill} />
          )}
          <LinearGradient
            colors={hasPhotos ? PHOTO_SCRIM.colors : NO_PHOTO_SCRIM.colors}
            locations={hasPhotos ? PHOTO_SCRIM.locations : NO_PHOTO_SCRIM.locations}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.coverContent} pointerEvents="none">
            <GlassSurface style={styles.glassPill}>
              {plan.status === 'OPEN' && <View style={styles.liveDot} />}
              <Text style={styles.glassPillText}>
                {plan.status === 'CANCELLED' ? `${kindLabel} · ${Strings.planDetail.cancelledPill}` : kindLabel}
              </Text>
            </GlassSurface>
            <Text style={styles.title}>{plan.title}</Text>
            <PageDots count={images.length} index={Math.min(photoIndex, images.length - 1)} />
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.body}>
          {plan.myRole !== 'NONE' && (
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{Strings.planDetail.role[plan.myRole] ?? Strings.planDetail.role.NONE}</Text>
            </View>
          )}

          {detailLoading ? <LoadingView /> : <PlanActions plan={plan} />}

          <View style={styles.card}>
            <InfoRow label={Strings.plans.statTime} value={formatPlanTime(plan.startAt)} />
            <InfoRow label={Strings.planDetail.statAddress} value={plan.address ?? Strings.plans.noAddress} />
            <InfoRow label={Strings.plans.statArea} value={plan.area} />
            <InfoRow
              label={Strings.planDetail.statCategory}
              value={Strings.categories[plan.category] ?? Strings.categories.other}
            />
            <InfoRow label={Strings.plans.statSlots} value={formatSlots(plan)} />
          </View>

          {!detailLoading && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{Strings.planDetail.descriptionLabel}</Text>
              <Text style={plan.description ? styles.paragraph : styles.muted}>
                {plan.description ?? Strings.planDetail.noDescription}
              </Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{Strings.planDetail.hostLabel}</Text>
            <View style={styles.personRow}>
              <Avatar name={plan.host.displayName} url={plan.host.avatarUrl} size={36} />
              <Text style={styles.personName}>{plan.host.displayName}</Text>
            </View>
          </View>

          {!detailLoading && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>
                {Strings.planDetail.membersLabel(plan.members.length, plan.capacity)}
              </Text>
              {plan.members.length === 0 ? (
                <Text style={styles.muted}>{Strings.planDetail.noMembers}</Text>
              ) : (
                plan.members.map((member) => (
                  <View key={member.id} style={styles.personRow}>
                    <Avatar name={member.displayName} url={member.avatarUrl} size={36} />
                    <Text style={styles.personName}>{member.displayName}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {/* Huỷ buổi để cuối trang, tách xa các nút thường dùng, để khó bấm nhầm; bấm vào còn một bước xác nhận. */}
          {!detailLoading && plan.myRole === 'HOST' && canManagePlan(plan) && (
            <View style={styles.dangerZone}>
              <SecondaryButton
                tone="danger"
                label={Strings.planDetail.cancelPlan}
                onPress={() => router.push({ pathname: '/plans/[id]/cancel', params: { id: plan.id } })}
              />
              <Text style={styles.actionHint}>{Strings.planDetail.cancelPlanHint}</Text>
            </View>
          )}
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
  coverContent: {
    padding: Spacing.xl,
    gap: Spacing.md,
    alignItems: 'flex-start',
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
  title: {
    color: Colors.text,
    fontSize: FontSize.displayMd,
    lineHeight: FontSize.displayMd + 2,
    fontWeight: '800',
    letterSpacing: -1.2,
  },
  body: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.liveContainer,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  roleText: {
    color: Colors.live,
    fontSize: FontSize.meta,
    fontWeight: '700',
  },
  actions: {
    gap: Spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionCell: {
    flex: 1,
  },
  dangerZone: {
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  actionHint: {
    color: Colors.textMuted,
    fontSize: FontSize.label,
    textAlign: 'center',
  },
  closedNote: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  closedText: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  infoLabel: {
    ...Typography.eyebrow,
  },
  infoValue: {
    flexShrink: 1,
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '600',
    textAlign: 'right',
  },
  section: {
    gap: Spacing.md,
  },
  sectionLabel: {
    ...Typography.eyebrow,
  },
  paragraph: {
    color: Colors.text,
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  muted: {
    color: Colors.textMuted,
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  personName: {
    color: Colors.text,
    fontSize: FontSize.body,
    fontWeight: '600',
  },
});
