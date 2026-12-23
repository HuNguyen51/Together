import { Stack } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';

import { PressableScale } from './PressableScale';
import type { SheetHeaderActionsProps } from './SheetHeaderActions.types';

/** Hai nút đầu sheet nhập liệu trên Android: Huỷ bên trái, xác nhận bên phải. iOS dùng bản `.ios.tsx`. */
export function SheetHeaderActions(props: SheetHeaderActionsProps) {
  const { cancelLabel, onCancel, confirmLabel, confirmDisabled = false, onConfirm } = props;
  const { theme } = useBackgroundTheme();
  return (
    <Stack.Screen
      options={{
        headerLeft: () => (
          <PressableScale style={styles.cancel} accessibilityRole="button" onPress={onCancel}>
            <Text style={styles.cancelText}>{cancelLabel}</Text>
          </PressableScale>
        ),
        headerRight: () =>
          confirmLabel === undefined ? null : (
          <PressableScale
            style={[styles.confirm, { backgroundColor: theme.tint }, confirmDisabled && styles.disabled]}
            accessibilityRole="button"
            accessibilityState={{ disabled: confirmDisabled }}
            disabled={confirmDisabled}
            onPress={onConfirm}>
            <Text style={styles.confirmText}>{confirmLabel}</Text>
          </PressableScale>
        ),
      }}
    />
  );
}

const styles = StyleSheet.create({
  cancel: {
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: Spacing.lg,
  },
  cancelText: {
    color: Colors.text,
    fontSize: FontSize.button,
    fontWeight: '600',
  },
  confirm: {
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
  },
  confirmText: {
    color: Colors.onAccent,
    fontSize: FontSize.button,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.4,
  },
});
