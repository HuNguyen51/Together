import { Strings } from '@/constants/strings';
import type { Plan } from '@/types/plan';

const TIME_ZONE = 'Asia/Ho_Chi_Minh';

/** Ngày theo giờ Việt Nam, dạng "2026-12-08", để so sánh hai mốc có cùng ngày không. */
function vietnamDate(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}

function vietnamHour(date: Date): number {
  return Number(date.toLocaleString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hour12: false }));
}

function dayPart(hour: number): string {
  const parts = Strings.time.dayParts;
  if (hour >= 5 && hour <= 10) return parts.morning;
  if (hour >= 11 && hour <= 12) return parts.noon;
  if (hour >= 13 && hour <= 17) return parts.afternoon;
  if (hour >= 18 && hour <= 21) return parts.evening;
  return parts.night;
}

/** Giờ hẹn theo cách người Việt nói: "20:00 tối nay", "09:30 sáng mai", "18:00 thứ Bảy". */
export function formatPlanTime(startAt: string | null, now: Date = new Date()): string {
  if (startAt === null) return Strings.plans.noTime;

  const date = new Date(startAt);
  const time = date.toLocaleTimeString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
  const part = dayPart(vietnamHour(date));

  // Số ngày lệch nhau tính theo lịch Việt Nam, không theo khoảng 24 giờ.
  const dayDiff = Math.round(
    (Date.parse(vietnamDate(date)) - Date.parse(vietnamDate(now))) / 86_400_000,
  );
  if (dayDiff === 0) return `${time} ${part} ${Strings.time.today}`;
  if (dayDiff === 1) return `${time} ${part} ${Strings.time.tomorrow}`;

  const weekday = new Date(vietnamDate(date)).getUTCDay();
  return `${time} ${Strings.time.weekdays[weekday]}`;
}

/** Giờ hẹn gọn cho thẻ M-06: "20:00 21/12" (giờ Việt Nam, không có năm). Không có giờ thì "Linh động". */
export function formatPlanShortTime(startAt: string | null): string {
  if (startAt === null) return Strings.plans.noTime;
  const date = new Date(startAt);
  const time = date.toLocaleTimeString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
  const day = date.toLocaleDateString('en-GB', { timeZone: TIME_ZONE, day: '2-digit', month: '2-digit' });
  return `${time} ${day}`;
}

/** "còn 2 chỗ" hoặc "đã đủ người", viết thường để nối vào dòng giờ · khu vực. */
export function formatSlots(plan: Plan): string {
  if (plan.status === 'FULL') return Strings.plans.slotsFull;
  return Strings.plans.slotsLeft(Math.max(0, plan.capacity - plan.memberCount));
}

/** "T7, 12/12/2026" theo giờ của máy (khớp với hộp thoại chọn ngày), dùng cho ô chọn ngày. */
export function formatDateLabel(date: Date): string {
  return date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** "20:00" theo giờ của máy, dùng cho ô chọn giờ. */
export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

/** Buổi có lịch mà giờ hẹn đã qua (tính khi đọc, giống server R-06). */
export function isPlanPast(plan: Pick<Plan, 'kind' | 'startAt'>, now: number = Date.now()): boolean {
  return plan.kind === 'SCHEDULED' && plan.startAt !== null && Date.parse(plan.startAt) < now;
}

/** Hết chỗ: host không duyệt thêm được ai. */
export function isPlanFull(plan: Pick<Plan, 'status' | 'memberCount' | 'capacity'>): boolean {
  return plan.status === 'FULL' || plan.memberCount >= plan.capacity;
}

/** Host còn sửa / huỷ được không: chưa huỷ, chưa qua giờ (R-07). Server vẫn kiểm tra lại. */
export function canManagePlan(plan: Pick<Plan, 'kind' | 'startAt' | 'status'>): boolean {
  return plan.status !== 'CANCELLED' && !isPlanPast(plan);
}
