import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ErrorView } from '@/components/StateViews';
import { Strings } from '@/constants/strings';

import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';

// Giữ màn splash cho tới khi đọc xong token đã lưu, tránh nháy màn đăng nhập.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    // staleTime: dữ liệu tải trong 30 giây gần nhất coi là còn mới, mở lại màn không phải chờ mạng.
    // Sau khi gửi / duyệt yêu cầu, các hook vẫn invalidate nên dữ liệu liên quan luôn được tải lại ngay.
    queries: { retry: 1, staleTime: 30_000 },
  },
});

/** Chọn nhóm màn hình theo trạng thái đăng nhập. Chưa có token thì chỉ vào được (auth). */
function RootNavigator() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== 'loading') {
      SplashScreen.hideAsync();
    }
  }, [status]);

  if (status === 'loading') return null;

  const isSignedIn = status === 'signedIn';
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        {/* M-04: header native trong suốt, chỉ có nút quay lại (iOS 26 tự vẽ Liquid Glass). */}
        <Stack.Screen
          name="plans/[id]/index"
          options={{
            headerShown: true,
            headerTransparent: true,
            title: '',
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: Colors.text,
          }}
        />
        {/* Lời nhắn khi xin tham gia: sheet native, vuốt xuống để đóng.
            Không dùng header native: trong formSheet header nằm đè lên nội dung và che ô nhập,
            nên tiêu đề được vẽ ngay trong màn (join.tsx). */}
        <Stack.Screen
          name="plans/[id]/join"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.6, 0.95],
            sheetGrabberVisible: true,
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        />
        {/* M-07: header native tiêu đề lớn (iOS 26 tự vẽ Liquid Glass khi cuộn). */}
        <Stack.Screen
          name="plans/[id]/requests"
          options={{
            headerShown: true,
            headerLargeTitle: true,
            headerTransparent: true,
            title: Strings.requests.title,
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: Colors.text,
            headerLargeTitleStyle: { color: Colors.text },
            headerTitleStyle: { color: Colors.text },
          }}
        />
        {/* M-14: như M-07 nhưng cho mọi buổi mình tạo. Android dùng header đặc để không đè lên danh sách. */}
        <Stack.Screen
          name="join-requests"
          options={{
            headerShown: true,
            headerLargeTitle: true,
            headerTransparent: Platform.OS === 'ios',
            title: Strings.requests.title,
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: Colors.text,
            headerLargeTitleStyle: { color: Colors.text },
            headerTitleStyle: { color: Colors.text },
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
          }}
        />
        {/* M-08 Chat: header native. iOS trong suốt (iOS 26 tự vẽ Liquid Glass, tin nhắn cuộn bên dưới);
            Android header đặc để tiêu đề không đè lên tin nhắn. Tiêu đề = tên buổi, đặt trong màn (chat.tsx). */}
        <Stack.Screen
          name="plans/[id]/chat"
          options={{
            headerShown: true,
            headerTransparent: Platform.OS === 'ios',
            // iOS 26 tự làm mờ mép trên (scroll edge effect); thêm headerBlurEffect sẽ chồng hai lớp mờ.
            // Chỉ iOS cũ (không có Liquid Glass) mới cần nền mờ cho header trong suốt.
            headerBlurEffect: isLiquidGlassAvailable() ? undefined : 'systemChromeMaterialDark',
            title: Strings.chat.title,
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: Colors.text,
            headerTitleStyle: { color: Colors.text },
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
          }}
        />
        {/* Huỷ buổi (F-14): sheet native như sheet xin tham gia; vuốt xuống = giữ lại buổi. */}
        <Stack.Screen
          name="plans/[id]/cancel"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.75, 0.95],
            sheetGrabberVisible: true,
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        />
        {/* Sửa buổi (F-14): sheet native giống M-05. Còn thay đổi chưa lưu thì edit.tsx hỏi lại trước khi đóng. */}
        <Stack.Screen
          name="plans/[id]/edit"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: Strings.editPlan.title,
            headerTintColor: Colors.text,
            // iOS: header trong suốt để ảnh bìa phủ tới mép trên sheet.
            headerTransparent: Platform.OS === 'ios',
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
            headerTitleStyle: { color: Colors.text },
          }}
        />
        {/* Tài khoản & cài đặt: mở khi bấm avatar ở tab Hồ sơ. Header native chỉ có nút quay lại
            (iOS trong suốt, iOS 26 tự vẽ Liquid Glass; Android header đặc để không đè nội dung). */}
        <Stack.Screen
          name="account"
          options={{
            headerShown: true,
            headerTransparent: Platform.OS === 'ios',
            title: '',
            headerBackButtonDisplayMode: 'minimal',
            headerTintColor: Colors.text,
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
          }}
        />
        {/* M-13 Sửa hồ sơ (F-04): sheet native. Còn thay đổi chưa lưu thì edit-profile.tsx hỏi lại trước khi đóng. */}
        <Stack.Screen
          name="edit-profile"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: Strings.editProfile.title,
            headerTintColor: Colors.text,
            headerTransparent: Platform.OS === 'ios',
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
            headerTitleStyle: { color: Colors.text },
          }}
        />
        {/* M-05: sheet native, vuốt xuống để đóng. */}
        <Stack.Screen
          name="plans/new"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: Strings.createPlan.title,
            headerTintColor: Colors.text,
            // iOS: header trong suốt để ảnh bìa phủ tới mép trên sheet.
            headerTransparent: Platform.OS === 'ios',
            headerStyle: Platform.OS === 'ios' ? undefined : { backgroundColor: Colors.background },
            headerTitleStyle: { color: Colors.text },
          }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    // Bắt buộc bọc ngoài cùng để cử chỉ vuốt (SwipeActionRow) hoạt động.
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Lưới an toàn: nếu một màn hình ném lỗi khi vẽ (dữ liệu lạ từ server...), hiện màn lỗi có nút Thử lại
 * thay vì làm sập cả app. expo-router tự dùng hàm này cho mọi route bên dưới.
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.errorRoot}>
      <ErrorView
        title={Strings.states.crashTitle}
        message={Strings.errors.unknown}
        onRetry={() => {
          void retry();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  errorRoot: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
