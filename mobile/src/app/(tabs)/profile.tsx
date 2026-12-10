import { SymbolView } from 'expo-symbols';
import { useCallback } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { GlassSurface } from '@/components/GlassSurface';
import { PressableScale } from '@/components/PressableScale';
import { SecondaryButton } from '@/components/SecondaryButton';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Layout, Motion, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { QueryKeys } from '@/hooks/queryKeys';
import { useMe } from '@/hooks/useMe';
import { useMyPlans } from '@/hooks/useMyPlans';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { getErrorMessage } from '@/utils/errorMessage';

const AVATAR_SIZE = 86;

/**
 * M-09 Hồ sơ, bố cục kiểu trang cá nhân:
 * hàng trên (username + nút menu glass), avatar + 3 số liệu, tên, giới thiệu, nút sửa hồ sơ, khu ảnh cá nhân.
 * Dữ liệu: `GET /me` (thông tin) + `GET /me/plans` (đếm 3 nhóm, dùng chung cache với tab Buổi của tôi).
 */
export default function ProfileScreen() {
  const { signOut } = useAuth();
  const meQuery = useMe();
  const myPlansQuery = useMyPlans();
  useRefetchOnFocus(QueryKeys.me);
  useRefetchOnFocus(QueryKeys.myPlans);

  const { refetch: refetchMe } = meQuery;
  const { refetch: refetchPlans } = myPlansQuery;
  const pull = usePullToRefresh(useCallback(() => Promise.all([refetchMe(), refetchPlans()]), [refetchMe, refetchPlans]));

  // Menu native (giống menu ảnh ở form tạo buổi): chứa Đăng xuất, sau này thêm Cài đặt...
  const openMenu = () => {
    Alert.alert(Strings.profile.menu, undefined, [
      { text: Strings.profile.signOut, style: 'destructive', onPress: () => void signOut() },
      { text: Strings.profile.cancel, style: 'cancel' },
    ]);
  };

  // PATCH /me thuộc bước 6: nút chỉ là lối vào, báo "sắp có".
  const openEdit = () => {
    Alert.alert(Strings.profile.editSoonTitle, Strings.profile.editSoonMessage);
  };

  const me = meQuery.data;
  if (me === undefined) {
    return (
      <SafeAreaView style={[styles.root, styles.center]} edges={['top', 'left', 'right']}>
        {meQuery.isError ? (
          <ErrorView message={getErrorMessage(meQuery.error)} onRetry={() => void refetchMe()} />
        ) : (
          <LoadingView />
        )}
      </SafeAreaView>
    );
  }

  const plans = myPlansQuery.data;
  const stats = [
    { label: Strings.profile.statHosted, value: plans?.hosting.length },
    { label: Strings.profile.statJoined, value: plans?.joined.length },
    { label: Strings.profile.statPending, value: plans?.pending.length },
  ];

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <View style={styles.topBar}>
        <Text style={styles.username} numberOfLines={1}>
          @{me.username}
        </Text>
        <PressableScale accessibilityRole="button" accessibilityLabel={Strings.profile.menu} onPress={openMenu}>
          <GlassSurface style={styles.menuButton}>
            <SymbolView name={{ ios: 'line.3.horizontal', android: 'menu' }} tintColor={Colors.text} size={18} />
          </GlassSurface>
        </PressableScale>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} tintColor={Colors.textSecondary} />
        }>
        <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.header}>
          <View style={styles.identityRow}>
            <Avatar name={me.displayName} url={me.avatarUrl} size={AVATAR_SIZE} />
            <View style={styles.stats}>
              {stats.map((stat) => (
                <View key={stat.label} style={styles.stat}>
                  {/* Chưa tải xong số buổi thì hiện gạch ngang thay vì số 0 sai. */}
                  <Text style={styles.statValue}>{stat.value ?? '–'}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.about}>
            <Text style={styles.name}>{me.displayName}</Text>
            <Text style={[styles.bio, me.bio === null && styles.bioEmpty]}>{me.bio ?? Strings.profile.noBio}</Text>
          </View>

          <SecondaryButton label={Strings.profile.edit} size="small" onPress={openEdit} />
        </Animated.View>

        <View style={styles.photosHeader}>
          <SymbolView name={{ ios: 'square.grid.3x3', android: 'grid_on' }} tintColor={Colors.textSecondary} size={16} />
          <Text style={styles.photosTitle}>{Strings.profile.photos}</Text>
        </View>

        {/* Ảnh cá nhân chưa có API trong demo: luôn hiện trạng thái rỗng. */}
        <View style={styles.photosEmpty}>
          <SymbolView
            name={{ ios: 'photo.on.rectangle.angled', android: 'photo_library' }}
            tintColor={Colors.textMuted}
            size={32}
          />
          <Text style={styles.photosEmptyTitle}>{Strings.profile.photosEmptyTitle}</Text>
          <Text style={styles.photosEmptyHint}>{Strings.profile.photosEmptyHint}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  username: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Layout.tabBarClearance,
  },
  header: {
    gap: Spacing.lg,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  stats: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
  },
  about: {
    gap: Spacing.xs,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  bio: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    lineHeight: 20,
  },
  bioEmpty: {
    color: Colors.textMuted,
  },
  photosHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xxl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderStrong,
  },
  photosTitle: {
    ...Typography.eyebrow,
    color: Colors.textSecondary,
  },
  photosEmpty: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxxl,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.border,
  },
  photosEmptyTitle: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  photosEmptyHint: {
    color: Colors.textMuted,
    fontSize: FontSize.label,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
});
