import type {
  CancelPlanRequest,
  CreatePlanRequest,
  MyPlansResponse,
  MyPlansTime,
  Plan,
  PlanCategory,
  PlanDetail,
  PlanListResponse,
  UpdatePlanRequest,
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

/** Mảng có thể thiếu nếu server cũ hơn app: luôn trả mảng để màn hình không crash. */
function normalizeDetail(data: PlanDetail): PlanDetail {
  return {
    ...data,
    images: data.images ?? [],
    members: data.members ?? [],
    pendingCount: data.pendingCount ?? 0,
  };
}

/** GET /plans/:id — chi tiết một buổi, kèm thành viên và vai trò của tôi. */
export async function getPlan(id: string): Promise<PlanDetail> {
  const response = await api.get<PlanDetail>(`/plans/${encodeURIComponent(id)}`);
  return normalizeDetail(response.data);
}

/** PATCH /plans/:id — host sửa buổi (chỉ gửi trường đã đổi), trả về chi tiết sau khi sửa. */
export async function updatePlan(id: string, body: UpdatePlanRequest): Promise<PlanDetail> {
  const response = await api.patch<PlanDetail>(`/plans/${encodeURIComponent(id)}`, body);
  return normalizeDetail(response.data);
}

/** POST /plans/:id/cancel — host huỷ buổi (không hoàn tác), trả về chi tiết với status CANCELLED. */
export async function cancelPlan(id: string, body: CancelPlanRequest): Promise<PlanDetail> {
  const response = await api.post<PlanDetail>(`/plans/${encodeURIComponent(id)}/cancel`, body);
  return normalizeDetail(response.data);
}

/** POST /plans — tạo buổi mới, trả về bài vừa tạo (dạng phần tử danh sách). */
export async function createPlan(body: CreatePlanRequest): Promise<Plan> {
  const response = await api.post<Plan>('/plans', body);
  return response.data;
}

/**
 * GET /me/plans — Buổi của tôi: đã tạo, đã tham gia, đang chờ duyệt.
 * `time` lọc cả ba nhóm (sắp tới: gần nhất trước; đã qua: mới nhất trước). Không truyền = tất cả.
 */
export async function getMyPlans(time?: MyPlansTime): Promise<MyPlansResponse> {
  const response = await api.get<MyPlansResponse>('/me/plans', { params: time ? { time } : undefined });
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
