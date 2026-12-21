import { router } from 'expo-router';
import { useState } from 'react';

import { defaultStartAt, PlanForm, type PlanFormValues } from '@/components/PlanForm';
import { useCreatePlan } from '@/hooks/useCreatePlan';
import { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { CreatePlanRequest } from '@/types/plan';

/**
 * M-05 Tạo bài đăng: chọn loại trước (Có lịch / Tìm bạn), rồi điền thông tin (form chung `PlanForm`).
 * Có lịch mới hiện địa chỉ + ngày giờ. Đăng xong mở M-04 của bài vừa tạo.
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
      onSuccess: (plan) => {
        // Đóng sheet rồi mở chi tiết bài vừa tạo.
        router.back();
        router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
      },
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
    />
  );
}
