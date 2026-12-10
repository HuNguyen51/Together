import { router } from 'expo-router';
import { useState } from 'react';

import { AuthLayout } from '@/components/AuthLayout';
import { TextField } from '@/components/TextField';
import { Strings } from '@/constants/strings';
import { useRegister } from '@/hooks/useRegister';
import { getErrorMessage } from '@/utils/errorMessage';

/** M-02 Đăng ký: username + mật khẩu + tên hiển thị (docs/04-screens.md). */
export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const registerMutation = useRegister();

  // Chỉ kiểm tra "đã điền đủ chưa"; định dạng username, độ dài mật khẩu... do server kiểm tra.
  const canSubmit = username.length > 0 && password.length > 0 && displayName.trim().length > 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    registerMutation.mutate({ username, password, displayName: displayName.trim() });
  };

  return (
    <AuthLayout
      title={Strings.register.title}
      subtitle={Strings.register.subtitle}
      submitLabel={Strings.register.submit}
      onSubmit={handleSubmit}
      canSubmit={canSubmit}
      isSubmitting={registerMutation.isPending}
      errorMessage={registerMutation.isError ? getErrorMessage(registerMutation.error) : null}
      switchLabel={Strings.register.goToLogin}
      onSwitchPress={() => router.replace('/login')}>
      <TextField
        label={Strings.register.usernameLabel}
        placeholder={Strings.register.usernamePlaceholder}
        value={username}
        onChangeText={(value) => setUsername(value.trim())}
        autoComplete="username"
        textContentType="username"
        maxLength={20}
      />
      <TextField
        label={Strings.register.passwordLabel}
        placeholder={Strings.register.passwordPlaceholder}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label={Strings.register.displayNameLabel}
        placeholder={Strings.register.displayNamePlaceholder}
        value={displayName}
        onChangeText={setDisplayName}
        autoCapitalize="words"
        maxLength={50}
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />
    </AuthLayout>
  );
}
