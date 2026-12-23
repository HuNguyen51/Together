import type { SFSymbol } from 'expo-symbols';

export type HeaderMenuItem = {
  key: string;
  label: string;
  /** Biểu tượng SF Symbols, chỉ hiện trên iOS. */
  icon: SFSymbol;
  /** Việc không hoàn tác được: chữ đỏ. */
  destructive?: boolean;
  onPress: () => void;
};

export type HeaderMenuProps = {
  items: HeaderMenuItem[];
  accessibilityLabel: string;
};
