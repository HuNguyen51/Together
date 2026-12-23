export type SheetHeaderActionsProps = {
  cancelLabel: string;
  onCancel: () => void;
  /** Bỏ trống `confirmLabel` thì chỉ có nút Huỷ (sheet đang tải hoặc báo lỗi). */
  confirmLabel?: string;
  /** Tắt nút xác nhận khi form chưa đủ hoặc đang gửi. */
  confirmDisabled?: boolean;
  onConfirm?: () => void;
};
