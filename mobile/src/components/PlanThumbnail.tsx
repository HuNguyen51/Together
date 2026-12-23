import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, planCover, Radius } from '@/constants/theme';
import type { Plan } from '@/types/plan';

type Props = {
  plan: Pick<Plan, 'id' | 'category' | 'thumbnailUrl'>;
  /** Kích thước ô ảnh (bo góc mặc định `sm`). */
  style: StyleProp<ViewStyle>;
  /** Lớp phủ lên ảnh, ví dụ lớp tối của buổi đã kết thúc. */
  children?: ReactNode;
};

/** Ảnh nhỏ của một buổi trong danh sách. Không có ảnh thì là ô màu danh mục kèm chữ cái đầu của danh mục. */
export function PlanThumbnail({ plan, style, children }: Props) {
  return (
    <LinearGradient colors={planCover(plan.category)} style={[styles.swatch, style]}>
      {plan.thumbnailUrl !== null ? (
        <Image
          source={{ uri: plan.thumbnailUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
          recyclingKey={plan.id}
        />
      ) : (
        <Text style={styles.swatchText}>
          {(Strings.categories[plan.category] ?? Strings.categories.other).charAt(0)}
        </Text>
      )}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  swatch: {
    borderRadius: Radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: {
    color: Colors.text,
    fontSize: FontSize.displayXs,
    fontWeight: '800',
  },
});
