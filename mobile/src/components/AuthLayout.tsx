import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, FontSize, Motion, Spacing, StatusColors } from '@/constants/theme';

import { PressableScale } from './PressableScale';
import { PrimaryButton } from './PrimaryButton';

type Props = {
  title: string;
  subtitle: string;
  /** Các ô nhập của form. */
  children: ReactNode;
  submitLabel: string;
  onSubmit: () => void;
  canSubmit: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  /** Dòng chữ phụ dưới nút chính, ví dụ "Chưa có tài khoản?". */
  switchLabel: string;
  onSwitchPress: () => void;
  hint?: string;
};

/** Khung chung của màn đăng nhập và đăng ký: tiêu đề, form cuộn được, nút chính ghim ở đáy. */
export function AuthLayout({
  title,
  subtitle,
  children,
  submitLabel,
  onSubmit,
  canSubmit,
  isSubmitting,
  errorMessage,
  switchLabel,
  onSwitchPress,
  hint,
}: Props) {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
      {/* Đẩy nút chính lên trên bàn phím để không bị che. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.duration(Motion.enterScreen)} style={styles.form}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <View style={styles.fields}>{children}</View>
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          {errorMessage !== null && <Text style={styles.error}>{errorMessage}</Text>}
          <PrimaryButton
            label={submitLabel}
            onPress={onSubmit}
            disabled={!canSubmit}
            loading={isSubmitting}
          />
          <PressableScale style={styles.switchButton} onPress={onSwitchPress}>
            <Text style={styles.switchText}>{switchLabel}</Text>
          </PressableScale>
          {hint !== undefined && <Text style={styles.hint}>{hint}</Text>}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxxl,
    paddingBottom: Spacing.xl,
  },
  form: {
    gap: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displaySm,
    lineHeight: FontSize.displaySm + 4,
    fontWeight: '800',
    letterSpacing: -1,
    alignSelf: 'center',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.bodyStrong,
    lineHeight: 21,
    alignSelf: 'center',
    textAlign: 'center',
  },
  fields: {
    gap: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  error: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
    fontWeight: '600',
    textAlign: 'center',
  },
  switchButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  switchText: {
    color: Colors.textSecondary,
    fontSize: FontSize.bodyStrong,
    fontWeight: '600',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
});
