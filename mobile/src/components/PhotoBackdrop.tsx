import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Colors, Gradients, planCover } from '@/constants/theme';
import type { PlanCategory } from '@/types/plan';

/** Mờ đủ mạnh để ảnh chỉ còn là các mảng màu, không nhận ra vật thể. */
const BLUR_RADIUS = 110;
/** Chuyển màu chậm hơn ảnh thường (150–300ms) để cả trang đổi tông êm mắt. */
const COLOR_TRANSITION_MS = 500;

type Props = {
  /** Ảnh đang xem. Đổi ảnh thì nền chuyển mờ sang màu của ảnh mới. `null`: dùng màu danh mục. */
  photoUrl: string | null;
  category: PlanCategory;
};

/**
 * Nền trang hoà theo ảnh đang xem: chính ảnh đó phóng to, làm mờ mạnh và phủ tối để chữ trắng luôn đọc được.
 * Không cần tính màu chủ đạo, và chạy giống nhau trên iOS, Android. Buổi không có ảnh dùng màu của danh mục.
 */
export function PhotoBackdrop({ photoUrl, category }: Props) {
  return (
    <View style={styles.root} pointerEvents="none">
      <LinearGradient colors={planCover(category)} style={StyleSheet.absoluteFill} />
      {photoUrl !== null && (
        <>
          <Image
            source={{ uri: photoUrl }}
            style={[StyleSheet.absoluteFill, styles.blurred]}
            contentFit="cover"
            blurRadius={BLUR_RADIUS}
            cachePolicy="memory-disk"
            transition={COLOR_TRANSITION_MS}
            accessible={false}
          />
          <LinearGradient
            colors={Gradients.backdropScrim.colors}
            locations={Gradients.backdropScrim.locations}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: Colors.background,
  },
  // Phóng to để mép ảnh mờ (bị nhạt dần) nằm ngoài màn hình.
  blurred: {
    transform: [{ scale: 1.5 }],
  },
});
