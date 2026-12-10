const pad = (n: number) => String(n).padStart(2, '0');

/** Giờ dưới bong bóng chat: "19:45" nếu là hôm nay, "08/12 19:45" nếu ngày khác (giờ máy). */
export function formatMessageTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const sameDay =
    date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  return sameDay ? time : `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${time}`;
}

/** Hai tin cách nhau quá mốc này (5 phút) thì tách nhóm, hiện giờ riêng. */
export const MESSAGE_GROUP_GAP_MS = 5 * 60 * 1000;
