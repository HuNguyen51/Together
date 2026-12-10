import { router } from 'expo-router';
import { useState } from 'react';

import { AuthLayout } from '@/components/AuthLayout';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { useLogin } from '@/hooks/useLogin';
import { getErrorMessage } from '@/utils/errorMessage';

/** M-01 Đăng nhập. Thành công thì layout gốc tự chuyển vào màn danh sách. */
export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const loginMutation = useLogin();

  // Chỉ kiểm tra "đã điền chưa" để bật nút; đúng sai do server quyết định.
  const canSubmit = username.length > 0 && password.length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    loginMutation.mutate({ username, password });
  };

  return (
    <AuthLayout
      title={Strings.login.title}
      subtitle={Strings.login.subtitle}
      submitLabel={Strings.login.submit}
      onSubmit={handleSubmit}
      canSubmit={canSubmit}
      isSubmitting={loginMutation.isPending}
      errorMessage={loginMutation.isError ? getErrorMessage(loginMutation.error) : null}
      switchLabel={Strings.login.goToRegister}
      onSwitchPress={() => router.replace('/register')}>
      <TextField
        label={Strings.login.usernameLabel}
        placeholder={Strings.login.usernamePlaceholder}
        value={username}
        onChangeText={(value) => setUsername(value.trim())}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
      />
      <TextField
        label={Strings.login.passwordLabel}
        placeholder={Strings.login.passwordPlaceholder}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />
    </AuthLayout>
  );
}
