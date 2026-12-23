import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { useMyJoinRequests } from '@/hooks/useJoinRequests';

/**
 * Thanh tab chỉ hiện biểu tượng (nhãn ẩn, vẫn đọc qua accessibilityLabel).
 * Thanh tab native của hệ điều hành: iOS 26 tự có hiệu ứng Liquid Glass, Android dùng thanh tab Material.
 * Không tự vẽ thanh tab nữa để luôn khớp giao diện mặc định của từng nền tảng.
 *
 * Số trên Buổi của tôi = số người đang chờ mình duyệt (M-14).
 *
 * Nút "+" tạo buổi mới không nằm trong thanh tab mà ở góc trên phải màn Khám phá (xem (tabs)/index.tsx).
 * Route `create` vẫn còn nên khai báo tab ẩn để thanh tab không tự hiện nó.
 */
export default function TabsLayout() {
  const pendingCount = useMyJoinRequests().data?.total ?? 0;
  return (
    <NativeTabs tintColor={Colors.cream} iconColor={Colors.textMuted}>
      <NativeTabs.Trigger name="index" accessibilityLabel={Strings.tabs.plans}>
        <NativeTabs.Trigger.Icon sf={{ default: 'safari', selected: 'safari.fill' }} md="explore" />
        <NativeTabs.Trigger.Label hidden>{Strings.tabs.plans}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="my-plans"
        accessibilityLabel={
          pendingCount > 0 ? `${Strings.tabs.myPlans}, ${Strings.requests.banner(pendingCount)}` : Strings.tabs.myPlans
        }>
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="event" />
        <NativeTabs.Trigger.Label hidden>{Strings.tabs.myPlans}</NativeTabs.Trigger.Label>
        {/* Không có ai chờ thì bỏ hẳn: `hidden` của Badge vẫn vẽ số 0. */}
        {pendingCount > 0 && <NativeTabs.Trigger.Badge>{String(pendingCount)}</NativeTabs.Trigger.Badge>}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" accessibilityLabel={Strings.tabs.profile}>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md="account_circle"
        />
        <NativeTabs.Trigger.Label hidden>{Strings.tabs.profile}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="create"
        hidden
        disabled
        accessibilityLabel={Strings.tabs.create}
        listeners={{
          tabPress: () => router.push('/plans/new'),
        }}>
        <NativeTabs.Trigger.Icon sf={{ default: 'plus.circle', selected: 'plus.circle.fill' }} md="add_circle" />
        <NativeTabs.Trigger.Label hidden>{Strings.tabs.create}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
