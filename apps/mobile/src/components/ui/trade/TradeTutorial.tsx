import { useEffect, useState } from 'react';
import { Dimensions, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styled from 'styled-components/native';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TutorialTarget = 'price' | 'chart' | 'action';

interface Props {
  visible: boolean;
  /** 대상 영역 측정값(키별). null/누락이면 전체 딤 + 중앙 말풍선. */
  targets: Partial<Record<TutorialTarget, Rect | null>>;
  onClose: () => void;
  /** 마지막(연습) 스텝에서 연습 매수 시작 */
  onPractice: () => void;
}

interface Step {
  title: string;
  desc: string;
  target: TutorialTarget | null;
  practice?: boolean;
}

const STEPS: Step[] = [
  { title: '현재가', desc: '바이낸스 실시간 시세예요. 1초마다 갱신돼요.', target: 'price' },
  {
    title: '가격 차트',
    desc: '캔들로 가격 흐름을 봐요. 초록은 상승, 빨강은 하락. 위 버튼으로 1분~1년 기간도 바꿀 수 있어요.',
    target: 'chart',
  },
  { title: '매수 · 매도', desc: '이 버튼으로 주문 창을 열어요. 시장가는 지금 가격에 바로 체결돼요.', target: 'action' },
  {
    title: '지정가 주문이란?',
    desc: '“이 가격이 되면 사줘/팔아줘”라고 미리 예약하는 주문이에요. 예) 6,000만원이 되면 매수. 시세가 그 가격에 닿으면 자동으로 체결되고, 그 전엔 대기 상태로 남아요(취소 가능).',
    target: null,
  },
  { title: '직접 해볼까요?', desc: '실제 체결 없이 매수를 한번 연습해봐요!', target: 'action', practice: true },
];

const PAD = 8; // 구멍 여백
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

/** 실제 UI 위에 덮는 스포트라이트 튜토리얼. */
export function TradeTutorial({ visible, targets, onClose, onPractice }: Props) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [tipH, setTipH] = useState(0);

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible]);

  const cur = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const rect = cur.target ? targets[cur.target] ?? null : null;

  // 구멍 좌표(여백 포함)
  const hole = rect
    ? {
        x: Math.max(0, rect.x - PAD),
        y: Math.max(0, rect.y - PAD),
        w: rect.width + PAD * 2,
        h: rect.height + PAD * 2,
      }
    : null;

  // 말풍선 top: 아래에 들어가면 아래, 아니면 위. safe-area 안으로 클램프.
  const minTop = insets.top + 8;
  const maxTop = SCREEN_H - insets.bottom - tipH - 8;
  let tooltipTop: number;
  if (!hole) {
    tooltipTop = SCREEN_H * 0.4;
  } else {
    const below = hole.y + hole.h + 14;
    const fitsBelow = below + tipH <= SCREEN_H - insets.bottom - 8;
    tooltipTop = fitsBelow ? below : Math.min(Math.max(minTop, hole.y - tipH - 14), Math.max(minTop, maxTop));
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Root onStartShouldSetResponder={() => true}>
        {hole ? (
          <>
            {/* 4방향 딤 (구멍만 비움) */}
            <Dim style={{ top: 0, left: 0, right: 0, height: hole.y }} />
            <Dim style={{ top: hole.y + hole.h, left: 0, right: 0, bottom: 0 }} />
            <Dim style={{ top: hole.y, left: 0, width: hole.x, height: hole.h }} />
            <Dim style={{ top: hole.y, left: hole.x + hole.w, right: 0, height: hole.h }} />
          </>
        ) : (
          <Dim style={{ top: 0, left: 0, right: 0, bottom: 0 }} />
        )}

        {/* 말풍선 */}
        <Tooltip
          onLayout={(e) => setTipH(e.nativeEvent.layout.height)}
          style={{ top: tooltipTop }}
        >
          <Skip onPress={onClose} hitSlop={10}>
            <SkipText>건너뛰기</SkipText>
          </Skip>
          <StepBadge>
            <StepBadgeText>
              {step + 1} / {STEPS.length}
            </StepBadgeText>
          </StepBadge>
          <Title>{cur.title}</Title>
          <Desc>{cur.desc}</Desc>
          <Row>
            <Dots>
              {STEPS.map((s, i) => (
                <Dot key={s.title} $active={i === step} />
              ))}
            </Dots>
            <NextBtn $practice={!!cur.practice} onPress={() => (isLast ? onPractice() : setStep((s) => s + 1))}>
              <NextText>{isLast ? '연습 매수 해보기' : '다음'}</NextText>
            </NextBtn>
          </Row>
        </Tooltip>
      </Root>
    </Modal>
  );
}

const Root = styled.View`
  flex: 1;
`;

const Dim = styled.View`
  position: absolute;
  background-color: rgba(0, 0, 0, 0.72);
`;

const Tooltip = styled.View`
  position: absolute;
  left: ${({ theme }) => theme.spacing.xl}px;
  right: ${({ theme }) => theme.spacing.xl}px;
  background-color: ${({ theme }) => theme.colors.bg};
  border-radius: ${({ theme }) => theme.radius.lg}px;
  padding: ${({ theme }) => theme.spacing.xl}px;
`;

const Skip = styled.Pressable`
  position: absolute;
  top: ${({ theme }) => theme.spacing.md}px;
  right: ${({ theme }) => theme.spacing.lg}px;
`;

const SkipText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 18px;
  color: ${({ theme }) => theme.colors.textFaint};
`;

const StepBadge = styled.View`
  align-self: flex-start;
  padding: 2px ${({ theme }) => theme.spacing.sm}px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background-color: ${({ theme }) => theme.colors.brandBg};
`;

const StepBadgeText = styled.Text`
  font-size: ${({ theme }) => theme.font.xs}px;
  line-height: 16px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.brand};
`;

const Title = styled.Text`
  margin-top: ${({ theme }) => theme.spacing.sm}px;
  font-size: ${({ theme }) => theme.font.lg}px;
  line-height: 26px;
  font-weight: ${({ theme }) => theme.weight.extrabold};
  color: ${({ theme }) => theme.colors.text};
`;

const Desc = styled.Text`
  margin-top: 4px;
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 21px;
  color: ${({ theme }) => theme.colors.textSub};
`;

const Row = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-top: ${({ theme }) => theme.spacing.lg}px;
`;

const Dots = styled.View`
  flex-direction: row;
  gap: 6px;
`;

const Dot = styled.View<{ $active: boolean }>`
  width: ${({ $active }) => ($active ? 18 : 6)}px;
  height: 6px;
  border-radius: 3px;
  background-color: ${({ theme, $active }) => ($active ? theme.colors.brand : theme.colors.border)};
`;

const NextBtn = styled.Pressable<{ $practice: boolean }>`
  height: 44px;
  padding: 0 ${({ theme }) => theme.spacing.xl}px;
  border-radius: ${({ theme }) => theme.radius.md}px;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.primary};
`;

const NextText = styled.Text`
  font-size: ${({ theme }) => theme.font.sm}px;
  line-height: 20px;
  font-weight: ${({ theme }) => theme.weight.bold};
  color: ${({ theme }) => theme.colors.white};
`;
