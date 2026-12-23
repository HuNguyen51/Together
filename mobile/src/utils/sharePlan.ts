import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { Strings } from '@/constants/strings';
import type { Plan } from '@/types/plan';

import { formatPlanTime } from './formatPlan';

/** Mở bảng chia sẻ của hệ thống với lời rủ và link mở thẳng buổi này. Dùng chung cho Khám phá và Chi tiết. */
export function sharePlan(plan: Pick<Plan, 'id' | 'title' | 'startAt' | 'area'>): void {
  const link = Linking.createURL(`plans/${plan.id}`);
  void Share.share({
    message: Strings.plans.shareMessage(plan.title, formatPlanTime(plan.startAt), plan.area, link),
  });
}
