import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JoinRequestRow } from '@/components/JoinRequestRow';
import { PlanThumbnail } from '@/components/PlanThumbnail';
import { PressableScale } from '@/components/PressableScale';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Motion, Radius, Spacing, Typography } from '@/constants/theme';
import { useJoinDecisionActions } from '@/hooks/useJoinDecisionActions';
import { useMyJoinRequests } from '@/hooks/useJoinRequests';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { PlanJoinRequests } from '@/types/joinRequest';
import { getErrorMessage } from '@/utils/errorMessage';
import { formatPlanShortTime, isPlanFull } from '@/utils/formatPlan';

/**
 * M-14 Mọi yêu cầu đang chờ trên các buổi mình tạo (`GET /me/join-requests`), mở từ dòng đầu Buổi của tôi.
 * Mỗi thẻ là một buổi: trên cùng là buổi được xin vào (chạm để mở M-04), bên dưới là từng người xin
 * với lời nhắn và nút Duyệt / Từ chối. Xử lý xong thì dòng đó biến mất.
 */
export default function MyJoinRequestsScreen() {
  const insets = useSafeAreaInsets();
  const query = useMyJoinRequests();
  const actions = useJoinDecisionActions();
  useRefetchOnFocus(QueryKeys.myJoinRequests);
  const pull = usePullToRefresh(query.refetch);

  const renderItem: ListRenderItem<PlanJoinRequests> = ({ item: { plan, requests } }) => {
    const isFull = isPlanFull(plan);
    const time = formatPlanShortTime(plan.startAt);
    return (
      <View style={styles.card}>
        <PressableScale
          style={styles.plan}
          to={Motion.pressScaleLarge}
          accessibilityRole="button"
          accessibilityLabel={[Strings.requests.planEyebrow, plan.title, time, plan.area].join(', ')}
          accessibilityHint={Strings.myPlans.openDetailHint}
          onPress={() => router.push({ pathname: '/plans/[id]', params: { id: plan.id } })}>
          <PlanThumbnail plan={plan} style={styles.thumbnail} />
          <View style={styles.planText}>
            <Text style={styles.eyebrow}>{Strings.requests.planEyebrow}</Text>
            <Text style={styles.title} numberOfLines={2}>
              {plan.title}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {time} · {plan.area}
            </Text>
            <Text style={styles.meta}>
              {isFull ? Strings.requests.full : Strings.requests.slots(plan.memberCount, plan.capacity)}
            </Text>
          </View>
        </PressableScale>
        {requests.map((request) => (
          <View key={request.id} style={styles.request}>
            <JoinRequestRow
              request={request}
              busyAction={actions.busyActionOf(request.id)}
              disabled={actions.isBusy}
              isFull={isFull}
              onApprove={() => actions.approve(plan.id, request)}
              onDecline={() => actions.decline(plan.id, request)}
            />
          </View>
        ))}
      </View>
    );
  };

  const renderEmpty = () => {
    if (query.isPending) return <LoadingView />;
    if (query.isError) {
      return (
        <ErrorView
          message={getErrorMessage(query.error)}
          onRetry={() => {
            void query.refetch();
          }}
        />
      );
    }
    return <EmptyView title={Strings.requests.allDoneTitle} hint={Strings.requests.emptyHint} />;
  };

  return (
    <FlatList
      style={styles.root}
      contentInsetAdjustmentBehavior="automatic"
      data={query.data?.items ?? []}
      keyExtractor={({ plan }) => plan.id}
      renderItem={renderItem}
      ListEmptyComponent={renderEmpty}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      refreshControl={
        <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={Colors.textSecondary} />
      }
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  thumbnail: {
    width: 72,
    aspectRatio: 1,
  },
  planText: {
    flex: 1,
    gap: Spacing.xs,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '700',
  },
  meta: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
  },
  request: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.lg,
  },
});
