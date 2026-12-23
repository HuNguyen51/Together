import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';

import type { SheetHeaderActionsProps } from './SheetHeaderActions.types';

/** Hai nút đầu sheet nhập liệu: Huỷ bên trái, xác nhận bên phải (nút native, iOS 26 tự vẽ Liquid Glass). */
export function SheetHeaderActions(props: SheetHeaderActionsProps) {
  const { cancelLabel, onCancel, confirmLabel, confirmDisabled = false, onConfirm } = props;
  const { theme } = useBackgroundTheme();
  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button tintColor={Colors.text} onPress={onCancel}>
          {cancelLabel}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      {confirmLabel !== undefined && (
        <Stack.Toolbar placement="right">
          {/* Nút chính duy nhất của màn: nền màu nhấn của phông. Lúc bật, màu chữ để iOS tự chọn cho đủ tương phản. */}
          <Stack.Toolbar.Button
            variant="prominent"
            tintColor={theme.tint}
            style={confirmDisabled ? { fontWeight: '700', color: Colors.textSecondary } : { fontWeight: '700' }}
            disabled={confirmDisabled}
            onPress={onConfirm}>
            {confirmLabel}
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      )}
    </>
  );
}
