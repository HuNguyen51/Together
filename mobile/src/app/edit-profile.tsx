import { LinearGradient } from 'expo-linear-gradient';
import { router, usePreventRemove } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { PressableScale } from '@/components/PressableScale';
import { SheetHeaderActions } from '@/components/SheetHeaderActions';
import { ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, OnPhoto, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useAvatarPhoto } from '@/hooks/useAvatarPhoto';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import { useMe } from '@/hooks/useMe';
import { useUpdateProfile } from '@/hooks/useUpdateProfile';
import type { UpdateProfileRequest, User } from '@/types/user';
import { getErrorMessage } from '@/utils/errorMessage';

// Giới hạn giống server (backend/internal/usecase/profile.go).
const NAME_MAX = 50;
const BIO_MAX = 300;
const AVATAR_SIZE = 112;

/**
 * M-13 Sửa hồ sơ (F-04): ảnh đại diện, tên hiển thị, giới thiệu. Sheet native mở từ màn Tài khoản.
 * Vẽ trên phông nền người dùng chọn như Hồ sơ và Tài khoản; Huỷ / Lưu ở header như Sửa buổi.
 */
export default function EditProfileScreen() {
  const meQuery = useMe();
  const { theme } = useBackgroundTheme();
  const me = meQuery.data;

  return (
    <View style={styles.root}>
      <LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      {me === undefined ? (
        <View style={styles.center}>
          <SheetHeaderActions cancelLabel={Strings.editProfile.close} onCancel={() => router.back()} />
          {meQuery.isError ? (
            <ErrorView message={getErrorMessage(meQuery.error)} onRetry={() => void meQuery.refetch()} />
          ) : (
            <LoadingView />
          )}
        </View>
      ) : (
        <EditProfileForm me={me} />
      )}
    </View>
  );
}

