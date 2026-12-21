import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CustomBackgroundPalette, mixHex } from '@/constants/backgrounds';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, Typography } from '@/constants/theme';

import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Người dùng bấm lưu với 2 màu đã chọn. */
  onSave: (top: string, bottom: string) => void;
};

/**
 * Sheet tạo phông nền mới từ 2 màu.
 * Dùng `Modal` với `presentationStyle="pageSheet"`: iOS hiện sheet native (có Liquid Glass trên iOS 26),
 * không cần thêm route vào `_layout.tsx` chỉ cho một tính năng thử nghiệm.
 */
export function BackgroundSheet({ visible, onClose, onSave }: Props) {
  const [top, setTop] = useState<string>(CustomBackgroundPalette[2]);
  const [bottom, setBottom] = useState<string>(CustomBackgroundPalette[9]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.title}>{Strings.profile.backgroundSheetTitle}</Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
            <Text style={styles.cancel}>{Strings.profile.cancel}</Text>
          </Pressable>
        </View>

        <LinearGradient colors={[top, mixHex(top, bottom, 0.5), bottom]} style={styles.preview} />

        <ColorRow label={Strings.profile.backgroundTop} value={top} onChange={setTop} />
        <ColorRow label={Strings.profile.backgroundBottom} value={bottom} onChange={setBottom} />

        <View style={styles.footer}>
          <PrimaryButton label={Strings.profile.backgroundSave} onPress={() => onSave(top, bottom)} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <View style={styles.colorBlock}>
      <Text style={styles.eyebrow}>{label}</Text>
      <View style={styles.colors}>
        {CustomBackgroundPalette.map((hex) => {
          const selected = hex === value;
          return (
            <PressableScale
              key={hex}
              accessibilityRole="button"
              accessibilityLabel={Strings.profile.colorLabel(hex)}
              accessibilityState={{ selected }}
              onPress={() => onChange(hex)}
              style={[styles.colorRing, selected && styles.colorRingSelected]}>
              <View style={[styles.color, { backgroundColor: hex }]}>
                {selected ? (
                  <SymbolView name={{ ios: 'checkmark', android: 'check' }} tintColor={Colors.text} size={14} />
                ) : null}
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  cancel: {
    color: Colors.textSecondary,
    fontSize: FontSize.button,
    fontWeight: '600',
  },
  preview: {
    height: 160,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  colorBlock: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  eyebrow: {
    ...Typography.eyebrow,
  },
  colors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  colorRing: {
    padding: 2,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorRingSelected: {
    borderColor: Colors.text,
  },
  color: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: Spacing.lg,
  },
});
