import { Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { GlassContainer } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccentGlass, useAccentGlassContentColor } from '@/components/AccentGlass';
import { Avatar } from '@/components/Avatar';
import { GlassSurface } from '@/components/GlassSurface';
import { PressableScale } from '@/components/PressableScale';
import { EmptyView, ErrorView, LoadingView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';
import { Colors, FontSize, Radius, Spacing, StatusColors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme';
import { isAccessError, useMessages, useSendMessage } from '@/hooks/useMessages';
import { usePlan } from '@/hooks/usePlan';
import type { Message } from '@/types/message';
import { getErrorMessage } from '@/utils/errorMessage';
import { formatMessageTime, MESSAGE_GROUP_GAP_MS } from '@/utils/formatMessage';

/** Giống server (backend/internal/domain/message.go MessageBodyMax). */
const BODY_MAX = 2000;
const AVATAR_SIZE = 28;
/** Cách đáy dưới mốc này (px) thì coi là "đang ở cuối", có tin mới sẽ tự cuộn xuống. */
const NEAR_BOTTOM_PX = 120;
/**
 * iOS: header native trong suốt (iOS 26 tự vẽ Liquid Glass, tin nhắn cuộn bên dưới).
 * Android: header đặc, vì header trong suốt sẽ để chữ tiêu đề đè thẳng lên tin nhắn.
 * Khai báo ở `app/_layout.tsx`; giá trị này phải khớp ở đó.
 */
const HEADER_TRANSPARENT = Platform.OS === 'ios';

/**
 * M-08 Chat của một buổi. Chỉ host + thành viên vào được (R-05).
 * - Tải tin mới mỗi 3 giây khi màn đang được nhìn thấy (`useIsFocused`), dừng khi rời màn.
 * - Danh sách thường (cũ → mới), tự cuộn xuống đáy khi mở màn, khi mình gửi, và khi có tin mới lúc đang ở gần đáy.
 *   Đang kéo lên đọc tin cũ thì giữ nguyên chỗ.
 *   Không dùng `inverted`: list bị lật (scaleY -1) làm hiệu ứng mờ mép (scroll edge effect) của iOS 26,
 *   vốn dành cho mép trên dưới header, bị lật xuống đáy và làm mờ chính các tin mới nhất.
 */
// Chữ gợi ý trên kính: trắng 65% đọc được trên cả phông sáng lẫn tối (textMuted chỉ hợp nền tối).
const PLACEHOLDER_COLOR = 'rgba(255, 255, 255, 0.65)';

export default function ChatScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const isFocused = useIsFocused();
  const { user } = useAuth();
  const planQuery = usePlan(id);
  const messagesQuery = useMessages(id, isFocused);
  const sendMutation = useSendMessage(id);
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  // Nền theo phông nền chọn ở Hồ sơ; nút gửi là kính nhuộm màu nhấn của phông (AccentGlass).
  const { theme } = useBackgroundTheme();
  const sendIconColor = useAccentGlassContentColor('strong');
  const background = <LinearGradient colors={theme.gradient} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />;
  const keyboardVisible = useKeyboardVisible();
  const listRef = useRef<FlatList<Message>>(null);
  const [draft, setDraft] = useState('');
  // Mặc định true để lần tải đầu cuộn thẳng xuống tin mới nhất.
  const nearBottomRef = useRef(true);
  const firstScrollRef = useRef(true);

  const scrollToEnd = useCallback(() => {
    const animated = !firstScrollRef.current;
    firstScrollRef.current = false;
    listRef.current?.scrollToEnd({ animated });
  }, []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    nearBottomRef.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < NEAR_BOTTOM_PX;
  }, []);

  // Nội dung dài thêm (có tin mới) hoặc khung list ngắn lại (bàn phím mở): nếu đang ở cuối thì bám theo đáy.
  const followBottom = useCallback(() => {
    if (nearBottomRef.current) scrollToEnd();
  }, [scrollToEnd]);

  const title = planQuery.data?.title ?? Strings.chat.title;
  const cancelled = planQuery.data?.status === 'CANCELLED';
  const items = useMemo(() => messagesQuery.data?.items ?? [], [messagesQuery.data?.items]);

  const text = draft.trim();
  const tooLong = text.length > BODY_MAX;
  const canSend = text.length > 0 && !tooLong && !sendMutation.isPending;

  const handleSend = () => {
    if (!canSend) return;
    sendMutation.mutate(text, {
      onSuccess: () => {
        setDraft('');
        // Tin của chính mình: luôn cuộn xuống, kể cả khi đang đọc tin cũ.
        nearBottomRef.current = true;
        scrollToEnd();
      },
    });
  };

  const renderItem = useCallback<ListRenderItem<Message>>(
    ({ item, index }) => (
      <MessageBubble
        message={item}
        mine={item.sender.id === user?.id}
        older={items[index - 1]}
        newer={items[index + 1]}
      />
    ),
    [items, user?.id],
  );

  const screenOptions = <Stack.Screen options={{ title }} />;

  if (messagesQuery.isPending) {
    return (
      <View style={styles.centered}>
        {background}
        {screenOptions}
        <LoadingView />
      </View>
    );
  }

  if (messagesQuery.isError && messagesQuery.data === undefined) {
    return (
      <View style={styles.centered}>
        {background}
        {screenOptions}
        {isAccessError(messagesQuery.error) ? (
          <EmptyView title={Strings.chat.noAccessTitle} hint={Strings.chat.noAccessHint} />
        ) : (
          <ErrorView
            message={getErrorMessage(messagesQuery.error)}
            onRetry={() => {
              void messagesQuery.refetch();
            }}
          />
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
      // Header đặc (Android) chiếm chỗ phía trên màn, nên phải trừ chiều cao của nó (docs Expo: Keyboard handling).
      keyboardVerticalOffset={HEADER_TRANSPARENT ? 0 : headerHeight}>
      {background}
      {screenOptions}
      <FlatList
        ref={listRef}
        style={styles.list}
        data={items}
        keyExtractor={(message) => message.id}
        renderItem={renderItem}
        onScroll={handleScroll}
        scrollEventThrottle={64}
        onContentSizeChange={followBottom}
        onLayout={followBottom}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.listContent,
          // Header trong suốt (iOS) nằm đè lên list: chừa chỗ để tin cũ nhất không bị che.
          { paddingTop: (HEADER_TRANSPARENT ? headerHeight : 0) + Spacing.md },
        ]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyView title={Strings.chat.emptyTitle} hint={Strings.chat.emptyHint} hintColor={theme.textSecondary} />
          </View>
        }
      />

      {messagesQuery.isError && <Text style={[styles.banner, { color: theme.textSecondary }]}>{Strings.chat.reconnecting}</Text>}

      <View style={[styles.composer, { paddingBottom: keyboardVisible ? Spacing.sm : insets.bottom + Spacing.sm }]}>
        {cancelled ? (
          <Text style={[styles.closedText, { color: theme.textSecondary }]}>{Strings.chat.closedCancelled}</Text>
        ) : (
          <>
            {(tooLong || sendMutation.isError) && (
              <Text style={styles.error}>
                {tooLong ? Strings.chat.tooLong(BODY_MAX) : getErrorMessage(sendMutation.error)}
              </Text>
            )}
            {/* Thanh soạn tin là lớp nổi ở đáy màn: ô nhập + nút gửi đều là kính, gom trong GlassContainer
                để iOS 26 hoà hai khối như thanh công cụ hệ thống (liquid-glass-rule §2). */}
            <GlassContainer spacing={Spacing.sm} style={styles.composerRow}>
              <GlassSurface style={styles.inputGlass}>
                <TextInput
                  style={styles.input}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={Strings.chat.placeholder}
                  placeholderTextColor={PLACEHOLDER_COLOR}
                  multiline
                  autoCapitalize="sentences"
                  maxLength={BODY_MAX + 100}
                />
              </GlassSurface>
              {/* Nút gửi là nút hành động chính duy nhất của màn: kính nhuộm màu nhấn (AccentGlass), icon máy bay giấy. */}
              <PressableScale
                style={!canSend && styles.sendDisabled}
                onPress={handleSend}
                disabled={!canSend}
                accessibilityRole="button"
                accessibilityLabel={Strings.chat.send}>
                <AccentGlass style={styles.sendButton} strength="strong">
                  <SymbolView
                    name={{ ios: 'paperplane.fill', android: 'send' }}
                    tintColor={sendIconColor}
                    size={18}
                    weight="semibold"
                  />
                </AccentGlass>
              </PressableScale>
            </GlassContainer>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

type BubbleProps = {
  message: Message;
  mine: boolean;
  /** Tin ngay trước (cũ hơn) và ngay sau (mới hơn), để gom nhóm tin liên tiếp của cùng một người. */
  older?: Message;
  newer?: Message;
};

function sameGroup(a: Message | undefined, b: Message): boolean {
  return (
    a !== undefined &&
    a.sender.id === b.sender.id &&
    Math.abs(Date.parse(a.createdAt) - Date.parse(b.createdAt)) < MESSAGE_GROUP_GAP_MS
  );
}

/** Một bong bóng chat. Tên người gửi ở đầu nhóm, avatar + giờ ở cuối nhóm (tin của mình không cần tên, avatar). */
function MessageBubble({ message, mine, older, newer }: BubbleProps) {
  const { theme } = useBackgroundTheme();
  const startsGroup = !sameGroup(older, message);
  const endsGroup = !sameGroup(newer, message);

  return (
    <View style={[styles.messageRow, mine && styles.messageRowMine, startsGroup && styles.groupGap]}>
      {!mine && (
        <View style={styles.avatarSlot}>
          {endsGroup && <Avatar name={message.sender.displayName} url={message.sender.avatarUrl} size={AVATAR_SIZE} />}
        </View>
      )}
      <View style={[styles.bubbleColumn, mine && styles.bubbleColumnMine]}>
        {!mine && startsGroup && <Text style={[styles.senderName, { color: theme.textSecondary }]}>{message.sender.displayName}</Text>}
        <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
          <Text style={[styles.body, mine && styles.bodyMine]}>{message.body}</Text>
        </View>
        {endsGroup && <Text style={[styles.time, { color: theme.textSecondary }]}>{formatMessageTime(message.createdAt)}</Text>}
      </View>
    </View>
  );
}

/** true khi bàn phím đang mở: lúc đó bỏ khoảng an toàn ở đáy (bàn phím đã che vạch home). */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // iOS có sự kiện "will" nên đổi cùng lúc với bàn phím; Android chỉ có "did".
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    marginTop: 3,
  },
  messageRowMine: {
    justifyContent: 'flex-end',
  },
  groupGap: {
    marginTop: Spacing.md,
  },
  avatarSlot: {
    width: AVATAR_SIZE,
    // Giờ nằm dưới bong bóng: nâng avatar lên ngang đáy bong bóng.
    marginBottom: 18,
  },
  bubbleColumn: {
    maxWidth: '78%',
    alignItems: 'flex-start',
    gap: 3,
  },
  bubbleColumnMine: {
    alignItems: 'flex-end',
  },
  senderName: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  bubble: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 2,
  },
  bubbleOther: {
    backgroundColor: Colors.surfaceElevated,
  },
  bubbleMine: {
    backgroundColor: Colors.cream,
  },
  body: {
    color: Colors.text,
    fontSize: FontSize.body,
    lineHeight: 21,
  },
  bodyMine: {
    color: Colors.onCream,
  },
  time: {
    color: Colors.textMuted,
    fontSize: FontSize.caption,
    marginHorizontal: Spacing.sm,
  },
  banner: {
    color: Colors.textSecondary,
    fontSize: FontSize.meta,
    textAlign: 'center',
    paddingVertical: Spacing.xs,
  },
  composer: {
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  inputGlass: {
    flex: 1,
    borderRadius: Radius.lg,
  },
  input: {
    maxHeight: 120,
    color: Colors.text,
    fontSize: FontSize.body,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Spacing.sm + 2,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.35,
  },
  error: {
    color: StatusColors.danger.color,
    fontSize: FontSize.label,
  },
  closedText: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
});
