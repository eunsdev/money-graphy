import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import styled from 'styled-components/native';

interface Props {
  /** 기초자산 심볼 (예: BTC) */
  symbol: string;
  size?: number;
}

const FALLBACK_COLORS = [
  '#F7931A',
  '#627EEA',
  '#23292F',
  '#C2A633',
  '#14F195',
  '#E84142',
  '#2775CA',
  '#8247E5',
  '#0033AD',
  '#345D9D',
];

function colorFor(symbol: string): string {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) h = (h * 31 + symbol.charCodeAt(i)) >>> 0;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
}

/** 코인 아이콘 (CoinCap CDN). 없거나 로드 실패 시 글자 폴백. */
export function CoinIcon({ symbol, size = 44 }: Props) {
  const [failed, setFailed] = useState(false);
  const uri = `https://assets.coincap.io/assets/icons/${symbol.toLowerCase()}@2x.png`;

  // 심볼이 바뀌면 다시 시도
  useEffect(() => setFailed(false), [symbol]);

  if (failed) {
    return (
      <Fallback style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colorFor(symbol) }}>
        <Letter style={{ fontSize: size * 0.42 }}>{symbol.charAt(0)}</Letter>
      </Fallback>
    );
  }

  return (
    <Img
      source={{ uri }}
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  );
}

const Img = styled(Image)`
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const Fallback = styled.View`
  align-items: center;
  justify-content: center;
`;

const Letter = styled.Text`
  color: ${({ theme }) => theme.colors.white};
  font-weight: ${({ theme }) => theme.weight.bold};
`;
