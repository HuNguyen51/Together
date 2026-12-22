import type { UserSummary } from './user';

/** SCHEDULED: có giờ và địa chỉ cụ thể. OPEN: lời rủ chung chung, giờ và địa chỉ có thể trống. */
export type PlanKind = 'SCHEDULED' | 'OPEN';

export type PlanStatus = 'OPEN' | 'FULL' | 'CANCELLED';

/** Đủ 11 danh mục như backend (docs/02, CHECK của bảng plans). Thêm danh mục mới phải sửa cả hai bên. */
export type PlanCategory =
  | 'coffee'
  | 'food'
  | 'drink'
  | 'movie'
  | 'walk'
  | 'sport'
  | 'music'
  | 'game'
  | 'travel'
  | 'study'
  | 'other';

/** Một phần tử trong `GET /plans` (docs/03-api.md). */
export type Plan = {
  id: string;
  kind: PlanKind;
  title: string;
  description: string | null;
  category: PlanCategory;
  area: string;
  address: string | null;
  /** Chuỗi ISO 8601 (UTC). */
  startAt: string | null;
  capacity: number;
  memberCount: number;
  status: PlanStatus;
  /** URL ảnh đầu tiên (thumbnail) của plan, `null` nếu plan không có ảnh. Load thẳng bằng expo-image. */
  thumbnailUrl: string | null;
  host: UserSummary;
};

/** Một ảnh của plan (docs/03 §4). Chỉ có URL; app không bao giờ nhận file ảnh trong JSON. */
export type PlanImage = {
  id: string;
  url: string;
  /**
   * Key trong kho ảnh. Chỉ dùng khi host sửa plan: gửi lại trong `imageKeys` để giữ ảnh này.
   * Không có ở ảnh tạm lấy từ cache danh sách (lúc chi tiết chưa tải xong).
   */
  key?: string;
};

/** `POST /plan-images` — ảnh vừa upload. Giữ `key` để gửi trong `imageKeys` khi tạo plan. */
export type UploadedImage = {
  key: string;
  url: string;
};

export type PlanListResponse = {
  items: Plan[];
  nextCursor: string | null;
};

/** Vai trò của người đang xem với một plan; màn chi tiết dựa vào đây để chọn nút. */
export type PlanRole = 'HOST' | 'MEMBER' | 'PENDING' | 'NONE';

/** `GET /plans/:id` — phần tử danh sách cộng thêm các trường của màn chi tiết. */
export type PlanDetail = Plan & {
  /** Ảnh theo thứ tự host chọn; `images[0]` là thumbnail. Mảng rỗng nếu không có ảnh. */
  images: PlanImage[];
  members: UserSummary[];
  myRole: PlanRole;
  myJoinRequestId: string | null;
  /** Số yêu cầu đang chờ duyệt; chỉ có nghĩa khi `myRole = 'HOST'`, còn lại là 0. */
  pendingCount: number;
};

/** `GET /me/plans` — 3 nhóm của màn Buổi của tôi (M-06). */
export type MyPlansResponse = {
  hosting: Plan[];
  joined: Plan[];
  pending: Plan[];
};

/** Nhóm của M-06, trùng tên trường trong `MyPlansResponse`. */
export type MyPlansGroup = keyof MyPlansResponse;

/** Query `time` của `GET /me/plans`: sắp tới = chưa huỷ, chưa qua giờ; đã qua = đã huỷ hoặc qua giờ. */
export type MyPlansTime = 'upcoming' | 'past';

/**
 * Body của `PATCH /plans/:id` (F-14, docs/03 "Sửa plan"): chỉ gửi trường đã đổi.
 * `description`, `address`, `startAt` gửi `""` để xoá. `imageKeys` là danh sách ảnh mới đầy đủ
 * (giữ ảnh cũ bằng `images[].key`), `[]` = bỏ hết. `kind` không sửa được.
 */
export type UpdatePlanRequest = Partial<{
  title: string;
  description: string;
  category: PlanCategory;
  area: string;
  address: string;
  startAt: string;
  capacity: number;
  imageKeys: string[];
}>;

/** Body của `POST /plans/:id/cancel`. Lý do không bắt buộc, ≤ 300 ký tự, được gửi vào chat cho thành viên. */
export type CancelPlanRequest = {
  reason?: string;
};

/** Body của `POST /plans`. `address`, `startAt` bắt buộc khi `kind = 'SCHEDULED'`. */
export type CreatePlanRequest = {
  kind: PlanKind;
  title: string;
  description?: string;
  category: PlanCategory;
  area: string;
  address?: string;
  /** ISO 8601 (UTC), phải ở tương lai. */
  startAt?: string;
  /** Số người cần thêm, ngoài host: 1–20. */
  capacity: number;
  /** Key từ `POST /plan-images`, tối đa 10, theo thứ tự hiển thị; key đầu là thumbnail. */
  imageKeys?: string[];
};
