import type { PlanKind } from '@/types/plan';

export type PlanKindPickerProps = {
  options: { key: PlanKind; label: string }[];
  value: PlanKind;
  onChange: (kind: PlanKind) => void;
};
