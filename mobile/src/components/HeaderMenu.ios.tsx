import { Stack } from 'expo-router';

import { Colors } from '@/constants/theme';

import type { HeaderMenuProps } from './HeaderMenu.types';

/** Nút ba chấm ở góc phải header, mở menu native của iOS (iOS 26 tự vẽ Liquid Glass). */
export function HeaderMenu({ items, accessibilityLabel }: HeaderMenuProps) {
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu icon="ellipsis" tintColor={Colors.text} accessibilityLabel={accessibilityLabel}>
        {items.map((item) => (
          <Stack.Toolbar.MenuAction
            key={item.key}
            icon={item.icon}
            destructive={item.destructive}
            onPress={item.onPress}>
            {item.label}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}
