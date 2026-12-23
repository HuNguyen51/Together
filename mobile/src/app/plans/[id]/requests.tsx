import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { SecondaryButton } from '@/components/SecondaryButton';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useDecideJoinRequest, useJoinRequests } from '@/hooks/useJoinRequests';
import { usePlan } from '@/hooks/usePlan';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { JoinRequest } from '@/types/joinRequest';
import { getErrorMessage } from '@/utils/errorMessage';

/**
 * M-07 Yêu cầu tham gia (chỉ host). Mỗi dòng: người xin, lời nhắn, nút Duyệt / Từ chối.
 * Màn này không có nút lime: Duyệt là nút cream để không lặp nhiều nút chính trên một màn.
 * Header native (`app/_layout.tsx`), tiêu đề lớn.
 */
export default function JoinRequestsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const requestsQuery = useJoinRequests(id);
  // Dùng lại cache của M-04 để biết còn bao nhiêu chỗ.
  const planQuery = usePlan(id);
  const decide = useDecideJoinRequest(id);
  useRefetchOnFocus(QueryKeys.joinRequests(id ?? ''));
  const pull = usePullToRefresh(() => Promise.all([requestsQuery.refetch(), planQuery.refetch()]));

  const plan = planQuery.data;
  const isFull = plan !== undefined && (plan.status === 'FULL' || plan.memberCount >= plan.capacity);
  // Đang xử lý dòng nào, để chỉ dòng đó hiện vòng xoay.
  const busyId = decide.isPending ? (decide.variables?.requestId ?? null) : null;

  const run = useCallback(
    (request: JoinRequest, action: 'approve' | 'decline') => {
      decide.mutate(
        { requestId: request.id, action },
        { onError: (error) => Alert.alert(Strings.requests.failedTitle, getErrorMessage(error)) },
      );
    },
    [decide],
  );

  const confirmDecline = useCallback(
    (request: JoinRequest) => {
      Alert.alert(Strings.requests.declineTitle(request.user.displayName), Strings.requests.declineMessage, [
        { text: Strings.requests.cancel, style: 'cancel' },
        { text: Strings.requests.decline, style: 'destructive', onPress: () => run(request, 'decline') },
      ]);
    },
    [run],
  );

  const renderItem: ListRenderItem<JoinRequest> = ({ item }) => (
    <View style={styles.row}>
      <View style={styles.person}>
        <Avatar name={item.user.displayName} url={item.user.avatarUrl} size={40} />
        <View style={styles.personText}>
          <Text style={styles.name}>{item.user.displayName}</Text>
          <Text style={item.message ? styles.message : styles.noMessage}>
            {item.message ?? Strings.requests.noMessage}
          </Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <SecondaryButton
          label={Strings.requests.decline}
          size="small"
          disabled={busyId !== null}
          loading={busyId === item.id && decide.variables?.action === 'decline'}
          onPress={() => confirmDecline(item)}
        />
        <SecondaryButton
          label={Strings.requests.approve}
          tone="cream"
          size="small"
          disabled={isFull || busyId !== null}
          loading={busyId === item.id && decide.variables?.action === 'approve'}
          onPress={() => run(item, 'approve')}
        />
      </View>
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
    gap: Spacing.md,
  },
  person: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  personText: {
    flex: 1,
    gap: Spacing.xs,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
  message: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    lineHeight: 21,
  },
  noMessage: {
    color: Colors.textMuted,
    fontSize: FontSize.label,
    fontStyle: 'italic',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
});
