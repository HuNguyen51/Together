import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Tỉ lệ co khi bấm. Bề mặt lớn (card) dùng số gần 1 hơn. */
  to?: number;
};

/** Pressable co nhẹ khi bấm. Mọi thứ bấm được trong app đều bọc bằng component này. */
export function PressableScale({ style, to = Motion.pressScale, onPressIn, onPressOut, ...props }: Props) {
  const scale = useSharedValue(1);
  // Hiệu ứng chạy trên UI thread (Reanimated) nên không giật khi JS đang bận.
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        scale.set(withSpring(to, Motion.pressSpring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, Motion.pressSpring));
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}
    />
  );
}
