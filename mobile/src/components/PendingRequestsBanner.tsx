import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text } from 'react-native';

import type { SurfaceTone } from '@/constants/backgrounds';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors } from '@/constants/theme';

import { PressableScale } from './PressableScale';

type Props = {
  count: number;
  onPress: () => void;
  /** Màu nền, viền theo phông nền. */
  tone: SurfaceTone;
};

/** Dòng "3 yêu cầu chờ duyệt" ở đầu Buổi của tôi, mở M-14. Màn chỉ vẽ khi có người đang chờ. */
export function PendingRequestsBanner({ count, onPress, tone }: Props) {
  return (
    <PressableScale
      style={[styles.root, { backgroundColor: tone.surface, borderColor: tone.border }]}
      accessibilityRole="button"
      accessibilityLabel={Strings.requests.banner(count)}
      accessibilityHint={Strings.requests.bannerHint}
      onPress={onPress}>
      <SymbolView
        name={{ ios: 'person.crop.circle.badge.questionmark', android: 'group_add' }}
        tintColor={StatusColors.pending.color}
        size={22}
      />
      <Text style={styles.label} numberOfLines={1}>
        {Strings.requests.banner(count)}
      </Text>
      <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right' }} tintColor={tone.textSecondary} size={14} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  label: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.body,
    fontWeight: '700',
  },
});
