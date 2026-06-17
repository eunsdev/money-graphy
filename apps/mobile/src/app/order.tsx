import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import styled from 'styled-components/native';
import { useToast } from '../components/Toast/ToastProvider';
import { useMarketData } from '../components/MarketDataProvider';
import { usePlaceOrder, useHoldings, useWallet } from '../hooks/useTrading';
import { baseAsset } from '../lib/binance';
import { formatKrw, formatQuantity, formatPriceKrw } from '../lib/format';

type Mode = 'MARKET' | 'LIMIT';

/** 매수/매도 주문 — 네이티브 formSheet 로 표시 (_layout 에서 presentation 설정). */
export default function OrderScreen() {
  const { symbol, side, test } = useLocalSearchParams<{
    symbol: string;
    side: 'BUY' | 'SELL';
    test?: string;
  }>();
  const fullSymbol = symbol ?? '';
  const isBuy = side !== 'SELL';
  const testMode = test === '1';

  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { priceKrw: priceKrwOf } = useMarketData();
  const priceKrw = priceKrwOf(fullSymbol);
  const placeOrder = usePlaceOrder();
  const { data: wallet } = useWallet();
  const { data: holdings } = useHoldings();

  const [mode, setMode] = useState<Mode>('MARKET');
  const [qty, setQty] = useState('');
  const [limit, setLimit] = useState('');

  // 지정가로 전환 시 현재가를 기본값으로 채운다.
  useEffect(() => {
    if (mode === 'LIMIT' && !limit && priceKrw != null) {
      setLimit(String(Math.round(priceKrw)));
    }
  }, [mode, limit, priceKrw]);

  const base = baseAsset(fullSymbol);
  const quantity = Number(qty);
  const limitKrw = Number(limit);
  const isLimit = mode === 'LIMIT';
  const validQty = Number.isFinite(quantity) && quantity > 0;
  const validLimit = !isLimit || (Number.isFinite(limitKrw) && limitKrw > 0);
  // 체결 기준가: 지정가면 입력값, 시장가면 현재가.
  const refPrice = isLimit ? limitKrw : priceKrw ?? 0;
  const total = validQty && refPrice ? refPrice * quantity : 0;
  const balance = wallet?.balanceKrw ?? 0;
  const holdingQty = holdings?.find((h) => h.symbol === fullSymbol)?.quantity ?? 0;

  const exceeds = isBuy ? total > balance : quantity > holdingQty;
  const canSubmit = testMode
    ? validQty
    : validQty && validLimit && !exceeds && !placeOrder.isPending;

  const setPercent = (pct: number) => {
    if (isBuy) {
      if (!refPrice) return;
      setQty(formatQuantity((balance * pct) / 100 / refPrice));
    } else {
      setQty(formatQuantity((holdingQty * pct) / 100));
    }
  };

  const onSubmit = () => {
    if (testMode) {
      router.back();
      toast(`연습 매수 완료! ${base} ${formatQuantity(quantity)} · 실제 체결은 안 돼요 🎉`, 'success');
      return;
    }
    placeOrder.mutate(
      {
        symbol: fullSymbol,
        side: isBuy ? 'BUY' : 'SELL',
        quantity,
        type: mode,
        limitPriceKrw: isLimit ? limitKrw : undefined,
      },
      {
        onSuccess: (res) => {
          router.back();
          if (res.order.status === 'PENDING') {
            toast(`지정가 주문 등록 ⏳ 시세가 ${formatKrw(limitKrw)}에 닿으면 자동 체결돼요`, 'info');
          } else {
            toast(
              `${base} ${isBuy ? '매수' : '매도'} 완료 · ${formatKrw(res.order.amountKrw ?? total)}`,
              'success',
            );
          }
        },
        onError: (e) => toast(e instanceof Error ? e.message : '주문에 실패했습니다.', 'error'),
      },
    );
  };

  return (
    <Container style={{ paddingBottom: insets.bottom + 12 }}>
      <Header>
        <Title>{base}</Title>
        <SideTag $buy={isBuy}>
          <SideTagText $buy={isBuy}>
            {testMode ? '연습 매수' : isBuy ? '매수' : '매도'}
          </SideTagText>
        </SideTag>
      </Header>
      <SubPrice>현재가 {priceKrw != null ? formatPriceKrw(priceKrw) : '-'}</SubPrice>

      {!testMode && (
        <Segment>
          {(['MARKET', 'LIMIT'] as Mode[]).map((m) => (
            <Seg key={m} $active={mode === m} onPress={() => setMode(m)}>
              <SegText $active={mode === m}>{m === 'MARKET' ? '시장가' : '지정가'}</SegText>
            </Seg>
          ))}
        </Segment>
      )}

      {isLimit && (
        <>
          <FieldLabel>지정가 (원)</FieldLabel>
          <AmountBox $focus={validLimit && limitKrw > 0}>
            <AmountInput
              value={limit}
              onChangeText={setLimit}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor="#D1D5DB"
              textAlign="right"
              $small
            />
            <Unit>원</Unit>
          </AmountBox>
        </>
      )}

      <FieldLabel>수량 ({base})</FieldLabel>
      <AmountBox $focus={validQty}>
        <AmountInput
          value={qty}
          onChangeText={setQty}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor="#D1D5DB"
          autoFocus={!isLimit}
          textAlign="right"
        />
        <Unit>{base}</Unit>
      </AmountBox>

      <Chips>
        {[25, 50, 75, 100].map((p) => (
          <Chip key={p} onPress={() => setPercent(p)}>
            <ChipText>{p === 100 ? '최대' : `${p}%`}</ChipText>
          </Chip>
        ))}
      </Chips>

      <SummaryCard>
        <SummaryRow>
          <Muted>{isBuy ? '주문 총액' : '예상 수령액'}</Muted>
          <Total>{formatKrw(total)}</Total>
        </SummaryRow>
        <Divider />
        <SummaryRow>
          <Muted>{isBuy ? '주문 가능 금액' : '보유 수량'}</Muted>
          <SubVal>{isBuy ? formatKrw(balance) : `${formatQuantity(holdingQty)} ${base}`}</SubVal>
        </SummaryRow>
      </SummaryCard>

      {!testMode && exceeds && (
        <ErrorText>{isBuy ? '잔액이 부족합니다.' : '보유 수량을 초과했습니다.'}</ErrorText>
      )}
      {isLimit && !exceeds && (
        <Hint>시세가 지정가에 도달하면 자동으로 체결돼요. 대기 주문은 취소할 수 있어요.</Hint>
      )}
      {testMode && <Hint>연습 모드예요. 실제로는 체결되지 않아요.</Hint>}

      <Submit $buy={isBuy} disabled={!canSubmit} onPress={onSubmit}>
        {placeOrder.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <SubmitText>
            {testMode
              ? '연습 매수'
              : `${isLimit ? '지정가 ' : ''}${isBuy ? '매수' : '매도'}`}
          </SubmitText>
        )}
      </Submit>
    </Container>
  );
}

