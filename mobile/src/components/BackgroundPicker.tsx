import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { BackgroundTheme } from '@/constants/backgrounds';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

import { PressableScale } from './PressableScale';

const SWATCH = 46;
const RING = 4;

type Props = {
  theme: BackgroundTheme;
  themes: BackgroundTheme[];
  onSelect: (id: string) => void;
  onAdd: () => void;
  /** Giữ lâu vào phông tự tạo để xoá. */
  onLongPressCustom: (theme: BackgroundTheme) => void;
};

/** Hàng chọn phông nền: nhãn + tên phông đang dùng (tên chỉ hiện ở đây), các ô gradient tròn, nút "+" để tạo phông mới. */
export function BackgroundPicker({ theme, themes, onSelect, onAdd, onLongPressCustom }: Props) {
  return (
    <View style={styles.row}>
      <PressableScale style={styles.label} accessibilityRole="button" onPress={onAdd}>
        <Text style={styles.title}>{Strings.profile.background}</Text>
        <Text style={[styles.current, { color: theme.textSecondary }]} numberOfLines={1}>
          {theme.name} ›
        </Text>
      </PressableScale>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.swatches}>
        {themes.map((item) => {
          const selected = item.id === theme.id;
          return (
            <PressableScale
              key={item.id}
              style={styles.swatchItem}
              accessibilityRole="button"
              accessibilityLabel={Strings.profile.backgroundLabel(item.name)}
              accessibilityState={{ selected }}
              onPress={() => onSelect(item.id)}
              onLongPress={item.custom ? () => onLongPressCustom(item) : undefined}>
              <View style={[styles.ring, selected && styles.ringSelected]}>
                <LinearGradient colors={item.gradient} style={styles.swatch} />
              </View>
            </PressableScale>
          );
        })}

        <PressableScale
          style={styles.swatchItem}
          accessibilityRole="button"
          accessibilityLabel={Strings.profile.backgroundAdd}
          onPress={onAdd}>
          <View style={styles.ring}>
            <View style={styles.add}>
              <SymbolView name={{ ios: 'plus', android: 'add' }} tintColor={Colors.text} size={20} />
            </View>
          </View>
        </PressableScale>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    width: 92,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.button,
    fontWeight: '700',
  },
  current: {
    fontSize: FontSize.bodyStrong,
    marginTop: 2,
  },
  swatches: {
    gap: Spacing.xs,
    paddingRight: Spacing.xl,
  },
  // Không còn tên dưới ô nên ô chỉ rộng bằng vòng tròn; các ô đứng sát nhau hơn.
  swatchItem: {
    alignItems: 'center',
  },
  ring: {
    padding: RING / 2,
    borderRadius: Radius.pill,
    borderWidth: RING / 2,
    borderColor: 'transparent',
  },
  ringSelected: {
    borderColor: Colors.text,
  },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: Radius.pill,
  },
  add: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
