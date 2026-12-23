import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Spacing, StatusColors } from '@/constants/theme';
import { useSendJoinRequest } from '@/hooks/useJoinRequests';
import { getErrorMessage } from '@/utils/errorMessage';

/** Giống server (backend/internal/usecase/join_request.go). */
const MESSAGE_MAX = 300;

/**
 * Ô nhập lời nhắn khi xin tham gia (mở từ nút "Xin tham gia" ở M-04).
 * Là sheet native (`formSheet`, khai báo ở `app/_layout.tsx`): iOS 26 tự vẽ Liquid Glass, vuốt xuống để đóng.
 * Tiêu đề vẽ trong màn vì header native của formSheet đè lên nội dung.
 */
export default function JoinSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const sendMutation = useSendJoinRequest(id);
  const [message, setMessage] = useState('');

  const length = message.trim().length;
  const tooLong = length > MESSAGE_MAX;

  const handleSubmit = () => {
    if (tooLong) return;
    sendMutation.mutate(message.trim(), {
      // Gửi xong quay về M-04, lúc này myRole đã thành PENDING.
      onSuccess: () => router.back(),
    });
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{Strings.joinSheet.title}</Text>
      <TextField
        label={Strings.joinSheet.messageLabel}
        placeholder={Strings.joinSheet.messagePlaceholder}
        value={message}
        onChangeText={setMessage}
        multiline
        autoCapitalize="sentences"
        autoCorrect
        autoFocus
        maxLength={MESSAGE_MAX + 50}
      />
      <View style={styles.metaRow}>
        <Text style={[styles.meta, tooLong && styles.error]}>
          {tooLong ? Strings.joinSheet.tooLong : ' '}
        </Text>
        <Text style={[styles.meta, tooLong && styles.error]}>{Strings.joinSheet.counter(length, MESSAGE_MAX)}</Text>
      </View>

      {sendMutation.isError && <Text style={styles.error}>{getErrorMessage(sendMutation.error)}</Text>}

      <PrimaryButton
        label={Strings.joinSheet.submit}
        onPress={handleSubmit}
        disabled={tooLong}
        loading={sendMutation.isPending}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    // Chừa chỗ cho thanh kéo (grabber) của sheet.
    paddingTop: Spacing.xxl,
    gap: Spacing.md,
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meta: {
    color: Colors.textMuted,
    fontSize: FontSize.meta,
  },
  error: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
  },
});
