import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createPlan } from '@/services/planService';

import { QueryKeys } from './queryKeys';

/** Tạo buổi mới (M-05). Xong thì làm mới Khám phá và Buổi của tôi để thấy bài vừa đăng. */
export function useCreatePlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPlan,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: QueryKeys.plans }),
        queryClient.invalidateQueries({ queryKey: QueryKeys.myPlans }),
      ]),
  });
}
