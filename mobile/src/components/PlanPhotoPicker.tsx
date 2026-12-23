import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors, Typography } from '@/constants/theme';
import { MAX_PLAN_PHOTOS, type PlanPhoto } from '@/hooks/usePlanPhotos';

import { PressableScale } from './PressableScale';

const TILE_SIZE = 96;

type Props = {
  photos: PlanPhoto[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMakeCover: (id: string) => void;
  onRetry: (id: string) => void;
};

/**
 * Hàng ảnh cuộn ngang của form tạo plan (F-16): ảnh đã chọn + ô "Thêm ảnh".
 * Chạm vào ảnh mở menu native (Alert) để đổi ảnh bìa, thử tải lại hoặc xoá.
 * Đây là nội dung form nên không dùng glass (liquid-glass-rule §1.2).
 */
export function PlanPhotoPicker({ photos, onAdd, onRemove, onMakeCover, onRetry }: Props) {
  const openMenu = (photo: PlanPhoto, index: number) => {
    const buttons: Parameters<typeof Alert.alert>[2] = [];
    if (photo.status === 'failed') {
      buttons.push({ text: Strings.createPlan.photoRetry, onPress: () => onRetry(photo.id) });
    }
    if (index > 0) {
      buttons.push({ text: Strings.createPlan.photoMakeCover, onPress: () => onMakeCover(photo.id) });
    }
    buttons.push({ text: Strings.createPlan.photoRemove, style: 'destructive', onPress: () => onRemove(photo.id) });
    buttons.push({ text: Strings.createPlan.photoCancel, style: 'cancel' });
    Alert.alert(Strings.createPlan.photoMenuTitle, undefined, buttons);
  };

  return (
    <View style={styles.section}>
      <Text style={styles.label}>{Strings.createPlan.photosLabel(photos.length, MAX_PLAN_PHOTOS)}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        // Kéo ra hai lề màn hình cho hàng ảnh trông liền mạch.
        style={styles.scroller}>
        {photos.map((photo, index) => (
          <PressableScale key={photo.id} style={styles.tile} onPress={() => openMenu(photo, index)}>
            <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            {photo.status === 'uploading' && (
              <View style={[StyleSheet.absoluteFill, styles.overlay]}>
                <ActivityIndicator color={Colors.text} />
              </View>
            )}
            {photo.status === 'failed' && (
              <View style={[StyleSheet.absoluteFill, styles.overlay, styles.overlayFailed]}>
                <SymbolView
                  name={{ ios: 'arrow.clockwise', android: 'refresh' }}
                  tintColor={Colors.text}
                  size={22}
                />
              </View>
            )}
            {index === 0 && (
              <View style={styles.coverBadge}>
                <Text style={styles.coverBadgeText}>{Strings.createPlan.photoCover}</Text>
              </View>
            )}
          </PressableScale>
        ))}

        {photos.length < MAX_PLAN_PHOTOS && (
          <PressableScale style={[styles.tile, styles.addTile]} onPress={onAdd} accessibilityRole="button">
            <SymbolView name={{ ios: 'photo.badge.plus', android: 'add_photo_alternate' }} tintColor={Colors.textSecondary} size={26} />
            <Text style={styles.addText}>{Strings.createPlan.photosAdd}</Text>
          </PressableScale>
        )}
      </ScrollView>
      <Text style={styles.hint}>{Strings.createPlan.photosHint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.eyebrow,
  },
  scroller: {
    marginHorizontal: -Spacing.xl,
  },
  row: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8,9,11,0.55)',
  },
  overlayFailed: {
    backgroundColor: StatusColors.danger.overlay,
  },
  coverBadge: {
    position: 'absolute',
    left: Spacing.xs + 2,
    bottom: Spacing.xs + 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.cream,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  coverBadgeText: {
    ...Typography.eyebrow,
    color: Colors.onCream,
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderStrong,
  },
  addText: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
    fontWeight: '600',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.meta,
    lineHeight: 16,
  },
});
