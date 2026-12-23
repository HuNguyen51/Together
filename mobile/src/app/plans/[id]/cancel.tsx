import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SecondaryButton } from '@/components/SecondaryButton';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useCancelPlan } from '@/hooks/useManagePlan';
import { usePlan } from '@/hooks/usePlan';
import { getErrorMessage } from '@/utils/errorMessage';

/** Giống server (backend/internal/usecase/plan_edit.go). */
const REASON_MAX = 300;

/**
 * Xác nhận huỷ buổi (F-14), mở từ nút "Huỷ buổi này" ở M-04.
 * Là sheet native (`formSheet`, khai báo ở `app/_layout.tsx`): vuốt xuống = giữ lại buổi.
 * Huỷ không hoàn tác nên nói rõ hậu quả (ai được báo, buổi biến khỏi Khám phá) và cho ghi lý do;
 * nút xác nhận là nút đỏ, không phải nút lime. Tiêu đề vẽ trong màn vì header native của formSheet đè lên nội dung.
 */
export default function CancelPlanSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const plan = usePlan(id).data;
  const cancelMutation = useCancelPlan(id);
  const [reason, setReason] = useState('');

  const length = reason.trim().length;
  const tooLong = length > REASON_MAX;
  const memberCount = plan?.memberCount ?? 0;
  const pendingCount = plan?.pendingCount ?? 0;

  const handleConfirm = () => {
    if (tooLong) return;
    const trimmed = reason.trim();
    cancelMutation.mutate(trimmed.length > 0 ? { reason: trimmed } : {}, {
      // Huỷ xong quay về M-04, lúc này buổi đã hiện "Đã huỷ".
      onSuccess: () => router.back(),
    });
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{Strings.cancelSheet.title}</Text>
      {plan && <Text style={styles.planTitle}>{plan.title}</Text>}

      <View style={styles.notices}>
        <Text style={styles.notice}>
          {memberCount > 0 ? Strings.cancelSheet.membersNotice(memberCount) : Strings.cancelSheet.noMembersNotice}
        </Text>
        {pendingCount > 0 && <Text style={styles.notice}>{Strings.cancelSheet.pendingNotice(pendingCount)}</Text>}
        <Text style={styles.notice}>{Strings.cancelSheet.finalNotice}</Text>
      </View>

      <TextField
        label={Strings.cancelSheet.reasonLabel}
        placeholder={Strings.cancelSheet.reasonPlaceholder}
        value={reason}
        onChangeText={setReason}
        multiline
        autoCapitalize="sentences"
        autoCorrect
        maxLength={REASON_MAX + 50}
      />
      <View style={styles.metaRow}>
        <Text style={[styles.meta, tooLong && styles.error]}>{tooLong ? Strings.cancelSheet.tooLong : ' '}</Text>
        <Text style={[styles.meta, tooLong && styles.error]}>{Strings.cancelSheet.counter(length, REASON_MAX)}</Text>
      </View>

      {cancelMutation.isError && <Text style={styles.error}>{getErrorMessage(cancelMutation.error)}</Text>}

      <SecondaryButton
        tone="danger"
        label={Strings.cancelSheet.confirm}
        onPress={handleConfirm}
        disabled={tooLong}
        loading={cancelMutation.isPending}
      />
      <SecondaryButton
        label={Strings.cancelSheet.keep}
        onPress={() => router.back()}
        disabled={cancelMutation.isPending}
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
  },
  planTitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  notices: {
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
  },
  notice: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    lineHeight: 19,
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
