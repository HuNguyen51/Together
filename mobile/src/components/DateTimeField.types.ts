export type DateTimeFieldProps = {
  value: Date;
  /** Không cho chọn trước mốc này (giờ hẹn phải ở tương lai). */
  minimumDate: Date;
  onChange: (date: Date) => void;
};
