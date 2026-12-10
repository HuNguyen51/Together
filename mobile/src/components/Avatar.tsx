import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '@/constants/theme';

type Props = {
  name: string;
  url: string | null;
  size: number;
};

/** Ảnh đại diện tròn. Chưa có ảnh thì hiện chữ cái đầu của tên. */
export function Avatar({ name, url, size }: Props) {
  const sizeStyle = { width: size, height: size };

  if (url !== null) {
    return <Image source={url} style={[styles.base, sizeStyle]} contentFit="cover" transition={300} />;
  }

  return (
    <View style={[styles.base, styles.placeholder, sizeStyle]}>
      <Text style={[styles.initial, { fontSize: size * 0.45 }]}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.pill,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  initial: {
    color: Colors.text,
    fontWeight: '700',
  },
});
