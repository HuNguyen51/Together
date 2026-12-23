import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateTimeField } from '@/components/DateTimeField';
import { PlanPhotoPicker } from '@/components/PlanPhotoPicker';
import { PressableScale } from '@/components/PressableScale';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors, Typography } from '@/constants/theme';
import type { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { PlanCategory, PlanKind } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';

const CATEGORIES: PlanCategory[] = [
  'coffee',
  'food',
  'drink',
  'movie',
  'walk',
  'sport',
  'music',
  'game',
  'travel',
  'study',
  'other',
];

// Giới hạn giống server (backend/internal/usecase/plan.go).
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 1000;
const CAPACITY_MIN = 1;
const CAPACITY_MAX = 20;

/** Giá trị của form tạo / sửa buổi. Chuỗi chưa cắt khoảng trắng; `startAt` chỉ có nghĩa khi `kind = SCHEDULED`. */
export type PlanFormValues = {
  kind: PlanKind;
  title: string;
  description: string;
  category: PlanCategory;
  area: string;
  address: string;
  startAt: Date;
  capacity: number;
};

/** Giờ hẹn mặc định: 20:00 tối mai. */
export function defaultStartAt(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return date;
}

/** Hai bộ giá trị có khác nhau theo cách server thấy không (so sau khi cắt khoảng trắng). */
export function formChanged(a: PlanFormValues, b: PlanFormValues): boolean {
  const scheduled = a.kind === 'SCHEDULED';
  return (
    a.title.trim() !== b.title.trim() ||
    a.description.trim() !== b.description.trim() ||
    a.category !== b.category ||
    a.area.trim() !== b.area.trim() ||
    a.capacity !== b.capacity ||
    (scheduled && (a.address.trim() !== b.address.trim() || a.startAt.getTime() !== b.startAt.getTime()))
  );
}

type FormErrors = Partial<Record<'title' | 'description' | 'area' | 'address' | 'startAt', string>>;

type Props = {
  /** `create`: M-05 Tạo buổi. `edit`: host sửa buổi (F-14): không đổi loại, chỉ lưu khi có thay đổi. */
  mode: 'create' | 'edit';
  initial: PlanFormValues;
  photos: ReturnType<typeof usePlanPhotos>;
  /** Số thành viên đã duyệt (khi sửa): số chỗ không giảm dưới số này, và đổi giờ/địa điểm sẽ báo vào chat. */
  memberCount?: number;
  submitting: boolean;
  submitError: unknown;
  onSubmit: (values: PlanFormValues) => void;
  /** Báo cho màn cha biết form có thay đổi chưa lưu, để hỏi lại trước khi đóng. */
  onDirtyChange?: (dirty: boolean) => void;
};

/**
 * Form dùng chung cho tạo buổi (M-05) và sửa buổi (F-14): ảnh, loại bài, tiêu đề, mô tả, danh mục,
 * khu vực, địa chỉ + ngày giờ (chỉ khi Có lịch), số người. Kiểm tra trước ở máy để báo lỗi tiếng Việt
 * theo từng ô; server vẫn kiểm tra lại. Nội dung form nên không dùng glass (liquid-glass-rule §1.2).
 */
export function PlanForm({ mode, initial, photos, memberCount = 0, submitting, submitError, onSubmit, onDirtyChange }: Props) {
  const insets = useSafeAreaInsets();
  const isEdit = mode === 'edit';
  const [values, setValues] = useState(initial);
  const [showErrors, setShowErrors] = useState(false);
  const [pickError, setPickError] = useState(false);
  // Mốc "bây giờ" lúc mở màn, để chặn chọn giờ trong quá khứ. Server vẫn kiểm tra lại lúc lưu.
  const [now] = useState(() => new Date());
  // Thứ tự ảnh lúc mở form, để biết người dùng có thêm / xoá / đổi ảnh bìa không.
  const [initialPhotoKeys] = useState(() => photos.keys.join('\n'));

  const set = <K extends keyof PlanFormValues>(key: K, value: PlanFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const { kind, title, description, category, area, address, startAt, capacity } = values;
  const isScheduled = kind === 'SCHEDULED';
  const minCapacity = Math.max(CAPACITY_MIN, memberCount);
  const startChanged = startAt.getTime() !== initial.startAt.getTime();

  const errors: FormErrors = {};
  const titleLength = title.trim().length;
  if (titleLength < 1 || titleLength > TITLE_MAX) errors.title = Strings.createPlan.errors.title;
  if (description.trim().length > DESCRIPTION_MAX) errors.description = Strings.createPlan.errors.description;
  if (area.trim().length === 0) errors.area = Strings.createPlan.errors.area;
  if (isScheduled && address.trim().length === 0) errors.address = Strings.createPlan.errors.address;
  // Khi sửa mà không đụng tới giờ thì không bắt lỗi giờ (buổi còn sửa được nghĩa là giờ vẫn ở tương lai).
  if (isScheduled && (!isEdit || startChanged) && startAt.getTime() <= now.getTime()) {
    errors.startAt = Strings.createPlan.errors.startAt;
  }
  const isValid = Object.keys(errors).length === 0;

  const photosChanged = photos.keys.join('\n') !== initialPhotoKeys || photos.isUploading || photos.hasFailed;
  const dirty = formChanged(values, initial) || photosChanged;

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  const handleSubmit = () => {
    if (!isValid) {
      setShowErrors(true);
      return;
    }
    // Ảnh lỗi phải được thử lại hoặc xoá trước, để không lưu thiếu ảnh mà người dùng không biết.
    if (photos.isUploading || photos.hasFailed) return;
    if (isEdit && !dirty) return;
    onSubmit(values);
  };

  const fieldError = (key: keyof FormErrors) =>
    showErrors && errors[key] !== undefined ? <Text style={styles.fieldError}>{errors[key]}</Text> : null;

  const submitLabel = photos.isUploading
    ? Strings.createPlan.photosUploading
    : isEdit
      ? dirty
        ? Strings.editPlan.save
        : Strings.editPlan.noChanges
      : Strings.createPlan.submit;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <PlanPhotoPicker
          photos={photos.photos}
          onAdd={() => {
            setPickError(false);
            photos.pick().catch(() => setPickError(true));
          }}
          onRemove={photos.remove}
          onMakeCover={photos.makeCover}
          onRetry={photos.retry}
        />
        {pickError && <Text style={styles.fieldError}>{Strings.createPlan.photosPickFailed}</Text>}

        {/* Loại bài: hai thẻ chọn. Không dùng segmented native vì mỗi lựa chọn cần thêm dòng giải thích.
            Khi sửa chỉ hiện loại hiện tại: đổi loại là đổi hẳn bài đăng, server cũng không cho. */}
        <View style={styles.section}>
          <Text style={styles.label}>{Strings.createPlan.kindLabel}</Text>
          <View style={styles.kindRow}>
            {(!isEdit || isScheduled) && (
              <KindOption
                selected={isScheduled}
                locked={isEdit}
                icon={{ ios: 'calendar', android: 'event' }}
                title={Strings.createPlan.kindScheduledTitle}
                hint={Strings.createPlan.kindScheduledHint}
                onPress={() => set('kind', 'SCHEDULED')}
              />
            )}
            {(!isEdit || !isScheduled) && (
              <KindOption
                selected={!isScheduled}
                locked={isEdit}
                icon={{ ios: 'person.2', android: 'group' }}
                title={Strings.createPlan.kindOpenTitle}
                hint={Strings.createPlan.kindOpenHint}
                onPress={() => set('kind', 'OPEN')}
              />
            )}
          </View>
          {isEdit && <Text style={styles.hint}>{Strings.editPlan.kindLocked}</Text>}
        </View>

        <View style={styles.section}>
          <TextField
            label={Strings.createPlan.titleLabel}
            placeholder={Strings.createPlan.titlePlaceholder}
            value={title}
            onChangeText={(text) => set('title', text)}
            maxLength={TITLE_MAX}
            autoCapitalize="sentences"
            autoCorrect
          />
          {fieldError('title')}
        </View>

        <View style={styles.section}>
          <TextField
            label={Strings.createPlan.descriptionLabel}
            placeholder={Strings.createPlan.descriptionPlaceholder}
            value={description}
            onChangeText={(text) => set('description', text)}
            maxLength={DESCRIPTION_MAX}
            autoCapitalize="sentences"
            autoCorrect
            multiline
          />
          {fieldError('description')}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{Strings.createPlan.categoryLabel}</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((item) => {
              const active = item === category;
              return (
                <PressableScale
                  key={item}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => set('category', item)}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{Strings.categories[item]}</Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <TextField
            label={Strings.createPlan.areaLabel}
            placeholder={Strings.createPlan.areaPlaceholder}
            value={area}
            onChangeText={(text) => set('area', text)}
            maxLength={100}
            autoCapitalize="words"
          />
          {fieldError('area')}
        </View>

        {isScheduled && (
          <>
            <View style={styles.section}>
              <TextField
                label={Strings.createPlan.addressLabel}
                placeholder={Strings.createPlan.addressPlaceholder}
                value={address}
                onChangeText={(text) => set('address', text)}
                maxLength={200}
                autoCapitalize="words"
              />
              {fieldError('address')}
            </View>
            <View style={styles.section}>
              <DateTimeField
                label={Strings.createPlan.startAtLabel}
                value={startAt}
                minimumDate={now}
                onChange={(date) => set('startAt', date)}
              />
              {fieldError('startAt')}
            </View>
          </>
        )}

        <View style={styles.section}>
          <Text style={styles.label}>{Strings.createPlan.capacityLabel}</Text>
          <View style={styles.stepper}>
            <StepButton
              icon={{ ios: 'minus', android: 'remove' }}
              disabled={capacity <= minCapacity}
              onPress={() => set('capacity', Math.max(minCapacity, capacity - 1))}
            />
            <Text style={styles.stepperValue}>{Strings.createPlan.capacityValue(capacity)}</Text>
            <StepButton
              icon={{ ios: 'plus', android: 'add' }}
              disabled={capacity >= CAPACITY_MAX}
              onPress={() => set('capacity', Math.min(CAPACITY_MAX, capacity + 1))}
            />
          </View>
          {isEdit && memberCount > 0 && <Text style={styles.hint}>{Strings.editPlan.capacityMin(memberCount)}</Text>}
        </View>

        {isEdit && memberCount > 0 && <Text style={styles.notice}>{Strings.editPlan.notifyMembers}</Text>}
        {photos.hasFailed && <Text style={styles.submitError}>{Strings.createPlan.photosFailed}</Text>}
        {submitError != null && <Text style={styles.submitError}>{getErrorMessage(submitError)}</Text>}

        <PrimaryButton
          label={submitLabel}
          onPress={handleSubmit}
          disabled={(showErrors && !isValid) || photos.isUploading || photos.hasFailed || (isEdit && !dirty)}
          loading={submitting}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type SymbolName = SymbolViewProps['name'];

function KindOption(props: {
  selected: boolean;
  /** Khi sửa: chỉ hiển thị, không bấm được. */
  locked?: boolean;
  icon: SymbolName;
  title: string;
  hint: string;
  onPress: () => void;
}) {
  const { selected, locked = false, icon, title, hint, onPress } = props;
  return (
    <PressableScale
      style={[styles.kindCard, selected && styles.kindCardActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: locked }}
      disabled={locked}
      onPress={onPress}>
      <SymbolView
        name={icon}
        tintColor={selected ? Colors.onCream : Colors.textSecondary}
        size={20}
      />
      <Text style={[styles.kindTitle, selected && styles.kindTitleActive]}>{title}</Text>
      <Text style={[styles.kindHint, selected && styles.kindHintActive]}>{hint}</Text>
    </PressableScale>
  );
}


function StepButton({ icon, disabled, onPress }: { icon: SymbolName; disabled: boolean; onPress: () => void }) {
  return (
    <PressableScale style={[styles.stepButton, disabled && styles.stepButtonDisabled]} disabled={disabled} onPress={onPress}>
      <SymbolView name={icon} tintColor={Colors.text} size={18} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  hint: {
    color: Colors.textMuted,
    fontSize: FontSize.meta,
    lineHeight: 17,
  },
  notice: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    lineHeight: 18,
    textAlign: 'center',
  },
  section: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.eyebrow,
  },
  kindRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  kindCard: {
    flex: 1,
    gap: Spacing.xs + 2,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  kindCardActive: {
    backgroundColor: Colors.cream,
    borderColor: Colors.cream,
  },
  kindTitle: {
    color: Colors.text,
    fontSize: FontSize.button,
    fontWeight: '800',
  },
  kindTitleActive: {
    color: Colors.onCream,
  },
  kindHint: {
    color: Colors.textMuted,
    fontSize: FontSize.meta,
    lineHeight: 16,
  },
  kindHintActive: {
    color: Colors.onCream,
    opacity: 0.7,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
  },
  chipActive: {
    backgroundColor: Colors.cream,
    borderColor: Colors.cream,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.onCream,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing.sm,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    opacity: 0.35,
  },
  stepperValue: {
    color: Colors.text,
    fontSize: FontSize.headline,
    fontWeight: '800',
  },
  fieldError: {
    color: StatusColors.danger.color,
    fontSize: FontSize.meta,
  },
  submitError: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
    textAlign: 'center',
  },
});
