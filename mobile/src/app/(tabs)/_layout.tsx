import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';

import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { createButtonPlacement } from '@/utils/createButtonPlacement';

/**
 * Thanh tab native của hệ điều hành: iOS 26 tự có hiệu ứng Liquid Glass, Android dùng thanh tab Material.
 * Không tự vẽ thanh tab nữa để luôn khớp giao diện mặc định của từng nền tảng.
 *
 * Nút "+" tạo buổi mới là một tab riêng do UIKit tách thành nút tròn Liquid Glass bên phải thanh tab
 * (cùng hàng, không gộp vào viên thuốc). Tab bị chặn chọn (`disabled`): bấm vào chỉ mở form tạo buổi.
 * Trên iOS cũ và Android, tab này ẩn và màn Khám phá tự vẽ nút glass nổi thay thế.
 */
export default function TabsLayout() {
  return (
    <NativeTabs tintColor={Colors.cream} iconColor={Colors.textMuted}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'safari', selected: 'safari.fill' }} md="explore" />
        <NativeTabs.Trigger.Label>{Strings.tabs.plans}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="my-plans">
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="event" />
        <NativeTabs.Trigger.Label>{Strings.tabs.myPlans}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md="account_circle"
        />
        <NativeTabs.Trigger.Label>{Strings.tabs.profile}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="create"
        hidden={createButtonPlacement === 'floating'}
        disabled
        prominent={createButtonPlacement === 'prominent'}
        role={createButtonPlacement === 'search' ? 'search' : undefined}
        disableAutomaticSearchActivation={createButtonPlacement === 'search'}
        accessibilityLabel={Strings.plans.create}
        listeners={{
          tabPress: () => router.push('/plans/new'),
        }}>
        <NativeTabs.Trigger.Icon sf="plus" md="add" />
        <NativeTabs.Trigger.Label hidden>{Strings.plans.create}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
