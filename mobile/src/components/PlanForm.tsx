import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateTimeField } from '@/components/DateTimeField';
import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { PlanCoverEditor } from '@/components/PlanCoverEditor';
import { PlanKindPicker } from '@/components/PlanKindPicker';
import { PlanPhotoPicker } from '@/components/PlanPhotoPicker';
import { PressableScale } from '@/components/PressableScale';
import { SheetHeaderActions } from '@/components/SheetHeaderActions';
import { StatusPill } from '@/components/StatusPill';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, OnPhoto, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import type { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { PlanCategory, PlanKind } from '@/types/plan';
import { getErrorMessage } from '@/utils/errorMessage';

const KINDS: { key: PlanKind; label: string }[] = [
  { key: 'SCHEDULED', label: Strings.createPlan.kindScheduledTitle },
  { key: 'OPEN', label: Strings.createPlan.kindOpenTitle },
];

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
const AREA_MAX = 100;
const ADDRESS_MAX = 200;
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
  /** Bấm Huỷ ở đầu sheet. Màn cha lo hỏi lại nếu còn nội dung chưa lưu. */
  onCancel: () => void;
  /** Báo cho màn cha biết form có thay đổi chưa lưu, để hỏi lại trước khi đóng. */
  onDirtyChange?: (dirty: boolean) => void;
};

/**
 * Form dùng chung cho tạo buổi (M-05) và sửa buổi (F-14), trình bày như đang soạn tấm thiệp mà người xem sẽ thấy ở
 * M-04: ảnh bìa + tên buổi ở đầu, nền hoà theo ảnh, rồi loại bài, thẻ thông tin, danh mục, mô tả.
 * Nút Huỷ và Đăng / Lưu nằm trên header native; nút Đăng chỉ bật khi đủ thông tin bắt buộc, dòng "Còn thiếu"
 * cho biết cần điền gì. Server vẫn kiểm tra lại.
 */