function EditProfileForm({ me }: { me: User }) {
  const { theme } = useBackgroundTheme();
  const updateMutation = useUpdateProfile();
  // Giá trị lúc mở form: GET /me tải lại ở nền không được làm mất chữ đang gõ.
  const [initial] = useState(me);
  const [name, setName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio ?? '');
  const avatar = useAvatarPhoto(initial.avatarUrl);
  // true khi đã lưu xong: được phép đóng sheet mà không hỏi.
  const [done, setDone] = useState(false);

  const nameChanged = name.trim() !== initial.displayName;
  const bioChanged = bio.trim() !== (initial.bio ?? '');
  const dirty = nameChanged || bioChanged || avatar.changed;
  const nameMissing = name.trim().length === 0;
  const saving = updateMutation.isPending;
  // Ảnh lỗi phải được thử lại hoặc bỏ trước, để không lưu thiếu ảnh mà người dùng không biết.
  const canSave = dirty && !nameMissing && avatar.status !== 'uploading' && avatar.status !== 'failed' && !saving && !done;

  usePreventRemove(dirty && !saving && !done, ({ repeat }) => {
    Alert.alert(Strings.editProfile.discardTitle, Strings.editProfile.discardMessage, [
      { text: Strings.editProfile.discardKeep, style: 'cancel' },
      { text: Strings.editProfile.discardConfirm, style: 'destructive', onPress: repeat },
    ]);
  });

  // Đóng sheet SAU khi việc chặn đóng đã được gỡ hẳn (lý do: xem plans/[id]/edit.tsx).
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => router.back(), 0);
    return () => clearTimeout(timer);
  }, [done]);

  const save = () => {
    const body: UpdateProfileRequest = {};
    if (nameChanged) body.displayName = name.trim();
    if (bioChanged) body.bio = bio.trim(); // chuỗi rỗng = xoá
    if (avatar.key !== undefined) body.avatarKey = avatar.key;
    updateMutation.mutate(body, {
      onSuccess: () => setDone(true),
      onError: (error) => Alert.alert(Strings.editProfile.saveFailed, getErrorMessage(error)),
    });
  };

  const pickPhoto = () => {
    avatar.pick().catch(() => Alert.alert(Strings.editProfile.photoPickFailed));
  };

  const cardStyle = { backgroundColor: theme.surface, borderColor: theme.border };
  const secondary = { color: theme.textSecondary };

  return (
    <>
      <SheetHeaderActions
        cancelLabel={Strings.editProfile.cancel}
        onCancel={() => router.back()}
        confirmLabel={saving ? Strings.editProfile.saving : Strings.editProfile.save}
        confirmDisabled={!canSave}
        onConfirm={save}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.avatarBlock}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={Strings.account.changeAvatar}
            disabled={saving}
            onPress={pickPhoto}
            style={styles.avatarRing}>
            <Avatar name={name.trim() || initial.displayName} url={avatar.url} size={AVATAR_SIZE} />
            {avatar.status === 'uploading' && (
              <View style={styles.avatarBusy}>
                <ActivityIndicator color={Colors.text} />
              </View>
            )}
            <View style={[styles.avatarBadge, { backgroundColor: theme.tint }]}>
              <SymbolView name={{ ios: 'camera.fill', android: 'photo_camera' }} tintColor={Colors.onAccent} size={12} />
            </View>
          </PressableScale>

          {avatar.status === 'uploading' && (
            <Text style={[styles.note, secondary]}>{Strings.editProfile.photoUploading}</Text>
          )}
          {avatar.status === 'failed' && <Text style={styles.error}>{Strings.editProfile.photoFailed}</Text>}

          <View style={styles.avatarActions}>
            {avatar.status === 'failed' && (
              <TextAction label={Strings.editProfile.photoRetry} color={Colors.text} onPress={avatar.retry} />
            )}
            {avatar.url !== null && (
              <TextAction
                label={Strings.editProfile.photoRemove}
                color={StatusColors.danger.color}
                disabled={saving}
                onPress={avatar.remove}
              />
            )}
          </View>
        </View>

        <View style={[styles.card, cardStyle]}>
          <Text style={[styles.label, secondary]}>{Strings.editProfile.nameLabel}</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            editable={!saving}
            placeholder={Strings.editProfile.namePlaceholder}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={Strings.editProfile.nameLabel}
            maxLength={NAME_MAX}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
          {nameMissing && <Text style={styles.fieldError}>{Strings.editProfile.nameMissing}</Text>}
        </View>

        <View style={[styles.card, cardStyle]}>
          <View style={styles.labelRow}>
            <Text style={[styles.label, secondary]}>{Strings.editProfile.bioLabel}</Text>
            <Text style={[styles.counter, secondary]}>{Strings.editProfile.bioCount(bio.length, BIO_MAX)}</Text>
          </View>
          <TextInput
            style={[styles.input, styles.bio]}
            value={bio}
            onChangeText={setBio}
            editable={!saving}
            placeholder={Strings.editProfile.bioPlaceholder}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={Strings.editProfile.bioLabel}
            maxLength={BIO_MAX}
            autoCapitalize="sentences"
            multiline
            scrollEnabled={false}
          />
        </View>

        <Text style={[styles.note, secondary]}>{Strings.editProfile.usernameLocked(initial.username)}</Text>
      </ScrollView>
    </>
  );
}

type TextActionProps = { label: string; color: string; disabled?: boolean; onPress: () => void };

function TextAction({ label, color, disabled = false, onPress }: TextActionProps) {
  return (
    <PressableScale accessibilityRole="button" disabled={disabled} onPress={onPress} style={styles.textAction}>
      <Text style={[styles.textActionLabel, { color }]}>{label}</Text>
    </PressableScale>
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
    paddingTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  avatarBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatarRing: {
    borderRadius: Radius.pill,
    borderWidth: 3,
    borderColor: Colors.text,
  },
  avatarBusy: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OnPhoto.surfaceStrong,
  },
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActions: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  textAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  textActionLabel: {
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  counter: {
    fontSize: FontSize.label,
    fontVariant: ['tabular-nums'],
  },
  input: {
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '500',
    minHeight: 28,
    padding: 0,
  },
  bio: {
    minHeight: 96,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
  note: {
    fontSize: FontSize.label,
    lineHeight: 18,
    textAlign: 'center',
  },
  error: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
    lineHeight: 18,
    textAlign: 'center',
  },
  fieldError: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
  },
});
