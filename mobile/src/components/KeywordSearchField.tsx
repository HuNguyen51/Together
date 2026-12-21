import { SymbolView } from 'expo-symbols';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import type { SurfaceTone } from '@/constants/backgrounds';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type Props = Pick<TextInputProps, 'value' | 'onChangeText' | 'onSubmitEditing' | 'placeholder'> & {
  /** Màu nền/viền theo phông nền. Bỏ trống thì dùng màu mặc định. */
  tone?: SurfaceTone;
};

/**
 * Ô tìm theo từ khoá dạng pill, có icon kính lúp bên trái.
 * Là nội dung chính nên dùng nền surface, không dùng glass (liquid-glass-rule §1.2).
 */
export function KeywordSearchField({ placeholder, tone, ...inputProps }: Props) {
  return (
    <View style={[styles.field, tone !== undefined && { backgroundColor: tone.surface, borderColor: tone.border }]}>
      <SymbolView name={{ ios: 'magnifyingglass', android: 'search' }} tintColor={Colors.textMuted} size={18} />
      <TextInput
        {...inputProps}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        accessibilityRole="search"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    minHeight: 54,
  },
  input: {
    flex: 1,
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '600',
    paddingVertical: Spacing.md,
  },
});
