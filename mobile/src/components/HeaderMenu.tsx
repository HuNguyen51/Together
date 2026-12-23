import { DropdownMenu, DropdownMenuItem, Host, Text, TextButton } from '@expo/ui/jetpack-compose';
import { Stack } from 'expo-router';
import { useState } from 'react';

import { Colors, StatusColors } from '@/constants/theme';

import type { HeaderMenuProps } from './HeaderMenu.types';

function Menu({ items }: Pick<HeaderMenuProps, 'items'>) {
  const [open, setOpen] = useState(false);
  return (
    <Host matchContents>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        <DropdownMenu.Trigger>
          <TextButton onClick={() => setOpen(true)} colors={{ contentColor: Colors.text }}>
            <Text>⋮</Text>
          </TextButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {items.map((item) => (
            <DropdownMenuItem
              key={item.key}
              elementColors={item.destructive ? { textColor: StatusColors.danger.color } : undefined}
              onClick={() => {
                setOpen(false);
                item.onPress();
              }}>
              <DropdownMenuItem.Text>
                <Text>{item.label}</Text>
              </DropdownMenuItem.Text>
            </DropdownMenuItem>
          ))}
        </DropdownMenu.Items>
      </DropdownMenu>
    </Host>
  );
}

/** Nút ba chấm ở góc phải header trên Android: menu Material 3 native, cùng kiểu với bộ lọc M-06. */
export function HeaderMenu({ items }: HeaderMenuProps) {
  return <Stack.Screen options={{ headerRight: () => <Menu items={items} /> }} />;
}
