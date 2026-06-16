import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppLogo } from '../components/ui/login/AppLogo';
import { TextField } from '../components/form/TextField';
import { PrimaryButton } from '../components/button/PrimaryButton';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/apiClient';
import { bootstrapSession, finishLogin } from '../lib/auth';

/** 로그인 (이메일/비밀번호) + 콜드스타트 세션 복원. */
export default function LoginScreen() {
  const setAccessToken = useAuthStore((s) => s.setAccessToken);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true); // 저장된 세션 확인 중

  // 앱 시작 시: 저장된 refresh 토큰으로 자동 로그인 시도
  useEffect(() => {
    (async () => {
      const ok = await bootstrapSession();
      if (ok) router.replace('/home');
      else setChecking(false);
    })();
  }, []);

  const onLogin = async () => {
    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력해주세요.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await api.signin(email.trim(), password);
      setAccessToken(tokens.accessToken); // getMe 인증용
      const me = await api.getMe();
      await finishLogin(tokens, me.name); // refresh 영속 + 메모리 저장
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <Safe edges={['top', 'bottom']}>
        <Center>
          <ActivityIndicator color="#84CC16" />
        </Center>
      </Safe>
    );
  }

  return (
    <Safe edges={['top', 'bottom']}>
      <Avoider behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Scroll contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <LogoWrap>
            <AppLogo />
          </LogoWrap>

          <TextField
            label="이메일"
            value={email}
            onChangeText={setEmail}
            placeholder="example@money.app"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextField
            label="비밀번호"
            value={password}
            onChangeText={setPassword}
            placeholder="비밀번호"
            secureTextEntry
            autoCapitalize="none"
          />
          {error && <ErrorText>{error}</ErrorText>}

          <ButtonWrap>
            <PrimaryButton label={loading ? '로그인 중…' : '로그인'} onPress={onLogin} disabled={loading} />
          </ButtonWrap>

          <SignupRow>
            <Muted>계정이 없으신가요?</Muted>
            <SignupLink onPress={() => router.push('/signup')}>
              <SignupText>회원가입</SignupText>
            </SignupLink>
          </SignupRow>
        </Scroll>
      </Avoider>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const Center = styled.View`
  flex: 1;
  align-items: center;
  justify-content: center;
`;

const Avoider = styled(KeyboardAvoidingView)`
  flex: 1;
`;

const Scroll = styled.ScrollView`
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const LogoWrap = styled.View`
  align-items: center;
  margin-bottom: ${({ theme }) => theme.spacing.xxxl}px;
`;

const ErrorText = styled.Text`
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.up};
`;

const ButtonWrap = styled.View`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
`;

const SignupRow = styled.View`
  flex-direction: row;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
  margin-top: ${({ theme }) => theme.spacing.xl}px;
`;

const Muted = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const SignupLink = styled.Pressable``;

const SignupText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;
