import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { JoinDecisionAction, JoinRequest } from '@/types/joinRequest';

import { Avatar } from './Avatar';
import { SecondaryButton } from './SecondaryButton';

type Props = {
  request: JoinRequest;
  /** Việc đang chạy trên chính yêu cầu này (hiện vòng xoay ở nút đó). */
  busyAction: JoinDecisionAction | null;
  /** Đang xử lý một yêu cầu bất kỳ trên màn: khoá mọi nút. */
  disabled: boolean;
  /** Buổi đã đủ người: không duyệt thêm được, vẫn từ chối được. */
  isFull: boolean;
  onApprove: () => void;
  onDecline: () => void;
};

/**
 * Một yêu cầu tham gia: người xin, lời nhắn, nút Từ chối / Duyệt. Không có khung, màn đặt nó vào thẻ.
 * Duyệt là nút cream (không phải lime) vì lặp lại trên nhiều dòng.
 */
export function JoinRequestRow({ request, busyAction, disabled, isFull, onApprove, onDecline }: Props) {
  const name = request.user.displayName;
  return (
    <View style={styles.root}>
      <View style={styles.person}>
        <Avatar name={name} url={request.user.avatarUrl} size={40} />
        <View style={styles.personText}>
          <Text style={styles.name}>{name}</Text>
          <Text style={request.message ? styles.message : styles.noMessage}>
            {request.message ?? Strings.requests.noMessage}
          </Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <SecondaryButton
          label={Strings.requests.decline}
          accessibilityLabel={Strings.requests.declineA11y(name)}
          size="small"
          disabled={disabled}
          loading={busyAction === 'decline'}
          onPress={onDecline}
        />
        <SecondaryButton
          label={Strings.requests.approve}
          accessibilityLabel={Strings.requests.approveA11y(name)}
          tone="cream"
          size="small"
          disabled={isFull || disabled}
          loading={busyAction === 'approve'}
          onPress={onApprove}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.md,
  },
  person: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  personText: {
    flex: 1,
    gap: Spacing.xs,
  },
  name: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
  message: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    lineHeight: 21,
  },
  noMessage: {
    color: Colors.textMuted,
    fontSize: FontSize.label,
    fontStyle: 'italic',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
  },
});
