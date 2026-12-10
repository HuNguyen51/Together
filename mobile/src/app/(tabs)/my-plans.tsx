import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PlanRow } from '@/components/PlanRow';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Layout, Spacing, Typography } from '@/constants/theme';
import { useMyPlans } from '@/hooks/useMyPlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { QueryKeys } from '@/hooks/queryKeys';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import type { Plan } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';

type Section = { key: string; title: string; data: Plan[]; chat: boolean };

/**
 * M-06 Buổi của tôi: 3 nhóm Tôi tạo · Tôi tham gia · Đang chờ duyệt (`GET /me/plans`).
 * Nhóm rỗng thì ẩn; cả ba rỗng thì hiện trạng thái rỗng. Bấm một dòng mở M-04;
 * nút chat tròn ở cuối dòng (Tôi tạo, Tôi tham gia) mở thẳng M-08.
 */
export default function MyPlansScreen() {
  const myPlansQuery = useMyPlans();
  // Mở lại tab thì tải lại: host có thể vừa duyệt mình ở máy khác.
  useRefetchOnFocus(QueryKeys.myPlans);
  const pull = usePullToRefresh(myPlansQuery.refetch);

  const sections = useMemo<Section[]>(() => {
    const data = myPlansQuery.data;
    if (!data) return [];
    return [
      // Chỉ buổi mình tạo / đã được duyệt mới có chat (R-05).
      { key: 'hosting', title: Strings.myPlans.hosting, data: data.hosting, chat: true },
      { key: 'joined', title: Strings.myPlans.joined, data: data.joined, chat: true },
      { key: 'pending', title: Strings.myPlans.pending, data: data.pending, chat: false },
    ].filter((section) => section.data.length > 0);
  }, [myPlansQuery.data]);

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
    return <EmptyView title={Strings.myPlans.emptyTitle} hint={Strings.myPlans.emptyHint} />;
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <SectionList
        sections={sections}
        keyExtractor={(plan, index) => `${plan.id}-${index}`}
        renderItem={({ item, section }) => (
          <PlanRow plan={item} onPress={openPlan} onChatPress={section.chat ? openChat : undefined} />
        )}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>
            {section.title} · {section.data.length}
          </Text>
        )}
        ListHeaderComponent={
          <View style={styles.titleBlock}>
            <Text style={styles.eyebrow}>{Strings.myPlans.eyebrow}</Text>
            <Text style={styles.title}>{Strings.myPlans.title}</Text>
          </View>
        }
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={pull.onRefresh}
            tintColor={Colors.textSecondary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Layout.tabBarClearance,
  },
  titleBlock: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayLg,
    lineHeight: FontSize.displayLg + 2,
    fontWeight: '800',
    letterSpacing: -1.4,
  },
  sectionTitle: {
    ...Typography.eyebrow,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  separator: {
    height: Spacing.sm,
  },
});
