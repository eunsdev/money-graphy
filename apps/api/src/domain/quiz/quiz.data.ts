export interface QuizItem {
  id: string;
  category: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  /** 정답률 표시용 시드 카운트(실제 응답에 누적). */
  seedTotal: number;
  seedCorrect: number;
}

/** 청소년 경제 교육용 퀴즈. (정답/해설은 응답 후에만 노출) */
export const QUIZZES: QuizItem[] = [
  {
    id: 'q1',
    category: '투자기초',
    question: 'ETF와 일반 펀드의 가장 큰 차이는 무엇일까요?',
    options: ['ETF는 주식처럼 실시간 거래된다', 'ETF는 원금이 보장된다', 'ETF는 세금이 없다', '펀드가 항상 수익률이 높다'],
    answerIndex: 0,
    explanation: 'ETF(상장지수펀드)는 거래소에 상장되어 주식처럼 장중 실시간으로 사고팔 수 있어요. 일반 펀드는 하루 한 번 기준가로만 거래됩니다.',
    seedTotal: 1240,
    seedCorrect: 410,
  },
  {
    id: 'q2',
    category: '금리',
    question: '시중 금리가 오르면 일반적으로 채권 가격은 어떻게 될까요?',
    options: ['오른다', '내린다', '변화 없다', '항상 0이 된다'],
    answerIndex: 1,
    explanation: '금리가 오르면 새로 나오는 채권 이자가 더 높아져, 기존의 낮은 이자 채권은 인기가 떨어져 가격이 내려갑니다. (금리 ↔ 채권가격은 반대로 움직여요.)',
    seedTotal: 980,
    seedCorrect: 350,
  },
  {
    id: 'q3',
    category: '경제상식',
    question: '물가가 지속적으로 오르는 현상을 무엇이라고 할까요?',
    options: ['디플레이션', '인플레이션', '스태그플레이션', '디폴트'],
    answerIndex: 1,
    explanation: '인플레이션은 물가가 전반적으로 오르는 현상이에요. 돈의 가치가 떨어져 같은 돈으로 살 수 있는 양이 줄어듭니다.',
    seedTotal: 1500,
    seedCorrect: 980,
  },
  {
    id: 'q4',
    category: '투자전략',
    question: '"계란을 한 바구니에 담지 말라"는 말이 강조하는 투자 원칙은?',
    options: ['몰빵 투자', '분산 투자', '단타 매매', '레버리지'],
    answerIndex: 1,
    explanation: '여러 자산에 나눠 투자하는 분산투자를 뜻해요. 한 곳이 손실이 나도 다른 곳에서 메워 위험을 줄일 수 있습니다.',
    seedTotal: 1100,
    seedCorrect: 870,
  },
  {
    id: 'q5',
    category: '주식',
    question: '회사가 번 이익의 일부를 주주에게 나눠주는 것을 무엇이라 할까요?',
    options: ['배당', '상장', '공매도', '액면분할'],
    answerIndex: 0,
    explanation: '배당은 기업이 이익의 일부를 주주에게 현금이나 주식으로 돌려주는 것이에요. 주식을 보유하면 받을 수 있습니다.',
    seedTotal: 760,
    seedCorrect: 520,
  },
  {
    id: 'q6',
    category: '가상자산',
    question: '비트코인의 최대 발행 한도는 몇 개일까요?',
    options: ['무제한', '1억 개', '2,100만 개', '100만 개'],
    answerIndex: 2,
    explanation: '비트코인은 총 2,100만 개로 발행량이 정해져 있어요. 이 희소성이 가치의 근거 중 하나로 꼽힙니다.',
    seedTotal: 640,
    seedCorrect: 300,
  },
  {
    id: 'q7',
    category: '저축',
    question: '복리(複利)의 가장 큰 특징은 무엇일까요?',
    options: ['원금에만 이자가 붙는다', '이자에도 이자가 붙는다', '이자가 줄어든다', '세금이 없다'],
    answerIndex: 1,
    explanation: '복리는 원금뿐 아니라 붙은 이자에도 다시 이자가 붙어요. 시간이 길수록 눈덩이처럼 불어나는 효과가 있습니다.',
    seedTotal: 890,
    seedCorrect: 540,
  },
  {
    id: 'q8',
    category: '금융제도',
    question: '우리나라 예금자 보호 제도의 1인당 보호 한도는 얼마일까요?',
    options: ['1천만 원', '5천만 원', '1억 원', '무제한'],
    answerIndex: 1,
    explanation: '은행이 파산해도 예금보험공사가 1인당 원금+이자 합쳐 5천만 원까지 보호해줘요. (2024년 기준)',
    seedTotal: 1020,
    seedCorrect: 600,
  },
];

export const QUIZ_MAP = new Map(QUIZZES.map((q) => [q.id, q]));
