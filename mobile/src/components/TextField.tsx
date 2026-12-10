import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, FontSize, Radius, Spacing, Typography } from '@/constants/theme';

type Props = TextInputProps & {
  /** Nhãn in hoa phía trên ô nhập. */
  label: string;
};

/** Ô nhập chữ: nhãn eyebrow + ô bo tròn nền surface. */
export function TextField({ label, ...inputProps }: Props) {
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={Colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        {...inputProps}
        style={[styles.input, inputProps.multiline && styles.multiline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.eyebrow,
  },
  input: {
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '600',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  // Ô nhiều dòng: đủ cao cho 3–4 dòng, chữ bắt đầu từ trên (Android mặc định căn giữa).
  multiline: {
    minHeight: 112,
    textAlignVertical: 'top',
  },
});
