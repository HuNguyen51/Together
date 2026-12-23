import RNMaskedView from '@react-native-masked-view/masked-view';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import type { ComponentType, ReactElement } from 'react';
import { StyleSheet, Text, TextInput, View, type ViewProps } from 'react-native';

import { Strings } from '@/constants/strings';
import { Colors, FontSize, Gradients, OnPhoto, Radius, Spacing } from '@/constants/theme';

import { GlassSurface } from './GlassSurface';
import { PressableScale } from './PressableScale';

// Kiểu khai báo của masked-view 0.3.2 không khớp kiểu JSX của RN 0.88; ép lại về đúng props dùng.
const MaskedView = RNMaskedView as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

const PHOTO_COVER_HEIGHT = 420;
const EMPTY_COVER_HEIGHT = 300;

type Props = {
  /** Ảnh bìa đang chọn; `null` khi chưa có ảnh (nền danh mục phía sau lộ ra). */
  coverUri: string | null;
  title: string;
  titleMaxLength: number;
  onChangeTitle: (title: string) => void;
  onAddPhoto: () => void;
};

/**
 * Đầu "tấm thiệp" khi tạo / sửa buổi, cùng bố cục với đầu trang chi tiết (M-04): ảnh bìa tan vào nền,
 * tên buổi gõ thẳng bằng chữ to ở chân ảnh. Chưa có ảnh thì có nút thêm ảnh ở giữa.
 */
export function PlanCoverEditor({ coverUri, title, titleMaxLength, onChangeTitle, onAddPhoto }: Props) {
  const hasPhoto = coverUri !== null;
  return (
    <View style={[styles.cover, { minHeight: hasPhoto ? PHOTO_COVER_HEIGHT : EMPTY_COVER_HEIGHT }]}>
      {hasPhoto && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <MaskedView
            style={StyleSheet.absoluteFill}
            maskElement={
              <LinearGradient
                colors={['#000', '#000', 'transparent']}
                locations={[0, 0.5, 0.95]}
                style={StyleSheet.absoluteFill}
              />
            }>
            <Image source={{ uri: coverUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          </MaskedView>
          {/* Tối nhẹ ở đỉnh để tiêu đề sheet và nút Huỷ đọc được trên ảnh sáng. */}
          <LinearGradient colors={Gradients.topScrim.colors} style={styles.topScrim} />
          <LinearGradient
            colors={Gradients.titleScrim.colors}
            locations={Gradients.titleScrim.locations}
            style={StyleSheet.absoluteFill}
          />
        </View>
      )}

      {!hasPhoto && (
        <View style={styles.addWrap} pointerEvents="box-none">
          <PressableScale accessibilityRole="button" onPress={onAddPhoto}>
            <GlassSurface interactive style={styles.addButton}>
              <SymbolView
                name={{ ios: 'photo.badge.plus', android: 'add_photo_alternate' }}
                tintColor={Colors.text}
                size={20}
              />
              <Text style={styles.addText}>{Strings.createPlan.photosAddCover}</Text>
            </GlassSurface>
          </PressableScale>
        </View>
      )}

      <TextInput
        style={styles.title}
        value={title}
        // Dán chữ có xuống dòng thì gộp lại: tên buổi luôn là một dòng dữ liệu, chỉ tự xuống hàng khi dài.
        onChangeText={(text) => onChangeTitle(text.replace(/\s*\n\s*/g, ' '))}
        placeholder={Strings.createPlan.titlePlaceholder}
        placeholderTextColor={OnPhoto.placeholder}
        accessibilityLabel={Strings.createPlan.titleLabel}
        maxLength={titleMaxLength}
        multiline
        scrollEnabled={false}
        submitBehavior="blurAndSubmit"
        returnKeyType="done"
        autoCapitalize="sentences"
        // Gạch đỏ chính tả làm xấu dòng chữ lớn, và máy để tiếng Anh thì gạch cả chữ Việt đúng.
        spellCheck={false}
        selectionColor={Colors.text}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    justifyContent: 'flex-end',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  addWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: Spacing.sm,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 44,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
  },
  addText: {
    color: Colors.text,
    fontSize: FontSize.bodyStrong,
    fontWeight: '700',
  },
  title: {
    color: Colors.text,
    fontSize: FontSize.displayMd,
    lineHeight: FontSize.displayMd + 4,
    fontWeight: '800',
    letterSpacing: -1,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
});
