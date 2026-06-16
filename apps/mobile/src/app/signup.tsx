import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import styled from 'styled-components/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TextField } from '../components/form/TextField';
import { PrimaryButton } from '../components/button/PrimaryButton';
import { api } from '../lib/apiClient';
import { finishLogin } from '../lib/auth';

/** 회원가입 (이메일/비밀번호). 성공 시 자동 로그인. */
export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSignup = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    if (password !== confirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.signup(email.trim(), password, name.trim());
      const tokens = await api.signin(email.trim(), password);
      await finishLogin(tokens, name.trim()); // refresh 영속 + 메모리 저장
      router.replace('/home');
    } catch (e) {
      setError(e instanceof Error ? e.message : '회원가입에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Safe edges={['top', 'bottom']}>
      <TopBar>
        <IconBtn onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#111827" />
        </IconBtn>
      </TopBar>
      <Avoider behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Scroll keyboardShouldPersistTaps="handled">
          <Title>회원가입</Title>
          <Subtitle>머니 그라피와 함께 경제를 배워요</Subtitle>

          <TextField label="이름" value={name} onChangeText={setName} placeholder="이름" maxLength={20} />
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
            placeholder="8자 이상"
            secureTextEntry
            autoCapitalize="none"
          />
          <TextField
            label="비밀번호 확인"
            value={confirm}
            onChangeText={setConfirm}
            placeholder="비밀번호 재입력"
            secureTextEntry
            autoCapitalize="none"
          />
          {error && <ErrorText>{error}</ErrorText>}

          <ButtonWrap>
            <PrimaryButton label={loading ? '가입 중…' : '가입하기'} onPress={onSignup} disabled={loading} />
          </ButtonWrap>
        </Scroll>
      </Avoider>
    </Safe>
  );
}

const Safe = styled(SafeAreaView)`
  flex: 1;
  background-color: ${({ theme }) => theme.colors.bg};
`;

const TopBar = styled.View`
  padding: ${({ theme }) => theme.spacing.sm}px ${({ theme }) => theme.spacing.lg}px;
`;

const IconBtn = styled.Pressable``;

const Avoider = styled(KeyboardAvoidingView)`
  flex: 1;
`;

const Scroll = styled.ScrollView`
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.font.xxl}px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const Subtitle = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  margin-bottom: ${({ theme }) => theme.spacing.xxl}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const ErrorText = styled.Text`
  margin-bottom: ${({ theme }) => theme.spacing.md}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  color: ${({ theme }) => theme.colors.up};
`;

const ButtonWrap = styled.View`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
`;
