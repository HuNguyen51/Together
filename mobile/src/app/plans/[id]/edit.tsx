import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { defaultStartAt, PlanForm, type PlanFormValues } from '@/components/PlanForm';
import { SheetHeaderActions } from '@/components/SheetHeaderActions';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { useUpdatePlan } from '@/hooks/useManagePlan';
import { usePlan } from '@/hooks/usePlan';
import { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { PlanDetail, UpdatePlanRequest } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';
import { canManagePlan } from '@/utils/formatPlan';

/**
 * Host sửa buổi (F-14). Là sheet native (`modal`, khai báo ở `app/_layout.tsx`), mở từ nút "Sửa buổi" ở M-04.
 * Dùng chung form với M-05. Chỉ gửi trường đã đổi (PATCH), để server chỉ báo vào chat khi giờ / địa điểm
 * thật sự đổi. Đóng sheet khi còn thay đổi chưa lưu thì hỏi lại.
 */
export default function EditPlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const planQuery = usePlan(id);

  // Chờ bản chi tiết thật: bản tạm từ cache danh sách chưa có mô tả, ảnh đủ bộ và vai trò.
  if (planQuery.isPending || (planQuery.isPlaceholderData && planQuery.isFetching)) {
    return (
      <SheetMessage>
        <LoadingView />
      </SheetMessage>
    );
  }
  if (planQuery.isError || planQuery.data === undefined) {
    return (
      <SheetMessage>
        <ErrorView
          message={getErrorMessage(planQuery.error)}
          onRetry={() => {
            void planQuery.refetch();
          }}
        />
      </SheetMessage>
    );
  }

  const plan = planQuery.data;
  if (plan.myRole !== 'HOST') {
    return (
      <SheetMessage>
        <EmptyView title={Strings.editPlan.notHostTitle} hint={Strings.editPlan.notHostHint} />
      </SheetMessage>
    );
  }
  if (!canManagePlan(plan)) {
    return (
      <SheetMessage>
        <EmptyView title={Strings.editPlan.closedTitle} hint={Strings.editPlan.closedHint} />
      </SheetMessage>
    );
  }
  // key: nếu dữ liệu buổi đổi (tải lại) thì dựng lại form từ giá trị mới.
  return <EditPlanForm key={plan.id} plan={plan} />;
}

/** Sheet khi chưa có form (đang tải, lỗi, không sửa được): vẫn có nút đóng ở đầu. */
function SheetMessage({ children }: { children: ReactNode }) {
  return (
    <View style={styles.centered}>
      <SheetHeaderActions cancelLabel={Strings.editPlan.close} onCancel={() => router.back()} />
      {children}
    </View>
  );
}

function toFormValues(plan: PlanDetail): PlanFormValues {
  return {
    kind: plan.kind,
    title: plan.title,
    description: plan.description ?? '',
    category: plan.category,
    area: plan.area,
    address: plan.address ?? '',
    startAt: plan.startAt ? new Date(plan.startAt) : defaultStartAt(),
    capacity: plan.capacity,
  };
}

/** Chỉ đưa vào body những trường khác với lúc mở form. */
function buildPatch(
  initial: PlanFormValues,
  values: PlanFormValues,
  initialKeys: string[],
  keys: string[],
): UpdatePlanRequest {
  const body: UpdatePlanRequest = {};
  if (values.title.trim() !== initial.title.trim()) body.title = values.title.trim();
  // Chuỗi rỗng = xoá mô tả (docs/03 "Sửa plan").
  if (values.description.trim() !== initial.description.trim()) body.description = values.description.trim();
  if (values.category !== initial.category) body.category = values.category;
  if (values.area.trim() !== initial.area.trim()) body.area = values.area.trim();
  if (values.capacity !== initial.capacity) body.capacity = values.capacity;
  if (values.kind === 'SCHEDULED') {
    if (values.address.trim() !== initial.address.trim()) body.address = values.address.trim();
    if (values.startAt.getTime() !== initial.startAt.getTime()) body.startAt = values.startAt.toISOString();
  }
  if (keys.join('\n') !== initialKeys.join('\n')) body.imageKeys = keys;
  return body;
}

function EditPlanForm({ plan }: { plan: PlanDetail }) {
  const updateMutation = useUpdatePlan(plan.id);
  const photos = usePlanPhotos(plan.images);
  const [initial] = useState(() => toFormValues(plan));
  const [initialKeys] = useState(() => photos.keys);
  const [dirty, setDirty] = useState(false);
  // true khi đã lưu xong (hoặc không có gì để lưu): được phép đóng sheet mà không hỏi.
  const [done, setDone] = useState(false);

  // Vuốt đóng / bấm quay lại khi còn thay đổi chưa lưu: hỏi trước, tránh mất công sửa.
  // Chỉ chặn khi THẬT SỰ còn thay đổi chưa lưu: đang lưu hoặc đã lưu xong thì không hỏi.
  usePreventRemove(dirty && !updateMutation.isPending && !done, ({ repeat }) => {
    Alert.alert(Strings.editPlan.discardTitle, Strings.editPlan.discardMessage, [
      { text: Strings.editPlan.discardKeep, style: 'cancel' },
      { text: Strings.editPlan.discardConfirm, style: 'destructive', onPress: repeat },
    ]);
  });

  // Đóng sheet SAU khi việc chặn đóng đã được gỡ hẳn.
  // expo-router giữ danh sách màn đang chặn đóng trong state của một provider ở gốc app, nên gỡ chặn
  // (usePreventRemove nhận false) chỉ có hiệu lực sau lần render kế tiếp của provider đó.
  // Gọi router.back() ngay trong onSuccess thì lệnh đóng chạy trước, bị chặn, và hộp thoại
  // "Bỏ các thay đổi?" hiện ra dù dữ liệu đã lưu xong. setTimeout đẩy lệnh đóng ra sau lượt render đó.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => router.back(), 0);
    return () => clearTimeout(timer);
  }, [done]);

  const handleSubmit = (values: PlanFormValues) => {
    const body = buildPatch(initial, values, initialKeys, photos.keys);
    if (Object.keys(body).length === 0) {
      setDone(true);
      return;
    }
    // Hỏi xác nhận TRƯỚC khi gửi: bấm "Xem lại" thì chưa có gì được lưu.
    // Đổi giờ / địa điểm khi đã có thành viên thì nói rõ là sẽ báo vào chat (server làm việc này).
    const notifies = plan.memberCount > 0 && (body.startAt !== undefined || body.address !== undefined || body.area !== undefined);
    Alert.alert(
      Strings.editPlan.confirmTitle,
      notifies ? Strings.editPlan.confirmMessageNotify : Strings.editPlan.confirmMessage,
      [
        { text: Strings.editPlan.confirmBack, style: 'cancel' },
        {
          text: Strings.editPlan.confirmSave,
          isPreferred: true,
          // Lưu xong: M-04 hiện ngay dữ liệu mới (useUpdatePlan đã ghi vào cache), rồi đóng sheet.
          onPress: () => updateMutation.mutate(body, { onSuccess: () => setDone(true) }),
        },
      ],
    );
  };

  return (
    <PlanForm
      mode="edit"
      initial={initial}
      photos={photos}
      memberCount={plan.memberCount}
      submitting={updateMutation.isPending}
      submitError={updateMutation.error}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
      onDirtyChange={setDirty}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