const Container = styled.View`
  background-color: ${({ theme }) => theme.colors.bg};
  padding: ${({ theme }) => theme.spacing.lg}px ${({ theme }) => theme.spacing.xl}px 0;
`;

const Header = styled.View`
  flex-direction: row;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm}px;
`;

const Title = styled.Text`
  font-size: ${({ theme }) => theme.font.xl}px;
  line-height: 28px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const SideTag = styled.View<{ $buy: boolean }>`
  padding: 3px ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  background-color: ${({ theme, $buy }) => ($buy ? '#FEF2F2' : '#EFF6FF')};
`;

const SideTagText = styled.Text<{ $buy: boolean }>`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $buy }) => ($buy ? theme.colors.buy : theme.colors.sell)};
`;

const SubPrice = styled.Text`
  margin-top: 6px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Segment = styled.View`
  flex-direction: row;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  padding: 3px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
`;

const Seg = styled.Pressable<{ $active: boolean }>`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.sm}px 0;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  align-items: center;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.bg : 'transparent')};
`;

const SegText = styled.Text<{ $active: boolean }>`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme, $active }) => ($active ? theme.colors.text : theme.colors.textFaint)};
`;

const FieldLabel = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  margin-bottom: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const AmountBox = styled.View<{ $focus: boolean }>`
  flex-direction: row;
  align-items: center;
  padding: 0 ${({ theme }) => theme.spacing.lg}px;
  height: 60px;
  border-radius: ${({ theme }) => theme.radius.lg}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
  border-width: 1.5px;
  border-color: ${({ theme, $focus }) => ($focus ? theme.colors.text : theme.colors.border)};
`;

const AmountInput = styled.TextInput<{ $small?: boolean }>`
  flex: 1;
  font-size: ${({ theme, $small }) => ($small ? theme.font.lg : theme.font.xxl)}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
  padding: 0;
`;

const Unit = styled.Text`
  margin-left: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.md}px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.textSub};
`;

const Chips = styled.View`
  flex-direction: row;
  gap: ${({ theme }) => theme.spacing.sm}px;
  margin-top: ${({ theme }) => theme.spacing.md}px;
`;

const Chip = styled.Pressable`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.sm}px 0;
  border-radius: ${({ theme }) => theme.radius.sm}px;
  align-items: center;
  background-color: ${({ theme }) => theme.colors.bgSoft};
  border-width: 1px;
  border-color: ${({ theme }) => theme.colors.border};
`;

const ChipText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.textSub};
`;

const SummaryCard = styled.View`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  padding: ${({ theme }) => theme.spacing.md}px ${({ theme }) => theme.spacing.lg}px;
  border-radius: ${({ theme }) => theme.radius.lg}px;
  background-color: ${({ theme }) => theme.colors.bgSoft};
`;

const SummaryRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.spacing.sm}px 0;
`;

const Divider = styled.View`
  height: 1px;
  background-color: ${({ theme }) => theme.colors.border};
`;

const Muted = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Total = styled.Text`
  font-size: ${({ theme }) => theme.font.lg}px;
  line-height: 24px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.text};
`;

const SubVal = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.medium};
  color: ${({ theme }) => theme.colors.text};
`;

const ErrorText = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.up};
`;

const Hint = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.brand};
`;

const Submit = styled.Pressable<{ $buy: boolean }>`
  margin-top: ${({ theme }) => theme.spacing.lg}px;
  height: 54px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme, $buy }) => ($buy ? theme.colors.buy : theme.colors.sell)};
  opacity: ${({ disabled }) => (disabled ? 0.4 : 1)};
`;

const SubmitText = styled.Text`
  font-size: ${({ theme }) => theme.font.md}px;
  line-height: 22px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;
