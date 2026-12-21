import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import type { PlanImage } from '@/types/plan';

import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

type Props = {
  images: PlanImage[];
  /** Ảnh mở đầu tiên; `null` = đang đóng. */
  startIndex: number | null;
  onClose: () => void;
};

/**
 * Trình xem ảnh toàn màn hình (M-04): hiện trọn ảnh theo tỉ lệ gốc trên nền đen, vuốt trái/phải giữa các ảnh.
 * Bìa ở trang chi tiết là ảnh tràn viền (bị cắt cho đẹp), nên đây là nơi xem đủ thông tin của ảnh.
 * Dùng `Modal` native (fade) thay vì thêm route vào `_layout.tsx`.
 */
export function PhotoViewer({ images, startIndex, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const visible = startIndex !== null;

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="overFullScreen"
      transparent={false}
      statusBarTranslucent
      onShow={() => setIndex(startIndex ?? 0)}
      onRequestClose={onClose}>
      <View style={styles.root}>
        {visible && (
          <FlatList
            data={images}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            initialScrollIndex={startIndex}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            renderItem={({ item }) => (
              <Image
                source={{ uri: item.url }}
                style={{ width, height }}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={150}
                accessibilityIgnoresInvertColors
              />
            )}
          />
        )}

        {/* Nút đóng và bộ đếm nổi trên ảnh: kính (liquid-glass-rule §2). */}
        <View style={[styles.topBar, { top: insets.top + Spacing.sm }]} pointerEvents="box-none">
          <PressableScale accessibilityRole="button" accessibilityLabel={Strings.planDetail.photoViewerClose} onPress={onClose}>
            <GlassSurface style={styles.closeButton} interactive>
              <SymbolView name={{ ios: 'xmark', android: 'close' }} tintColor={Colors.text} size={16} weight="semibold" />
            </GlassSurface>
          </PressableScale>
          {images.length > 1 && (
            <GlassSurface style={styles.counter}>
              <Text style={styles.counterText}>{Strings.planDetail.photoCounter(index + 1, images.length)}</Text>
            </GlassSurface>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
  },
  counterText: {
    color: Colors.text,
    fontSize: FontSize.label,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