export function PlanForm(props: Props) {
  const { mode, initial, photos, memberCount = 0, submitting, submitError, onSubmit, onCancel, onDirtyChange } = props;
  const insets = useSafeAreaInsets();
  const { theme } = useBackgroundTheme();
  const isEdit = mode === 'edit';
  const [values, setValues] = useState(initial);
  const [pickError, setPickError] = useState(false);
  // Mốc "bây giờ" lúc mở màn, để chặn chọn giờ trong quá khứ. Server vẫn kiểm tra lại lúc lưu.
  const [now] = useState(() => new Date());
  // Thứ tự ảnh lúc mở form, để biết người dùng có thêm / xoá / đổi ảnh bìa không.
  const [initialPhotoKeys] = useState(() => photos.keys.join('\n'));

  // Danh mục lúc mở form đứng đầu hàng, để khi sửa luôn thấy ngay mục đang chọn mà không phải cuộn tìm.
  const categories = [initial.category, ...CATEGORIES.filter((item) => item !== initial.category)];

  const set = <K extends keyof PlanFormValues>(key: K, value: PlanFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const { kind, title, description, category, area, address, startAt, capacity } = values;
  const isScheduled = kind === 'SCHEDULED';
  const minCapacity = Math.max(CAPACITY_MIN, memberCount);
  const startChanged = startAt.getTime() !== initial.startAt.getTime();

  // Độ dài tối đa đã chặn bằng `maxLength`, nên chỉ còn phải kiểm tra ô bắt buộc và giờ hẹn.
  const missing: string[] = [];
  if (title.trim().length === 0) missing.push(Strings.createPlan.titleLabel);
  if (area.trim().length === 0) missing.push(Strings.createPlan.areaLabel);
  if (isScheduled && address.trim().length === 0) missing.push(Strings.createPlan.addressLabel);
  // Khi sửa mà không đụng tới giờ thì không bắt lỗi giờ (buổi còn sửa được nghĩa là giờ vẫn ở tương lai).
  const startInPast = isScheduled && (!isEdit || startChanged) && startAt.getTime() <= now.getTime();

  const photosChanged = photos.keys.join('\n') !== initialPhotoKeys || photos.isUploading || photos.hasFailed;
  // Khi tạo: địa chỉ đã gõ rồi chuyển sang Tìm bạn vẫn tính là có nội dung, để thoát thì được hỏi lại.
  const hiddenAddress = !isEdit && address.trim().length > 0;
  const dirty = formChanged(values, initial) || photosChanged || hiddenAddress;
  // Ảnh lỗi phải được thử lại hoặc xoá trước, để không lưu thiếu ảnh mà người dùng không biết.
  const canSubmit =
    missing.length === 0 &&
    !startInPast &&
    !photos.isUploading &&
    !photos.hasFailed &&
    !submitting &&
    (!isEdit || dirty);

  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);

  // Nút gửi nằm trên header nên lỗi báo bằng hộp thoại: người dùng thấy ngay dù đang cuộn ở đâu.
  useEffect(() => {
    if (submitError == null) return;
    Alert.alert(isEdit ? Strings.editPlan.saveFailed : Strings.createPlan.submitFailed, getErrorMessage(submitError));
  }, [submitError, isEdit]);

  const addPhotos = () => {
    setPickError(false);
    photos.pick().catch(() => setPickError(true));
  };

  const idleLabel = isEdit ? Strings.editPlan.save : Strings.createPlan.submit;
  const busyLabel = isEdit ? Strings.editPlan.saving : Strings.createPlan.submitting;

  let photoNotice: string | null = null;
  if (pickError) photoNotice = Strings.createPlan.photosPickFailed;
  else if (photos.hasFailed) photoNotice = Strings.createPlan.photosFailed;

  return (
    <View style={styles.root}>
      <PhotoBackdrop photoUrl={photos.photos[0]?.uri ?? null} category={category} />
      <SheetHeaderActions
        cancelLabel={Strings.createPlan.cancel}
        onCancel={onCancel}
        confirmLabel={submitting ? busyLabel : idleLabel}
        confirmDisabled={!canSubmit}
        onConfirm={() => onSubmit(values)}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xxxl }}
        // Ảnh bìa phủ cả dưới header trong suốt; bàn phím mở thì iOS tự cuộn tới ô đang nhập.
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <PlanCoverEditor
          coverUri={photos.photos[0]?.uri ?? null}
          title={title}
          titleMaxLength={TITLE_MAX}
          onChangeTitle={(text) => set('title', text)}
          onAddPhoto={addPhotos}
        />

        <View style={styles.body}>
          {photos.photos.length > 0 && (
            <View style={styles.bleed}>
              <PlanPhotoPicker
                photos={photos.photos}
                onAdd={addPhotos}
                onRemove={photos.remove}
                onMakeCover={photos.makeCover}
                onRetry={photos.retry}
              />
            </View>
          )}
          {photos.isUploading && <Text style={styles.note}>{Strings.createPlan.photosUploading}</Text>}
          {photoNotice !== null && <Text style={styles.error}>{photoNotice}</Text>}

          {/* Khi sửa không cho đổi loại (server cũng không cho): chỉ hiện nhãn có khoá, lời giải thích ở cuối trang. */}
          {isEdit ? (
            <StatusPill
              tone="closed"
              label={isScheduled ? Strings.createPlan.kindScheduledTitle : Strings.createPlan.kindOpenTitle}
            />
          ) : (
            <>
              <PlanKindPicker options={KINDS} value={kind} onChange={(next) => set('kind', next)} />
              <Text style={styles.note}>
                {isScheduled ? Strings.createPlan.kindScheduledHint : Strings.createPlan.kindOpenHint}
              </Text>
            </>
          )}

          <View style={styles.card}>
            {isScheduled && (
              <Row icon={{ ios: 'clock.fill', android: 'schedule' }} label={Strings.createPlan.startAtLabel}>
                <DateTimeField value={startAt} minimumDate={now} onChange={(date) => set('startAt', date)} />
                {startInPast && <Text style={styles.rowError}>{Strings.createPlan.startAtPast}</Text>}
              </Row>
            )}
            <Row icon={{ ios: 'map.fill', android: 'map' }} label={Strings.createPlan.areaLabel} divider={isScheduled}>
              <TextInput
                style={styles.input}
                value={area}
                onChangeText={(text) => set('area', text)}
                placeholder={Strings.createPlan.areaPlaceholder}
                placeholderTextColor={OnPhoto.placeholder}
                accessibilityLabel={Strings.createPlan.areaLabel}
                maxLength={AREA_MAX}
                autoCapitalize="words"
                returnKeyType="done"
              />
            </Row>
            {isScheduled && (
              <Row
                icon={{ ios: 'mappin.circle.fill', android: 'location_on' }}
                label={Strings.createPlan.addressLabel}
                divider>
                <TextInput
                  style={styles.input}
                  value={address}
                  onChangeText={(text) => set('address', text)}
                  placeholder={Strings.createPlan.addressPlaceholder}
                  placeholderTextColor={OnPhoto.placeholder}
                  accessibilityLabel={Strings.createPlan.addressLabel}
                  maxLength={ADDRESS_MAX}
                  autoCapitalize="words"
                  returnKeyType="done"
                />
              </Row>
            )}
            <Row
              icon={{ ios: 'person.2.fill', android: 'group' }}
              label={isEdit ? Strings.editPlan.capacityLabel : Strings.createPlan.capacityLabel}
              divider
              trailing={
                <View style={styles.stepper}>
                  <StepButton
                    icon={{ ios: 'minus', android: 'remove' }}
                    label={Strings.createPlan.capacityLess}
                    disabled={capacity <= minCapacity}
                    onPress={() => set('capacity', Math.max(minCapacity, capacity - 1))}
                  />
                  <StepButton
                    icon={{ ios: 'plus', android: 'add' }}
                    label={Strings.createPlan.capacityMore}
                    disabled={capacity >= CAPACITY_MAX}
                    onPress={() => set('capacity', Math.min(CAPACITY_MAX, capacity + 1))}
                  />
                </View>
              }>
              <Text style={styles.value}>{Strings.createPlan.capacityValue(capacity)}</Text>
              {/* Giải thích vì sao nút bớt bị tắt: số chỗ không giảm dưới số người đã tham gia. */}
              {isEdit && memberCount > 0 && (
                <Text style={styles.rowHint}>{Strings.editPlan.joinedCount(memberCount)}</Text>
              )}
            </Row>
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>{Strings.createPlan.categoryLabel}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.bleed}
              contentContainerStyle={styles.chips}>
              {categories.map((item) => {
                const active = item === category;
                return (
                  <PressableScale
                    key={item}
                    // Đang chọn: nền đặc màu nhấn của phông, giống hàng chip ở Khám phá.
                    style={[styles.chip, active && { backgroundColor: theme.tint, borderColor: theme.tint }]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => set('category', item)}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{Strings.categories[item]}</Text>
                  </PressableScale>
                );
              })}
            </ScrollView>
          </View>

          <View style={[styles.card, styles.descriptionCard]}>
            <Text style={styles.label}>{Strings.createPlan.descriptionLabel}</Text>
            <TextInput
              style={[styles.input, styles.description]}
              value={description}
              onChangeText={(text) => set('description', text)}
              placeholder={Strings.createPlan.descriptionPlaceholder}
              placeholderTextColor={OnPhoto.placeholder}
              accessibilityLabel={Strings.createPlan.descriptionLabel}
              maxLength={DESCRIPTION_MAX}
              autoCapitalize="sentences"
              multiline
              scrollEnabled={false}
            />
          </View>

          {missing.length > 0 && <Text style={styles.note}>{Strings.createPlan.missing(missing.join(', '))}</Text>}
          {isEdit && memberCount > 0 && <Text style={styles.note}>{Strings.editPlan.notifyMembers}</Text>}
          {isEdit && <Text style={styles.note}>{Strings.editPlan.kindLocked}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

type SymbolName = SymbolViewProps['name'];

type RowProps = {
  icon: SymbolName;
  label: string;
  /** Vạch ngăn với hàng phía trên. */
  divider?: boolean;
  trailing?: ReactNode;
  children: ReactNode;
};

/** Một hàng trong thẻ thông tin: biểu tượng, nhãn nhỏ, nội dung nhập bên dưới nhãn. */
function Row({ icon, label, divider = false, trailing, children }: RowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <SymbolView name={icon} tintColor={OnPhoto.textSecondary} size={18} />
      </View>
      <View style={[styles.rowMain, divider && styles.rowDivider]}>
        <View style={styles.rowContent}>
          <Text style={styles.label}>{label}</Text>
          {children}
        </View>
        {trailing}
      </View>
    </View>
  );
}

