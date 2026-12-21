import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import type { PlanImage } from '@/types/plan';

type Props = {
  images: PlanImage[];
  height: number;
  /** Báo vị trí ảnh đang xem (bắt đầu từ 0), để màn hình hiện "2/5". */
  onIndexChange?: (index: number) => void;
  /** Chạm vào một ảnh (vd. mở trình xem toàn màn). */
  onPressImage?: (index: number) => void;
  /** Nhãn đọc màn hình cho thao tác chạm ảnh. */
  pressLabel?: string;
};

/**
 * Băng ảnh vuốt trái/phải, mỗi trang rộng đúng màn hình (M-04, F-16).
 * Ảnh load thẳng từ URL mà API trả; expo-image tự cache trên máy.
 */
export function PhotoCarousel({ images, height, onIndexChange, onPressImage, pressLabel }: Props) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== index) {
      setIndex(next);
      onIndexChange?.(next);
    }
  };

  return (
    <View style={{ height }}>
      <FlatList
        data={images}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={images.length > 1}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: itemIndex }) => (
          <Pressable
            disabled={onPressImage === undefined}
            onPress={() => onPressImage?.(itemIndex)}
            accessibilityRole={onPressImage ? 'imagebutton' : undefined}
            accessibilityLabel={pressLabel}>
            <Image
              source={{ uri: item.url }}
              style={{ width, height }}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
              accessibilityIgnoresInvertColors
            />
          </Pressable>
        )}
      />
    </View>
  );
}

/** Chấm chỉ trang dưới băng ảnh. Ẩn khi chỉ có một ảnh. */
export function PageDots({ count, index }: { count: number; index: number }) {
  if (count < 2) return null;
  return (
    <View style={styles.dots} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
});
