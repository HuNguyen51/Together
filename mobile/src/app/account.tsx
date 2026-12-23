import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { PressableScale } from '@/components/PressableScale';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Motion, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import { useMe } from '@/hooks/useMe';
import { getErrorMessage } from '@/utils/errorMessage';

const AVATAR_SIZE = 72;

type Row = {
  key: string;
  label: string;
  icon: SymbolViewProps['name'];
  hint?: string;
  onPress: () => void;
};

/**
 * Tài khoản & cài đặt: mở khi bấm avatar ở tab Hồ sơ.
 * Gồm đầu trang (avatar, tên, nút sửa), khối Cài đặt thu gọn được, và Đăng xuất.
 * Vẽ trên cùng phông nền người dùng đã chọn để hai màn liền mạch.
 * Bấm avatar hoặc nút bút chì mở sheet Sửa hồ sơ (`/edit-profile`). Các mục cài đặt chưa có API: báo "sắp có".
 */
export default function AccountScreen() {
  const { signOut } = useAuth();
  const meQuery = useMe();
  const { theme } = useBackgroundTheme();
  const [settingsOpen, setSettingsOpen] = useState(true);

  const showSoon = () => Alert.alert(Strings.account.soonTitle, Strings.account.soonMessage);

  const openEditProfile = () => router.push('/edit-profile');

  const confirmSignOut = () => {
    Alert.alert(Strings.account.signOutTitle, Strings.account.signOutMessage, [
      { text: Strings.account.cancel, style: 'cancel' },
      { text: Strings.account.signOut, style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  const rows: Row[] = [
    { key: 'account', label: Strings.account.rowAccount, icon: { ios: 'person', android: 'person' }, onPress: showSoon },
    {
      key: 'theme',
      label: Strings.account.rowTheme,
      icon: { ios: 'paintpalette', android: 'palette' },
      hint: Strings.account.rowThemeHint,
      // Phông nền đang chọn ngay trên trang Hồ sơ: quay lại đó.
      onPress: () => router.back(),
    },
    { key: 'display', label: Strings.account.rowDisplay, icon: { ios: 'textformat.size', android: 'text_fields' }, onPress: showSoon },
    { key: 'notifications', label: Strings.account.rowNotifications, icon: { ios: 'bell', android: 'notifications' }, onPress: showSoon },
    { key: 'privacy', label: Strings.account.rowPrivacy, icon: { ios: 'lock', android: 'lock' }, onPress: showSoon },
  ];
  const cardStyle = { backgroundColor: theme.surface, borderColor: theme.border };
  const me = meQuery.data;

  return (
    <View style={styles.root}>
      <LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />

      {me === undefined ? (
        <SafeAreaView style={styles.center}>
          {meQuery.isError ? (
            <ErrorView message={getErrorMessage(meQuery.error)} onRetry={() => void meQuery.refetch()} />
          ) : (
            <LoadingView />
          )}
        </SafeAreaView>
      ) : (
        // iOS: header trong suốt, `automatic` tự chừa chỗ cho header và vùng an toàn.
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.identity}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={Strings.account.changeAvatar}
              onPress={openEditProfile}
              style={styles.avatarWrap}>
              <Avatar name={me.displayName} url={me.avatarUrl} size={AVATAR_SIZE} />
              <View style={[styles.avatarBadge, { backgroundColor: theme.tint }]}>
                <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={Colors.onAccent} size={12} />
              </View>
            </PressableScale>

            <View style={styles.identityText}>
              <Text style={styles.name} numberOfLines={2}>
                {me.displayName}
              </Text>
              <Text style={[styles.username, { color: theme.textSecondary }]} numberOfLines={1}>
                @{me.username}
              </Text>
            </View>

            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={Strings.account.edit}
              onPress={openEditProfile}
              style={[styles.editButton, { borderColor: theme.textSecondary }]}>
              <SymbolView name={{ ios: 'pencil', android: 'edit' }} tintColor={Colors.text} size={16} />
            </PressableScale>
          </Animated.View>

          <View style={[styles.card, cardStyle]}>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={Strings.account.settingsToggle}
              accessibilityState={{ expanded: settingsOpen }}
              onPress={() => setSettingsOpen((open) => !open)}
              style={styles.cardHead}>
              <SymbolView name={{ ios: 'gearshape', android: 'settings' }} tintColor={Colors.text} size={20} />
              <Text style={styles.cardTitle}>{Strings.account.settings}</Text>
              <SymbolView
                name={settingsOpen ? { ios: 'chevron.up', android: 'expand_less' } : { ios: 'chevron.down', android: 'expand_more' }}
                tintColor={theme.textSecondary}
                size={14}
              />
            </PressableScale>

            {settingsOpen ? (
              <Animated.View entering={FadeIn.duration(200)} style={styles.rows}>
                {rows.map((row) => (
                  <PressableScale key={row.key} accessibilityRole="button" onPress={row.onPress} style={styles.row}>
                    <View style={styles.rowIcon}>
                      <SymbolView name={row.icon} tintColor={theme.tint} size={18} />
                    </View>
                    <View style={styles.rowText}>
                      <Text style={styles.rowLabel}>{row.label}</Text>
                      {row.hint !== undefined ? (
                        <Text style={[styles.rowHint, { color: theme.textSecondary }]}>{row.hint}</Text>
                      ) : null}
                    </View>
                    <SymbolView
                      name={{ ios: 'chevron.right', android: 'chevron_right' }}
                      tintColor={theme.textSecondary}
                      size={12}
                    />
                  </PressableScale>
                ))}
              </Animated.View>
            ) : null}
          </View>

          <PressableScale accessibilityRole="button" onPress={confirmSignOut} style={[styles.card, styles.signOut, cardStyle]}>
            <SymbolView
              name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout' }}
              tintColor={StatusColors.danger.color}
              size={18}
            />
            <Text style={styles.signOutLabel}>{Strings.account.signOut}</Text>
          </PressableScale>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatarWrap: {
    borderRadius: Radius.pill,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.displayXs,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  username: {
    fontSize: FontSize.bodyStrong,
    fontWeight: '600',
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  cardTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '700',
  },
  rows: {
    paddingBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingLeft: Spacing.sm,
  },
  rowIcon: {
    width: 28,
    alignItems: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    color: Colors.text,
    fontSize: FontSize.input,
  },
  rowHint: {
    fontSize: FontSize.meta,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  signOutLabel: {
    color: StatusColors.danger.color,
    fontSize: FontSize.input,
    fontWeight: '600',
  },
});
