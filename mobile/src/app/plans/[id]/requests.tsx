import { useLocalSearchParams } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { JoinRequestRow } from '@/components/JoinRequestRow';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useJoinDecisionActions } from '@/hooks/useJoinDecisionActions';
import { useJoinRequests } from '@/hooks/useJoinRequests';
import { usePlan } from '@/hooks/usePlan';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { JoinRequest } from '@/types/joinRequest';
import { getErrorMessage } from '@/utils/errorMessage';
import { isPlanFull } from '@/utils/formatPlan';

/**
 * M-07 Yêu cầu tham gia của một buổi (chỉ host). Mọi buổi: M-14 `app/join-requests.tsx`.
 * Mỗi dòng: người xin, lời nhắn, nút Duyệt / Từ chối.
 * Màn này không có nút lime: Duyệt là nút cream để không lặp nhiều nút chính trên một màn.
 * Header native (`app/_layout.tsx`), tiêu đề lớn.
 */
export default function JoinRequestsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const requestsQuery = useJoinRequests(id);
  // Dùng lại cache của M-04 để biết còn bao nhiêu chỗ.
  const planQuery = usePlan(id);
  const actions = useJoinDecisionActions();
  useRefetchOnFocus(QueryKeys.joinRequests(id ?? ''));
  const pull = usePullToRefresh(() => Promise.all([requestsQuery.refetch(), planQuery.refetch()]));

  const plan = planQuery.data;
  const isFull = plan !== undefined && isPlanFull(plan);

  const renderItem: ListRenderItem<JoinRequest> = ({ item }) => (
    <View style={styles.row}>
      <JoinRequestRow
        request={item}
        busyAction={actions.busyActionOf(item.id)}
        disabled={actions.isBusy}
        isFull={isFull}
        onApprove={() => actions.approve(id, item)}
        onDecline={() => actions.decline(id, item)}
      />
    </View>
  );

  const renderEmpty = () => {
    if (requestsQuery.isPending) return <LoadingView />;
    if (requestsQuery.isError) {
      return (
        <ErrorView
          message={getErrorMessage(requestsQuery.error)}
          onRetry={() => {
            void requestsQuery.refetch();
          }}
        />
      );
    }
    return <EmptyView title={Strings.requests.emptyTitle} hint={Strings.requests.emptyHint} />;
  };

  return (
    <FlatList
      style={styles.root}
      contentInsetAdjustmentBehavior="automatic"
      data={requestsQuery.data ?? []}
      keyExtractor={(request) => request.id}
      renderItem={renderItem}
      ListHeaderComponent={
        plan ? (
          <View style={styles.summary}>
            <Text style={styles.summaryText}>{Strings.requests.slots(plan.memberCount, plan.capacity)}</Text>
            {isFull && <Text style={styles.fullText}>{Strings.requests.full}</Text>}
          </View>
        ) : undefined
      }
      ListEmptyComponent={renderEmpty}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xl }]}
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={pull.onRefresh}
          tintColor={Colors.textSecondary}
        />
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
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  summary: {
    gap: Spacing.xs,
    paddingBottom: Spacing.sm,
  },
  summaryText: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  fullText: {
    color: StatusColors.closed.color,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  row: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
});
