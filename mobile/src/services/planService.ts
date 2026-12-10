import type {
  CreatePlanRequest,
  MyPlansResponse,
  Plan,
  PlanCategory,
  PlanDetail,
  PlanListResponse,
  UploadedImage,
} from '@/types/plan';

import { api } from './api';

export type GetPlansParams = {
  /** Không truyền = lấy mọi danh mục. */
  category?: PlanCategory;
};

/** GET /plans — danh sách buổi đi chơi đang mở. Server lo việc lọc và sắp xếp. */
export async function getPlans(params: GetPlansParams = {}): Promise<PlanListResponse> {
  const response = await api.get<PlanListResponse>('/plans', { params });
  // Phòng khi URL trỏ nhầm chỗ (trả HTML, body rỗng): luôn trả về một mảng để màn hình không crash.
  const data = response.data as Partial<PlanListResponse> | undefined;
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    nextCursor: data?.nextCursor ?? null,
  };
}

/** GET /plans/:id — chi tiết một buổi, kèm thành viên và vai trò của tôi. */
export async function getPlan(id: string): Promise<PlanDetail> {
  const response = await api.get<PlanDetail>(`/plans/${encodeURIComponent(id)}`);
  return {
    ...response.data,
    images: response.data.images ?? [],
    members: response.data.members ?? [],
    pendingCount: response.data.pendingCount ?? 0,
  };
}

/** POST /plans — tạo buổi mới, trả về bài vừa tạo (dạng phần tử danh sách). */
export async function createPlan(body: CreatePlanRequest): Promise<Plan> {
  const response = await api.post<Plan>('/plans', body);
  return response.data;
}

/** GET /me/plans — Buổi của tôi: đã tạo, đã tham gia, đang chờ duyệt. */
export async function getMyPlans(): Promise<MyPlansResponse> {
  const response = await api.get<MyPlansResponse>('/me/plans');
  const data = response.data as Partial<MyPlansResponse> | undefined;
  return {
    hosting: Array.isArray(data?.hosting) ? data.hosting : [],
    joined: Array.isArray(data?.joined) ? data.joined : [],
    pending: Array.isArray(data?.pending) ? data.pending : [],
  };
}

/** Upload qua Wi-Fi có thể lâu hơn timeout chung (10 giây). */
const UPLOAD_TIMEOUT_MS = 60_000;

/**
 * POST /plan-images — upload MỘT ảnh (multipart, field "file"), trả `{ key, url }`.
 * `uri` là file JPEG trên máy (đã thu nhỏ bằng `prepareImageForUpload`).
 */
export async function uploadPlanImage(uri: string): Promise<UploadedImage> {
  const form = new FormData();
  // React Native nhận { uri, name, type } như một file; kiểu của FormData trên web không có dạng này.
  form.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
  const response = await api.post<UploadedImage>('/plan-images', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    // Giữ nguyên FormData, không để axios đổi sang JSON (instance mặc định là application/json).
    transformRequest: (data: unknown) => data,
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data;
}
