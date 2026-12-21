import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, Typography } from '@/constants/theme';

import { PressableScale } from './PressableScale';

/**
 * Ba trạng thái bắt buộc của mọi màn có dữ liệu: đang tải, lỗi (có nút thử lại), rỗng.
 * Đặt chung một file vì chúng luôn đi cùng nhau và có cùng bố cục căn giữa.
 */

export function LoadingView() {
  return (
    <View style={styles.container}>
      <ActivityIndicator color={Colors.textSecondary} />
    </View>
  );
}

type ErrorViewProps = {
  message: string;
  onRetry: () => void;
  /** Mặc định: "Không tải được dữ liệu". */
  title?: string;
};

export function ErrorView({ message, onRetry, title = Strings.states.errorTitle }: ErrorViewProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>{title}</Text>
      <Text style={styles.hint}>{message}</Text>
      <PressableScale style={styles.retryButton} onPress={onRetry}>
        <Text style={styles.retryText}>{Strings.states.retry}</Text>
      </PressableScale>
    </View>
  );
}

/** `hintColor`: màu câu gợi ý khi đặt trên phông nền (mặc định `textMuted`, chỉ hợp nền tối). */
export function EmptyView({ title, hint, hintColor }: { title: string; hint: string; hintColor?: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={[styles.hint, hintColor !== undefined && { color: hintColor }]}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxxl,
    gap: Spacing.sm,
  },
  eyebrow: {
    ...Typography.eyebrow,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayXs,
    lineHeight: FontSize.displayXs + 4,
    fontWeight: '800',
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.label,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  retryText: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
});
