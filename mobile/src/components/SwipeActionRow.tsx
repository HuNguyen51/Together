import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { SurfaceTone } from '@/constants/backgrounds';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

import { PressableScale } from './PressableScale';

const ACTION_WIDTH = 92;
/** Bề rộng hàng trượt sang: nút + khoảng cách hai bên. */
const PANEL_WIDTH = ACTION_WIDTH + Spacing.md;

/** Hàng đang mở. Cả app chỉ có một hàng mở một lúc, như danh sách native của iOS. */
let openRow: SwipeableMethods | null = null;

/** Đóng hàng đang mở (gọi khi cuộn danh sách). Trả về `true` nếu có hàng vừa được đóng. */
export function closeOpenSwipeRow(): boolean {
  if (openRow === null) return false;
  openRow.close();
  openRow = null;
  return true;
}

type Action = {
  label: string;
  icon: SymbolViewProps['name'];
  onPress: () => void;
};

/** Nút trượt vào cùng nhịp với hàng, nên không lộ ra dưới chữ (hàng không có nền). */
function ActionPanel({ action, tone, translation }: { action: Action; tone?: SurfaceTone; translation: SharedValue<number> }) {
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: PANEL_WIDTH + translation.get() }] }));
  return (
    <Animated.View style={[styles.panel, slide]}>
      <PressableScale
        style={[styles.action, tone !== undefined && { backgroundColor: tone.surface }]}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        onPress={() => {
          closeOpenSwipeRow();
          action.onPress();
        }}>
        <SymbolView name={action.icon} tintColor={Colors.text} size={22} />
        <Text style={styles.label}>{action.label}</Text>
      </PressableScale>
    </Animated.View>
  );
}

type Props = {
  action: Action;
  /** Màu nền nút theo phông nền người dùng chọn. Bỏ trống thì dùng màu mặc định. */
  tone?: SurfaceTone;
  children: ReactNode;
};

/** Hàng vuốt trái để hiện một nút tuỳ chọn. Hàng tràn ra hết lề `Spacing.md` của danh sách để trượt sát mép màn hình. */
export function SwipeActionRow({ action, tone, children }: Props) {
  const row = useRef<SwipeableMethods>(null);

  useEffect(() => {
    const methods = row.current;
    // Hàng bị gỡ (đổi nhóm, tải lại) khi đang mở thì quên nó đi.
    return () => {
      if (openRow !== null && openRow === methods) openRow = null;
    };
  }, []);

  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1.5}
      rightThreshold={PANEL_WIDTH / 3}
      overshootRight={false}
      containerStyle={styles.bleed}
      childrenContainerStyle={styles.content}
      onSwipeableWillOpen={() => {
        if (openRow !== row.current) closeOpenSwipeRow();
        openRow = row.current;
      }}
      onSwipeableWillClose={() => {
        if (openRow === row.current) openRow = null;
      }}
      renderRightActions={(_progress, translation) => <ActionPanel action={action} tone={tone} translation={translation} />}>
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -Spacing.md,
  },
  content: {
    paddingHorizontal: Spacing.md,
  },
  panel: {
    width: PANEL_WIDTH,
    paddingRight: Spacing.md,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceElevated,
  },
  label: {
    color: Colors.text,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
});
