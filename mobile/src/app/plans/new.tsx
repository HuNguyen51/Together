import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DateTimeField } from '@/components/DateTimeField';
import { PlanPhotoPicker } from '@/components/PlanPhotoPicker';
import { PressableScale } from '@/components/PressableScale';
import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, Typography } from '@/constants/theme';
import { useCreatePlan } from '@/hooks/useCreatePlan';
import { usePlanPhotos } from '@/hooks/usePlanPhotos';
import type { CreatePlanRequest, PlanCategory, PlanKind } from '@/types/plan';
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

/** Giờ hẹn mặc định: 20:00 tối mai. */
function defaultStartAt(): Date {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return date;
}

type FormErrors = Partial<Record<'title' | 'description' | 'area' | 'address' | 'startAt', string>>;

/**
 * M-05 Tạo bài đăng: chọn loại trước (Có lịch / Tìm bạn), rồi điền thông tin.
 * Có lịch mới hiện địa chỉ + ngày giờ. Đăng xong mở M-04 của bài vừa tạo.
 * Ảnh (F-16, không bắt buộc, tối đa 10) được upload ngay khi chọn; lúc đăng chỉ gửi `imageKeys`.
 */
export default function CreatePlanScreen() {
  const insets = useSafeAreaInsets();
  const createMutation = useCreatePlan();
  const photos = usePlanPhotos();
  const [pickError, setPickError] = useState(false);

  const [kind, setKind] = useState<PlanKind>('SCHEDULED');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PlanCategory>('coffee');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [startAt, setStartAt] = useState(defaultStartAt);
  const [capacity, setCapacity] = useState(2);
  const [showErrors, setShowErrors] = useState(false);

  // Mốc "bây giờ" lúc mở màn, để chặn chọn giờ trong quá khứ. Server vẫn kiểm tra lại lúc đăng.
  const [now] = useState(() => new Date());
  const isScheduled = kind === 'SCHEDULED';

  // Kiểm tra trước ở máy để báo lỗi tiếng Việt theo từng ô; server vẫn kiểm tra lại.
  const errors: FormErrors = {};
  const titleLength = title.trim().length;
  if (titleLength < 1 || titleLength > TITLE_MAX) errors.title = Strings.createPlan.errors.title;
  if (description.trim().length > DESCRIPTION_MAX) errors.description = Strings.createPlan.errors.description;
  if (area.trim().length === 0) errors.area = Strings.createPlan.errors.area;
  if (isScheduled && address.trim().length === 0) errors.address = Strings.createPlan.errors.address;
  if (isScheduled && startAt.getTime() <= now.getTime()) errors.startAt = Strings.createPlan.errors.startAt;
  const isValid = Object.keys(errors).length === 0;

  const handleSubmit = () => {
    if (!isValid) {
      setShowErrors(true);
      return;
    }
    // Ảnh lỗi phải được thử lại hoặc xoá trước, để không đăng thiếu ảnh mà người dùng không biết.
    if (photos.isUploading || photos.hasFailed) return;
    const body: CreatePlanRequest = {
      kind,
      title: title.trim(),
      category,
      area: area.trim(),
      capacity,
    };
    if (description.trim().length > 0) body.description = description.trim();
    if (photos.keys.length > 0) body.imageKeys = photos.keys;
    if (isScheduled) {
      body.address = address.trim();
      body.startAt = startAt.toISOString();
    }
    createMutation.mutate(body, {
      onSuccess: (plan) => {
        // Đóng sheet rồi mở chi tiết bài vừa tạo.
        router.back();
        router.push({ pathname: '/plans/[id]', params: { id: plan.id } });
      },
    });
  };

  const fieldError = (key: keyof FormErrors) =>
    showErrors && errors[key] !== undefined ? <Text style={styles.fieldError}>{errors[key]}</Text> : null;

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

        {/* Loại bài: hai thẻ chọn. Không dùng segmented native vì mỗi lựa chọn cần thêm dòng giải thích. */}
        <View style={styles.section}>
          <Text style={styles.label}>{Strings.createPlan.kindLabel}</Text>
          <View style={styles.kindRow}>
            <KindOption
              selected={isScheduled}
              icon={{ ios: 'calendar', android: 'event' }}
              title={Strings.createPlan.kindScheduledTitle}
              hint={Strings.createPlan.kindScheduledHint}
              onPress={() => setKind('SCHEDULED')}
            />
            <KindOption
              selected={!isScheduled}
              icon={{ ios: 'person.2', android: 'group' }}
              title={Strings.createPlan.kindOpenTitle}
              hint={Strings.createPlan.kindOpenHint}
              onPress={() => setKind('OPEN')}
            />
          </View>
        </View>

        <View style={styles.section}>
          <TextField
            label={Strings.createPlan.titleLabel}
            placeholder={Strings.createPlan.titlePlaceholder}
            value={title}
            onChangeText={setTitle}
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
            onChangeText={setDescription}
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
                  onPress={() => setCategory(item)}>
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
            onChangeText={setArea}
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
                onChangeText={setAddress}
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
                onChange={setStartAt}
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
              disabled={capacity <= CAPACITY_MIN}
              onPress={() => setCapacity((n) => Math.max(CAPACITY_MIN, n - 1))}
            />
            <Text style={styles.stepperValue}>{Strings.createPlan.capacityValue(capacity)}</Text>
            <StepButton
              icon={{ ios: 'plus', android: 'add' }}
              disabled={capacity >= CAPACITY_MAX}
              onPress={() => setCapacity((n) => Math.min(CAPACITY_MAX, n + 1))}
            />
          </View>
        </View>

        {photos.hasFailed && <Text style={styles.submitError}>{Strings.createPlan.photosFailed}</Text>}
        {createMutation.isError && <Text style={styles.submitError}>{getErrorMessage(createMutation.error)}</Text>}

        <PrimaryButton
          label={photos.isUploading ? Strings.createPlan.photosUploading : Strings.createPlan.submit}
          onPress={handleSubmit}
          disabled={(showErrors && !isValid) || photos.isUploading || photos.hasFailed}
          loading={createMutation.isPending}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type SymbolName = SymbolViewProps['name'];

function KindOption(props: {
  selected: boolean;
  icon: SymbolName;
  title: string;
  hint: string;
  onPress: () => void;
}) {
  const { selected, icon, title, hint, onPress } = props;
  return (
    <PressableScale
      style={[styles.kindCard, selected && styles.kindCardActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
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
    color: Colors.danger,
    fontSize: FontSize.meta,
  },
  submitError: {
    color: Colors.danger,
    fontSize: FontSize.label,
    textAlign: 'center',
  },
});
