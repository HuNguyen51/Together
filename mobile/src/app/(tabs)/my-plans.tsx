import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { KeywordSearchField } from '@/components/KeywordSearchField';
import { MyPlansFilterBar } from '@/components/MyPlansFilterBar';
import { PendingRequestsBanner } from '@/components/PendingRequestsBanner';
import { PlanRow } from '@/components/PlanRow';
import { closeOpenSwipeRow } from '@/components/SwipeActionRow';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, Layout, Spacing } from '@/constants/theme';
import { useMyJoinRequests } from '@/hooks/useJoinRequests';
import { useMyPlans } from '@/hooks/useMyPlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { MyPlansGroup, MyPlansTime, Plan } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';

const GROUPS: { key: MyPlansGroup; label: string }[] = [
  { key: 'hosting', label: Strings.myPlans.filterHosting },
  { key: 'joined', label: Strings.myPlans.filterJoined },
  { key: 'pending', label: Strings.myPlans.filterPending },
];

const TIMES: { key: MyPlansTime; label: string }[] = [
  { key: 'upcoming', label: Strings.myPlans.filterUpcoming },
  { key: 'past', label: Strings.myPlans.filterPast },
];

/**
 * M-06 Buổi của tôi (`GET /me/plans?time=`).
 * Trên cùng: dòng "N yêu cầu chờ duyệt" (chỉ khi có người chờ mình duyệt, mở M-14), ô tìm từ khoá (tạm chưa lọc), rồi bộ lọc native (MyPlansFilterBar):
 * - Nhóm: thanh phân đoạn Tôi tạo · Tham gia · Chờ duyệt — luôn chọn đúng một, có số buổi; đổi nhóm không gọi
 *   lại API vì một lần gọi đã trả đủ ba nhóm.
 * - Thời gian: menu Mọi lúc · Sắp tới · Đã qua; lọc ở server.
 * Chạm thẻ mở M-04; vuốt trái thẻ hiện nút Vào chat (Tôi tạo, Tham gia), xem PlanRow.
 * Nền là phông nền người dùng chọn ở tab Hồ sơ; thẻ, ô tìm đổi tông theo (`tone`).
 */
export default function MyPlansScreen() {
  const [group, setGroup] = useState<MyPlansGroup>('hosting');
  const [time, setTime] = useState<MyPlansTime | null>(null);
  // TODO(tìm kiếm): ô từ khoá mới đặt chỗ, chưa lọc. Khi backend có `q` cho /me/plans thì truyền vào useMyPlans.
  const [keyword, setKeyword] = useState('');
  const { theme } = useBackgroundTheme();

  const myPlansQuery = useMyPlans(time);
  // Mở lại tab thì tải lại: host có thể vừa duyệt mình ở máy khác.
  useRefetchOnFocus(QueryKeys.myPlansByTime(time));
  // Người đang chờ mình duyệt; chưa tải được thì coi như chưa có, không chặn danh sách buổi.
  const joinRequestsQuery = useMyJoinRequests();
  useRefetchOnFocus(QueryKeys.myJoinRequests);
  const pendingCount = joinRequestsQuery.data?.total ?? 0;
  const pull = usePullToRefresh(() => Promise.all([myPlansQuery.refetch(), joinRequestsQuery.refetch()]));

  const data = myPlansQuery.data;
  const plans = data ? data[group] : [];
  // Chỉ buổi mình tạo / đã được duyệt mới có chat (R-05).
  const canChat = group !== 'pending';

  const openPlan = useCallback((plan: Plan) => {
    router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
  }, []);

  const openChat = useCallback((plan: Plan) => {
    router.push({ pathname: '/plans/[id]/chat', params: { id: plan.id } });
  }, []);

  const renderEmpty = () => {
    if (myPlansQuery.isPending) return <LoadingView />;
    if (myPlansQuery.isError) {
      return (
        <ErrorView
          message={getErrorMessage(myPlansQuery.error)}
          onRetry={() => {
            void myPlansQuery.refetch();
          }}
        />
      );
    }
    const nothingAtAll = time === null && data && GROUPS.every(({ key }) => data[key].length === 0);
    return nothingAtAll ? (
      <EmptyView title={Strings.myPlans.emptyTitle} hint={Strings.myPlans.emptyHint} />
    ) : (
      <EmptyView title={Strings.myPlans.emptyFilteredTitle} hint={Strings.myPlans.emptyFilteredHint} />
    );
  };

  // Truyền phần tử (không phải component) để ô nhập không bị dựng lại và mất bàn phím khi gõ.
  const header = (
    <View style={styles.header}>
      {pendingCount > 0 && (
        <PendingRequestsBanner count={pendingCount} tone={theme} onPress={() => router.push('/join-requests')} />
      )}
      <KeywordSearchField
        value={keyword}
        onChangeText={setKeyword}
        placeholder={Strings.myPlans.searchPlaceholder}
        tone={theme}
      />
      <MyPlansFilterBar
        groups={GROUPS.map(({ key, label }) => ({ key, label, count: data?.[key].length }))}
        group={group}
        onGroupChange={setGroup}
        times={TIMES}
        time={time}
        onTimeChange={setTime}
      />
    </View>
  );

  return (
    <View style={styles.root}>
      <LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <FlatList
          data={plans}
          keyExtractor={(plan) => plan.id}
          renderItem={({ item }) => (
            <PlanRow plan={item} onPress={openPlan} onChatPress={canChat ? openChat : undefined} tone={theme} />
          )}
          ListHeaderComponent={header}
          ListEmptyComponent={renderEmpty}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onScrollBeginDrag={closeOpenSwipeRow}
          refreshControl={
            <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={theme.textSecondary} />
          }
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safe: {
    flex: 1,
  },
  // Lề ngang hẹp hơn chuẩn Spacing.xl (24) của app để thẻ và chip rộng gần sát mép, theo mẫu Hưng gửi.
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Layout.tabBarClearance,
  },
  header: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  // Thẻ không có khung nền; khoảng cách vừa đủ để tách các buổi mà danh sách vẫn gọn.
  separator: {
    height: Spacing.md,
  },
});
