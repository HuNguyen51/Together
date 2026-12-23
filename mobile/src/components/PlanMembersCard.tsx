import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, OnPhoto, Radius, Spacing, StatusColors } from '@/constants/theme';
import type { PlanDetail } from '@/types/plan';
import { formatSlots } from '@/utils/formatPlan';

import { Avatar } from './Avatar';

const AVATAR = 52;
/** Buổi còn nhiều chỗ thì chỉ vẽ vài ghế trống, số chính xác đã có ở dòng tiêu đề. */
const MAX_EMPTY_SEATS = 3;

/** Thẻ "đi với ai": số người, số chỗ còn, rồi từng thành viên và ghế còn trống. */
export function PlanMembersCard({ plan, ended }: { plan: PlanDetail; ended: boolean }) {
  const open = !ended && plan.status === 'OPEN';
  const emptySeats = open ? Math.min(MAX_EMPTY_SEATS, Math.max(0, plan.capacity - plan.members.length)) : 0;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        {Strings.planDetail.membersCount(plan.members.length, plan.capacity)}
        {!ended && (
          <>
            {' · '}
            <Text style={{ color: open ? StatusColors.open.color : OnPhoto.textSecondary }}>{formatSlots(plan)}</Text>
          </>
        )}
      </Text>
      {(plan.members.length > 0 || emptySeats > 0) && (
        <View style={styles.people}>
          {plan.members.map((member) => (
            <View key={member.id} style={styles.person}>
              <Avatar name={member.displayName} url={member.avatarUrl} size={AVATAR} />
              <Text style={styles.name} numberOfLines={2}>
                {member.displayName}
              </Text>
            </View>
          ))}
          {Array.from({ length: emptySeats }, (_, index) => (
            <View key={`seat-${index}`} style={styles.person} accessible={false}>
              <View style={styles.seat}>
                <SymbolView name={{ ios: 'person', android: 'person' }} tintColor={OnPhoto.textSecondary} size={20} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: OnPhoto.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: OnPhoto.border,
    padding: Spacing.xl,
    gap: Spacing.lg,
    alignItems: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  people: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  person: {
    width: 76,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  name: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.meta,
    textAlign: 'center',
  },
  seat: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: OnPhoto.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
