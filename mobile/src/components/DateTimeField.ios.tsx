import { DatePicker, Host } from '@expo/ui/swift-ui';
import { datePickerStyle, tint } from '@expo/ui/swift-ui/modifiers';

import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';

import type { DateTimeFieldProps } from './DateTimeField.types';

/**
 * Chọn ngày giờ trên iOS bằng DatePicker native của SwiftUI (kiểu compact: bấm vào mở lịch / bánh xe giờ).
 * Dùng bản native theo rule Liquid Glass §1.1, không tự vẽ lịch.
 * Ngày hiện theo ngôn ngữ của máy. Không ép `locale`: iOS vẫn chừa chỗ theo ngôn ngữ máy nên ô ngày bị lệch lề.
 * `ignoreSafeArea="all"`: thiếu nó thì khi cuộn lên sát header hoặc mở bàn phím, SwiftUI tự đẩy ô ngày lệch khỏi hàng.
 */
export function DateTimeField({ value, minimumDate, onChange }: DateTimeFieldProps) {
  const { theme } = useBackgroundTheme();
  return (
    <Host matchContents ignoreSafeArea="all" colorScheme="dark">
      <DatePicker
        selection={value}
        range={{ start: minimumDate }}
        displayedComponents={['date', 'hourAndMinute']}
        onDateChange={onChange}
        modifiers={[datePickerStyle('compact'), tint(theme.tint)]}
      />
    </Host>
  );
}
