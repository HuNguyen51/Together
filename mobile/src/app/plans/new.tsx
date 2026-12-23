import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { defaultStartAt, PlanForm, type PlanFormValues } from '@/components/PlanForm';
import { Strings } from '@/constants/strings';
import { useCreatePlan } from '@/hooks/useCreatePlan';
import { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { CreatePlanRequest } from '@/types/plan';

/**
 * M-05 Tạo bài đăng: chọn loại trước (Có lịch / Tìm bạn), rồi điền thông tin (form chung `PlanForm`).
 * Có lịch mới hiện địa chỉ + ngày giờ. Đăng xong mở M-04 của bài vừa tạo.
 * Đóng sheet khi đã nhập gì đó thì hỏi lại, tránh vuốt nhầm là mất bài.
 * Ảnh (F-16, không bắt buộc, tối đa 10) được upload ngay khi chọn; lúc đăng chỉ gửi `imageKeys`.
 */
export default function CreatePlanScreen() {
  const createMutation = useCreatePlan();
  const photos = usePlanPhotos();
  const [initial] = useState<PlanFormValues>(() => ({
    kind: 'SCHEDULED',
    title: '',
    description: '',
    category: 'coffee',
    area: '',
    address: '',
    startAt: defaultStartAt(),
    capacity: 2,
  }));

  const [dirty, setDirty] = useState(false);
  /** Id bài vừa đăng: có rồi thì đóng sheet mà không hỏi. */
  const [createdId, setCreatedId] = useState<string | null>(null);

  usePreventRemove(dirty && !createMutation.isPending && createdId === null, ({ repeat }) => {
    Alert.alert(Strings.createPlan.discardTitle, Strings.createPlan.discardMessage, [
      { text: Strings.createPlan.discardKeep, style: 'cancel' },
      { text: Strings.createPlan.discardConfirm, style: 'destructive', onPress: repeat },
    ]);
  });

  // Đóng sheet rồi mở chi tiết bài vừa tạo, SAU khi việc chặn đóng đã được gỡ hẳn (lý do: xem edit.tsx).
  useEffect(() => {
    if (createdId === null) return;
    const timer = setTimeout(() => {
      router.back();
      router.push({ pathname: '/plans/[id]', params: { id: createdId } });
    }, 0);
    return () => clearTimeout(timer);
  }, [createdId]);

  const handleSubmit = (values: PlanFormValues) => {
    const body: CreatePlanRequest = {
      kind: values.kind,
      title: values.title.trim(),
      category: values.category,
      area: values.area.trim(),
      capacity: values.capacity,
    };
    if (values.description.trim().length > 0) body.description = values.description.trim();
    if (photos.keys.length > 0) body.imageKeys = photos.keys;
    if (values.kind === 'SCHEDULED') {
      body.address = values.address.trim();
      body.startAt = values.startAt.toISOString();
    }
    createMutation.mutate(body, {
      onSuccess: (plan) => setCreatedId(plan.id),
    });
  };

  return (
    <PlanForm
      mode="create"
      initial={initial}
      photos={photos}
      submitting={createMutation.isPending}
      submitError={createMutation.error}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
      onDirtyChange={setDirty}
    />
  );
}
