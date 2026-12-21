import type { MyPlansGroup, MyPlansTime } from '@/types/plan';

export type MyPlansFilterBarProps = {
  /** 3 nhóm buổi, luôn chọn đúng một. `count` chưa tải xong thì bỏ trống. */
  groups: { key: MyPlansGroup; label: string; count?: number }[];
  group: MyPlansGroup;
  onGroupChange: (group: MyPlansGroup) => void;
  /** Lọc thời gian không bắt buộc: `null` = mọi lúc. */
  times: { key: MyPlansTime; label: string }[];
  time: MyPlansTime | null;
  onTimeChange: (time: MyPlansTime | null) => void;
};

/** Nhãn một ô phân đoạn: "Tôi tạo 11". */
export function segmentLabel(label: string, count?: number): string {
  return count === undefined ? label : `${label} ${count}`;
}
