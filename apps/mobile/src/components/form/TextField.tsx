import { TextInputProps } from 'react-native';
import styled from 'styled-components/native';

interface Props extends TextInputProps {
  label: string;
}

/** 라벨 + 입력 폼 필드. */
export function TextField({ label, ...rest }: Props) {
  return (
    <Wrap>
      <Label>{label}</Label>
      <Input placeholderTextColor="#9CA3AF" {...rest} />
    </Wrap>
  );
}

const Wrap = styled.View`
  margin-bottom: ${({ theme }) => theme.spacing.lg}px;
`;

const Label = styled.Text`
  margin-bottom: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.textSub};
`;

const Input = styled.TextInput`
  height: 52px;
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.md}px;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
  font-size: ${({ theme }) => theme.font.md}px;
  color: ${({ theme }) => theme.colors.text};
  background-color: ${({ theme }) => theme.colors.bg};
`;
