import { GlassContainer } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ListRenderItem,
  type ListViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/GlassSurface';
import { PlanFeedItem } from '@/components/PlanFeedItem';
import { PressableScale } from '@/components/PressableScale';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Layout, Radius, Spacing } from '@/constants/theme';
import { usePlans } from '@/hooks/usePlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import type { Plan, PlanCategory } from '@/types/plan';
import { createButtonPlacement } from '@/utils/createButtonPlacement';
import { getErrorMessage } from '@/utils/errorMessage';
import { formatPlanTime } from '@/utils/formatPlan';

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

const EMPTY: Plan[] = [];

/** Tải trước ảnh của bao nhiêu trang kế tiếp, để vuốt tới là ảnh hiện ngay. */
const PREFETCH_AHEAD = 2;

/** Một trang được tính là "đang xem" khi hiện quá nửa màn hình. */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 50 };

/**
 * M-03 Khám phá: feed dọc toàn màn hình, mỗi trang một buổi đi chơi, vuốt từng trang như lướt video TikTok.
 * Thanh trên (tiêu đề, chip lọc) và thanh tab native nổi trên feed; nút trên ảnh là Liquid Glass.
 */
export default function PlansScreen() {
  const insets = useSafeAreaInsets();
  const [category, setCategory] = useState<PlanCategory | undefined>(undefined);
  const plansQuery = usePlans(category);
  const plans = plansQuery.data?.items ?? EMPTY;
  const pull = usePullToRefresh(plansQuery.refetch);
  const listRef = useRef<FlatList<Plan>>(null);

  // Chiều cao một trang = chiều cao thật của vùng màn hình (đo bằng onLayout), không dùng Dimensions:
  // đúng cả khi có thanh tab, đảo màn hay đổi cỡ cửa sổ.
  const [pageHeight, setPageHeight] = useState(0);
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    setPageHeight((prev) => (prev === next ? prev : next));
  }, []);

  // Tải trước ảnh các trang sắp tới. Đọc danh sách qua ref để callback giữ nguyên (FlatList không cho đổi).
  const plansRef = useRef(plans);
  useEffect(() => {
    plansRef.current = plans;
  }, [plans]);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const current = viewableItems[0]?.index;
    if (current == null) return;
    const urls = plansRef.current
      .slice(current + 1, current + 1 + PREFETCH_AHEAD)
      .map((plan) => plan.thumbnailUrl)
      .filter((url): url is string => url !== null);
    if (urls.length > 0) void Image.prefetch(urls, 'memory-disk');
  }, []);

  const changeCategory = (next: PlanCategory | undefined) => {
    if (next === category) return;
    setCategory(next);
    // Đổi danh mục thì quay về trang đầu, không giữ vị trí của danh sách cũ.
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const openPlan = useCallback((plan: Plan) => {
    router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
  }, []);

  const sharePlan = useCallback((plan: Plan) => {
    const link = Linking.createURL(`plans/${plan.id}`);
    void Share.share({
      message: Strings.plans.shareMessage(plan.title, formatPlanTime(plan.startAt), plan.area, link),
    });
  }, []);

  const bottomInset = Layout.tabBarClearance;

  const renderPlan: ListRenderItem<Plan> = useCallback(
    ({ item }) => (
      <PlanFeedItem plan={item} height={pageHeight} bottomInset={bottomInset} onOpen={openPlan} onShare={sharePlan} />
    ),
    [pageHeight, bottomInset, openPlan, sharePlan],
  );

  // Mọi trang cao bằng nhau nên tính sẵn vị trí: list không phải đo từng trang, nhảy trang không giật.
  const getItemLayout = useCallback(
    (_: ArrayLike<Plan> | null | undefined, index: number) => ({
      length: pageHeight,
      offset: pageHeight * index,
      index,
    }),
    [pageHeight],
  );

  // Phần hiện ra khi chưa có buổi nào: đang tải, lỗi, hoặc thật sự rỗng. Cao đúng một trang để vẫn kéo tải lại được.
  const renderEmpty = () => {
    let body;
    if (plansQuery.isPending) body = <LoadingView />;
    else if (plansQuery.isError) {
      body = (
        <ErrorView
          message={getErrorMessage(plansQuery.error)}
          onRetry={() => {
            void plansQuery.refetch();
          }}
        />
      );
    } else body = <EmptyView title={Strings.plans.emptyTitle} hint={Strings.plans.emptyHint} />;
    return <View style={[styles.emptyPage, { height: pageHeight }]}>{body}</View>;
  };

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {pageHeight > 0 && (
        <FlatList
          ref={listRef}
          style={styles.list}
          data={plans}
          renderItem={renderPlan}
          keyExtractor={(plan) => plan.id}
          getItemLayout={getItemLayout}
          ListEmptyComponent={renderEmpty}
          // Vuốt kiểu TikTok: dừng đúng từng trang, mỗi lần vuốt chỉ qua một buổi dù vuốt mạnh.
          pagingEnabled
          disableIntervalMomentum
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          // Trang phải phủ cả dưới thanh trạng thái và thanh tab: không để iOS tự thêm khoảng đệm làm lệch trang.
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          // Chỉ giữ trang đang xem cùng một trang trên, một trang dưới: nhẹ bộ nhớ, vuốt không khựng.
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          // Gỡ view ngoài màn khỏi cây hiển thị giúp Android mượt hơn; trên iOS dễ gây nháy trống nên tắt.
          removeClippedSubviews={Platform.OS === 'android'}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={VIEWABILITY_CONFIG}
          refreshControl={
            <RefreshControl
              // Chỉ hiện vòng xoay khi người dùng kéo, không hiện khi app tự tải nền.
              refreshing={pull.refreshing}
              onRefresh={pull.onRefresh}
              tintColor={Colors.text}
              progressViewOffset={insets.top + Spacing.xxxl}
            />
          }
        />
      )}

      {/* Scrim trên để tiêu đề và chip đọc được trên ảnh sáng. Một lớp chung cho cả màn, không vẽ lại theo từng trang. */}
      <LinearGradient
        colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']}
        style={[styles.topScrim, { height: insets.top + 140 }]}
        pointerEvents="none"
      />

      <View style={[styles.topBar, { paddingTop: insets.top + Spacing.sm }]} pointerEvents="box-none">
        <View style={styles.titleRow} pointerEvents="box-none">
          <Text style={styles.title}>{Strings.tabs.plans}</Text>
          {/* iOS 26.1+ đã có nút "+" tách riêng cạnh thanh tab (xem _layout.tsx).
              iOS cũ / Android: tự vẽ nút kính ở góc trên phải, để không đè lên cụm nút bên phải của feed. */}
          {createButtonPlacement === 'floating' && (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={Strings.plans.create}
              onPress={() => router.push('/plans/new')}>
              <GlassSurface interactive style={styles.createButton}>
                <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={Colors.text} size={20} weight="semibold" />
              </GlassSurface>
            </PressableScale>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}>
          <GlassContainer spacing={Spacing.sm} style={styles.filters}>
            {CATEGORY_FILTERS.map((filter) => {
              const active = filter === category;
              const label = filter === undefined ? Strings.categories.all : Strings.categories[filter];
              return (
                <PressableScale
                  key={filter ?? 'all'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => changeCategory(filter)}>
                  {/* Chip đang chọn là kem đặc để nổi bật; chip còn lại là kính. */}
                  {active ? (
                    <View style={[styles.chip, styles.chipActive]}>
                      <Text style={[styles.chipText, styles.chipTextActive]}>{label}</Text>
                    </View>
                  ) : (
                    <GlassSurface interactive style={styles.chip}>
                      <Text style={styles.chipText}>{label}</Text>
                    </GlassSurface>
                  )}
                </PressableScale>
              );
            })}
          </GlassContainer>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    flex: 1,
  },
  emptyPage: {
    justifyContent: 'center',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    minHeight: 44,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displaySm - 4,
    fontWeight: '800',
    letterSpacing: -0.8,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  createButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterContent: {
    paddingHorizontal: Spacing.lg,
  },
  filters: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  chipActive: {
    backgroundColor: Colors.cream,
  },
  chipText: {
    color: Colors.text,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.onCream,
  },
});