type StepButtonProps = { icon: SymbolName; label: string; disabled: boolean; onPress: () => void };

function StepButton({ icon, label, disabled, onPress }: StepButtonProps) {
  return (
    <PressableScale
      style={[styles.stepButton, disabled && styles.stepButtonDisabled]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}>
      <SymbolView name={icon} tintColor={Colors.text} size={16} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  // Cùng lề và nhịp với trang chi tiết để hai trang nhìn như một tấm thiệp.
  body: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  bleed: {
    marginHorizontal: -Spacing.lg,
  },
  card: {
    backgroundColor: OnPhoto.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: OnPhoto.border,
    paddingHorizontal: Spacing.lg,
  },
  descriptionCard: {
    paddingVertical: Spacing.lg,
    gap: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  rowIcon: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderStrong,
  },
  rowContent: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  label: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.label,
    fontWeight: '600',
  },
  input: {
    alignSelf: 'stretch',
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '500',
    minHeight: 28,
    padding: 0,
  },
  description: {
    minHeight: 72,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
  value: {
    color: Colors.text,
    fontSize: FontSize.input,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  stepper: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: Colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonDisabled: {
    opacity: 0.35,
  },
  section: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  chips: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: OnPhoto.border,
    backgroundColor: OnPhoto.surface,
    paddingHorizontal: Spacing.lg,
  },
  chipText: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '600',
  },
  chipTextActive: {
    color: Colors.onAccent,
    fontWeight: '700',
  },
  note: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.label,
    lineHeight: 18,
    textAlign: 'center',
  },
  error: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
    lineHeight: 18,
    textAlign: 'center',
  },
  rowHint: {
    color: OnPhoto.textSecondary,
    fontSize: FontSize.label,
  },
  rowError: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
  },
});
