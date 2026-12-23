import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useCallback, useState, type ReactNode } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BackgroundPicker } from '@/components/BackgroundPicker';
import { BackgroundSheet } from '@/components/BackgroundSheet';
import { PressableScale } from '@/components/PressableScale';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { MAX_CUSTOM_BACKGROUNDS, type BackgroundTheme } from '@/constants/backgrounds';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Layout, Motion, Radius, Spacing, Typography } from '@/constants/theme';
import { QueryKeys } from '@/hooks/queryKeys';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import { useMe } from '@/hooks/useMe';
import { useMyPlans } from '@/hooks/useMyPlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { getErrorMessage } from '@/utils/errorMessage';

const AVATAR_SIZE = 112;

/**
 * M-09 Hồ sơ: tên lớn + avatar viền trắng, 3 thẻ số liệu, hàng chọn phông nền, bảng ảnh.
 * Bấm avatar mở màn Tài khoản (`/account`): sửa hồ sơ, cài đặt, đăng xuất nằm ở đó.
 * Cả trang vẽ trên phông nền người dùng chọn (lưu trên máy); card, viền, màu nhấn đổi theo phông.
 * Dữ liệu: `GET /me` (thông tin) + `GET /me/plans` (đếm 3 nhóm, dùng chung cache với tab Buổi của tôi).
 */
export default function ProfileScreen() {
  const meQuery = useMe();
  const myPlansQuery = useMyPlans();
  useRefetchOnFocus(QueryKeys.me);
  useRefetchOnFocus(QueryKeys.myPlans);
  const background = useBackgroundTheme();
  const { theme } = background;
  const [sheetOpen, setSheetOpen] = useState(false);

  const { refetch: refetchMe } = meQuery;
  const { refetch: refetchPlans } = myPlansQuery;
  const pull = usePullToRefresh(useCallback(() => Promise.all([refetchMe(), refetchPlans()]), [refetchMe, refetchPlans]));

  const openAddBackground = () => {
    if (!background.canAddCustom) {
      Alert.alert(Strings.profile.backgroundLimitTitle, Strings.profile.backgroundLimitMessage(MAX_CUSTOM_BACKGROUNDS));
      return;
    }
    setSheetOpen(true);
  };

  const saveBackground = (top: string, bottom: string) => {
    background.addCustom(top, bottom);
    setSheetOpen(false);
  };

  const confirmRemoveBackground = (item: BackgroundTheme) => {
    Alert.alert(Strings.profile.backgroundDeleteTitle, Strings.profile.backgroundDeleteMessage, [
      { text: Strings.profile.cancel, style: 'cancel' },
      { text: Strings.profile.backgroundDelete, style: 'destructive', onPress: () => background.removeCustom(item.id) },
    ]);
  };

  const me = meQuery.data;
  const plans = myPlansQuery.data;
  const stats: { label: string; value: number | undefined; icon: SymbolViewProps['name'] }[] = [
    { label: Strings.profile.statHosted, value: plans?.hosting.length, icon: { ios: 'sparkles', android: 'auto_awesome' } },
    { label: Strings.profile.statJoined, value: plans?.joined.length, icon: { ios: 'person.2', android: 'group' } },
    { label: Strings.profile.statPending, value: plans?.pending.length, icon: { ios: 'hourglass', android: 'hourglass_empty' } },
  ];
  const cardStyle = { backgroundColor: theme.surface, borderColor: theme.border };

  return (
    <View style={styles.root}>
      <LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {me === undefined ? (
          <View style={styles.center}>
            {meQuery.isError ? (
              <ErrorView message={getErrorMessage(meQuery.error)} onRetry={() => void refetchMe()} />
            ) : (
              <LoadingView />
            )}
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={theme.textSecondary} />
            }>
            <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.section}>
              <View style={styles.hero}>
                <View style={styles.heroText}>
                  <Text style={styles.name} numberOfLines={2}>
                    {me.displayName}
                  </Text>
                  <Text style={[styles.username, { color: theme.textSecondary }]} numberOfLines={1}>
                    @{me.username}
                  </Text>
                </View>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={Strings.profile.openAccount}
                  onPress={() => router.push('/account')}
                  style={styles.avatarRing}>
                  <Avatar name={me.displayName} url={me.avatarUrl} size={AVATAR_SIZE} />
                </PressableScale>
              </View>

              <Text style={[styles.bio, me.bio === null && { color: theme.textSecondary }]}>
                {me.bio ?? Strings.profile.noBio}
              </Text>
            </Animated.View>

            <View style={styles.stats}>
              {stats.map((stat) => (
                <Card key={stat.label} style={[styles.statCard, cardStyle]}>
                  <View style={styles.statHead}>
                    <SymbolView name={stat.icon} tintColor={theme.tint} size={14} />
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]} numberOfLines={1}>
                      {stat.label}
                    </Text>
                  </View>
                  {/* Chưa tải xong số buổi thì hiện gạch ngang thay vì số 0 sai. */}
                  <Text style={styles.statValue}>{stat.value ?? '–'}</Text>
                </Card>
              ))}
            </View>

            <BackgroundPicker
              theme={theme}
              themes={background.themes}
              onSelect={background.select}
              onAdd={openAddBackground}
              onLongPressCustom={confirmRemoveBackground}
            />

            {/* Ảnh cá nhân chưa có API trong demo: luôn hiện trạng thái rỗng. */}
            <Card style={[styles.board, cardStyle]}>
              <View style={styles.boardHead}>
                <Text style={styles.boardTitle}>{Strings.profile.photos}</Text>
                <Text style={[styles.boardCount, { color: theme.textSecondary }]}>{Strings.profile.photosCount(0)}</Text>
              </View>
              <View style={styles.boardEmpty}>
                <SymbolView
                  name={{ ios: 'photo.on.rectangle.angled', android: 'photo_library' }}
                  tintColor={theme.tint}
                  size={34}
                />
                <Text style={styles.boardEmptyTitle}>{Strings.profile.photosEmptyTitle}</Text>
                <Text style={[styles.boardEmptyHint, { color: theme.textSecondary }]}>
                  {Strings.profile.photosEmptyHint}
                </Text>
              </View>
            </Card>
          </ScrollView>
        )}
      </SafeAreaView>

      <BackgroundSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} onSave={saveBackground} />
    </View>
  );
}

function Card({ style, children }: { style: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safe: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Layout.tabBarClearance,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.lg,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  heroText: {
    flex: 1,
    gap: Spacing.xs,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.displayMd,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  username: {
    fontSize: FontSize.body,
    fontWeight: '600',
  },
  avatarRing: {
    borderRadius: Radius.pill,
    borderWidth: 3,
    borderColor: Colors.text,
  },
  bio: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    lineHeight: 20,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  stats: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  statHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statLabel: {
    ...Typography.eyebrow,
    // Ba thẻ chia nhau một hàng nên giãn chữ hẹp hơn, để "ĐANG CHỜ" không bị cắt.
    letterSpacing: 0.4,
    flexShrink: 1,
  },
  statValue: {
    color: Colors.text,
    fontSize: FontSize.displayXs,
    fontWeight: '800',
  },
  board: {
    padding: Spacing.xl,
    minHeight: 280,
  },
  boardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  boardTitle: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  boardCount: {
    fontSize: FontSize.bodyStrong,
  },
  boardEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxl,
  },
  boardEmptyTitle: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  boardEmptyHint: {
    fontSize: FontSize.label,
    textAlign: 'center',
  },
});
