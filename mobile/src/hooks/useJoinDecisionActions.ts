import { useCallback } from 'react';
import { Alert } from 'react-native';

import { Strings } from '@/constants/strings';
import type { JoinDecisionAction, JoinRequest } from '@/types/joinRequest';
import { getErrorMessage } from '@/utils/errorMessage';

import { useDecideJoinRequest } from './useJoinRequests';

/**
 * Nút Duyệt / Từ chối dùng chung cho M-07 và M-14: Từ chối hỏi lại trước, lỗi thì báo bằng hộp thoại.
 * Mỗi lúc chỉ xử lý một yêu cầu; `isBusy` để khoá các nút còn lại.
 */
export function useJoinDecisionActions() {
  const { mutate, isPending, variables } = useDecideJoinRequest();

  const run = useCallback(
    (planId: string, request: JoinRequest, action: JoinDecisionAction) => {
      mutate(
        { planId, requestId: request.id, action },
        { onError: (error) => Alert.alert(Strings.requests.failedTitle, getErrorMessage(error)) },
      );
    },
    [mutate],
  );

  const approve = useCallback((planId: string, request: JoinRequest) => run(planId, request, 'approve'), [run]);

  const decline = useCallback(
    (planId: string, request: JoinRequest) => {
      Alert.alert(Strings.requests.declineTitle(request.user.displayName), Strings.requests.declineMessage, [
        { text: Strings.requests.cancel, style: 'cancel' },
        { text: Strings.requests.decline, style: 'destructive', onPress: () => run(planId, request, 'decline') },
      ]);
    },
    [run],
  );

  /** Việc đang chạy trên một yêu cầu, để chỉ nút đó hiện vòng xoay. */
  const busyActionOf = (requestId: string): JoinDecisionAction | null =>
    isPending && variables?.requestId === requestId ? variables.action : null;

  return { approve, decline, isBusy: isPending, busyActionOf };
}
