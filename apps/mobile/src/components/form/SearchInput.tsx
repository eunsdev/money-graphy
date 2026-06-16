import styled from 'styled-components/native';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

/** 밑줄 스타일 검색 입력 (거래소 코인 검색). */
export function SearchInput({ value, onChangeText, placeholder }: Props) {
  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#84CC16"
      autoCapitalize="none"
      autoCorrect={false}
    />
  );
}

const Input = styled.TextInput`
  padding: ${({ theme }) => theme.spacing.sm}px 0;
  font-size: ${({ theme }) => theme.font.md}px;
  color: ${({ theme }) => theme.colors.text};
  border-bottom-width: 2px;
  border-bottom-color: ${({ theme }) => theme.colors.brand};
`;
