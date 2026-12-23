import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, OnPhoto, Radius, Spacing, StatusColors } from '@/constants/theme';
import { MAX_PLAN_PHOTOS, type PlanPhoto } from '@/hooks/usePlanPhotos';

import { PressableScale } from './PressableScale';

const TILE_SIZE = 56;

type Props = {
  photos: PlanPhoto[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onMakeCover: (id: string) => void;
  onRetry: (id: string) => void;
};

/**
 * Hàng ảnh nhỏ dưới ảnh bìa của form tạo / sửa buổi (F-16): ảnh đã chọn + ô thêm ảnh. Chỉ hiện khi đã có ảnh.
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.row}>
      {photos.map((photo, index) => (
        <PressableScale
          key={photo.id}
          // Ảnh bìa nhận ra bằng viền trắng, vì nó cũng đang hiện lớn ở đầu trang.
          style={[styles.tile, index === 0 && styles.coverTile]}
          accessibilityRole="button"
          accessibilityLabel={Strings.createPlan.photoA11y(index + 1, index === 0)}
          onPress={() => openMenu(photo, index)}>
          <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          {photo.status === 'uploading' && (
            <View style={[StyleSheet.absoluteFill, styles.overlay]}>
              <ActivityIndicator color={Colors.text} />
            </View>
          )}
          {photo.status === 'failed' && (
            <View style={[StyleSheet.absoluteFill, styles.overlay, styles.overlayFailed]}>
              <SymbolView name={{ ios: 'arrow.clockwise', android: 'refresh' }} tintColor={Colors.text} size={20} />
            </View>
          )}
        </PressableScale>
      ))}
      {photos.length < MAX_PLAN_PHOTOS && (
        <PressableScale
          style={[styles.tile, styles.addTile]}
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={Strings.createPlan.photosAdd}>
          <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={Colors.text} size={20} />
        </PressableScale>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexGrow: 0,
  },
  // flexGrow + căn giữa: ít ảnh thì nằm giữa như thiệp, nhiều ảnh thì cuộn ngang.
  row: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    backgroundColor: OnPhoto.surface,
  },
  coverTile: {
    borderWidth: 2,
    borderColor: Colors.text,
  },
  overlay: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: OnPhoto.surfaceStrong,
  },
  overlayFailed: {
    backgroundColor: StatusColors.danger.overlay,
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: OnPhoto.border,
  },
});
