import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/GlassSurface';
import { PlanCard } from '@/components/PlanCard';
import { PressableScale } from '@/components/PressableScale';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Layout, Motion, Radius, Spacing, Typography } from '@/constants/theme';
import { usePlans } from '@/hooks/usePlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import type { Plan, PlanCategory } from '@/types/plan';
import { createButtonPlacement } from '@/utils/createButtonPlacement';
import { getErrorMessage } from '@/utils/errorMessage';

/** Thứ tự chip lọc. `undefined` = "Tất cả". */
const CATEGORY_FILTERS: (PlanCategory | undefined)[] = [
  undefined,
  'coffee',
  'food',
  'drink',
  'movie',
  'walk',
  'sport',
  'music',
  'game',
  'travel',
  'study',
  'other',
];

/** M-03 Danh sách buổi đi chơi đang mở. */
export default function PlansScreen() {
  const [category, setCategory] = useState<PlanCategory | undefined>(undefined);
  // Hiệu ứng xuất hiện chỉ chạy ở lần tải đầu. Sau khi đổi danh mục thì tắt,
  // để list mới hiện ngay thay vì chạy lại hiệu ứng lần lượt từng card.
  const [animateItems, setAnimateItems] = useState(true);
  const plansQuery = usePlans(category);
  const plans = plansQuery.data?.items ?? [];
  const pull = usePullToRefresh(plansQuery.refetch);

  const openPlan = useCallback((plan: Plan) => {
    router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
  }, []);

  const renderPlan: ListRenderItem<Plan> = useCallback(
    ({ item, index }) => (
      // Hiệu ứng xuất hiện lần lượt, chỉ trễ dần cho 6 card đầu.
      <Animated.View
        entering={
          animateItems
            ? FadeInDown.delay(Math.min(index, Motion.maxStaggerItems) * Motion.enterStagger).duration(Motion.enterItem)
            : undefined
        }>
        <PlanCard plan={item} onPress={openPlan} />
      </Animated.View>
    ),
    [openPlan, animateItems],
  );

  // Phần hiện ra khi list chưa có card nào: đang tải, lỗi, hoặc thật sự rỗng.
  const renderEmpty = () => {
    if (plansQuery.isPending) return <LoadingView />;
    if (plansQuery.isError) {
      return <ErrorView message={getErrorMessage(plansQuery.error)} onRetry={() => {
            void plansQuery.refetch();
          }} />;
    }
    return <EmptyView title={Strings.plans.emptyTitle} hint={Strings.plans.emptyHint} />;
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <Text style={styles.eyebrow}>{Strings.plans.eyebrow}</Text>
        <Text style={styles.title}>{Strings.plans.title}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filters}>
        {CATEGORY_FILTERS.map((filter) => {
          const active = filter === category;
          return (
            <PressableScale
              key={filter ?? 'all'}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => {
                setAnimateItems(false);
                setCategory(filter);
              }}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {filter === undefined ? Strings.categories.all : Strings.categories[filter]}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <FlatList
        data={plans}
        renderItem={renderPlan}
        keyExtractor={(plan) => plan.id}
        ListHeaderComponent={header}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={plans.length > 0 ? <Text style={styles.hint}>{Strings.plans.hint}</Text> : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            // Chỉ hiện vòng xoay khi người dùng kéo, không hiện khi app tự tải nền.
            refreshing={pull.refreshing}
            onRefresh={pull.onRefresh}
            tintColor={Colors.textSecondary}
          />
        }
      />

      {/* iOS 26.1+ đã có nút "+" tách riêng cạnh thanh tab (xem _layout.tsx). Chỉ tự vẽ khi native không làm được. */}
      {createButtonPlacement === 'floating' && (
        <PressableScale
          style={styles.fab}
          accessibilityRole="button"
          accessibilityLabel={Strings.plans.create}
          onPress={() => router.push('/plans/new')}>
          <GlassSurface style={styles.fabSurface}>
            <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={Colors.text} size={24} weight="semibold" />
          </GlassSurface>
        </PressableScale>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Layout.tabBarClearance,
    gap: Spacing.xl,
  },
  header: {
    paddingTop: Spacing.lg,
    gap: Spacing.xl,
  },
  titleBlock: {
    gap: Spacing.sm,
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
  // Chip kéo tràn ra hai lề để cuộn ngang sát mép màn hình.
  filterScroll: {
    marginHorizontal: -Spacing.xl,
  },
  filters: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
  },
  chipActive: {
    backgroundColor: Colors.cream,
    borderColor: Colors.cream,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.onCream,
  },
  // Nút "+" dự phòng (iOS cũ, Android): tròn glass, sát lề phải, ngay trên thanh tab.
  fab: {
    position: 'absolute',
    right: Spacing.xl,
    bottom: Layout.tabBarClearance - Spacing.xl,
  },
  fabSurface: {
    width: 58,
    height: 58,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
});
