import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { API_BASE } from './config';
import { useAuthStore } from '../store/authStore';
import { clearRefreshToken, getRefreshToken, saveRefreshToken } from './secureToken';

export class ApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
  }
}

// --- DTO 타입 (백엔드와 일치) ---
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}
export interface WalletDto {
  balanceKrw: number;
  currency: 'KRW';
}
export interface HoldingDto {
  symbol: string;
  quantity: number;
  avgBuyPriceKrw: number;
}
export type OrderType = 'MARKET' | 'LIMIT';
export type OrderStatus = 'PENDING' | 'FILLED' | 'CANCELLED';

export interface OrderDto {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: OrderType;
  status: OrderStatus;
  quantity: number;
  limitPriceKrw: number | null;
  priceKrw: number | null;
  amountKrw: number | null;
  createdAt: string;
  filledAt: string | null;
}
export interface PlaceOrderResult {
  order: OrderDto;
  balanceKrw: number;
}
export interface NewsDto {
  id: string;
  title: string;
  press: string;
  url: string;
  publishedAt: string | null;
  thumbnailUrl: string | null;
}
export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';
export interface QuizDto {
  id: string;
  category: string;
  question: string;
  options: string[];
  difficulty: Difficulty;
  solved: boolean;
}
export interface AnswerResultDto {
  correct: boolean;
  answerIndex: number;
  explanation: string;
  correctRate: number;
  rewardKrw: number;
  balanceKrw: number;
  alreadySolved: boolean;
}
export interface RewardResultDto {
  earnedKrw: number;
  balanceKrw: number;
}
export interface RewardLogDto {
  id: string;
  kind: 'QUIZ' | 'READING';
  amountKrw: number;
  memo: string | null;
  createdAt: string;
}
export interface RewardSummaryDto {
  totalEarnedKrw: number;
  logs: RewardLogDto[];
}
export interface ChatMessageDto {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}
export interface ChatSourceDto {
  title: string;
  url: string;
  press: string | null;
}
export interface OnboardingDto {
  welcome: string;
  suggestions: string[];
}
export interface ChatSessionDto {
  sessionId: string;
  isNew: boolean;
  onboarding: OnboardingDto | null;
}
export interface ChatAnswerDto {
  message: ChatMessageDto;
  sources: ChatSourceDto[];
  followups: string[];
}

// --- custom axios ---
const http = axios.create({ baseURL: API_BASE, headers: { 'Content-Type': 'application/json' } });

// 요청마다 메모리의 accessToken 첨부
http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** refresh 토큰으로 access 재발급(rotation). 인터셉터 루프 방지를 위해 raw axios 사용. */
async function reissueRaw(refreshToken: string): Promise<AuthTokens> {
  const res = await axios.post<{ data: AuthTokens }>(`${API_BASE}/auth/reissue`, { refreshToken });
  return res.data.data;
}

// 동시 401 → 단일 리프레시만 수행
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const rt = await getRefreshToken();
  if (!rt) {
    useAuthStore.getState().logout();
    return null;
  }
  try {
    const tokens = await reissueRaw(rt);
    await saveRefreshToken(tokens.refreshToken); // 새 refresh 영속
    useAuthStore.getState().setAccessToken(tokens.accessToken); // 새 access 메모리
    return tokens.accessToken;
  } catch {
    await clearRefreshToken();
    useAuthStore.getState().logout();
    return null;
  }
}

// 401 → 리프레시 → 원요청 재시도
http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { __retried?: boolean }) | undefined;
    const url = original?.url ?? '';
    const isAuthUrl = url.includes('/auth/reissue') || url.includes('/auth/signin') || url.includes('/auth/signup');

    if (error.response?.status === 401 && original && !original.__retried && !isAuthUrl) {
      original.__retried = true;
      if (!refreshing) {
        refreshing = refreshAccessToken().finally(() => {
          refreshing = null;
        });
      }
      const newToken = await refreshing;
      if (newToken) {
        original.headers = { ...original.headers, Authorization: `Bearer ${newToken}` };
        return http(original);
      }
    }
    return Promise.reject(error);
  },
);

/** BaseResponse 언랩 + 에러 변환 */
async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const res = await http.request<{ data: T }>(config);
    return res.data?.data as T; // 204(No Content) 등 빈 응답이면 undefined
  } catch (e) {
    if (axios.isAxiosError(e)) {
      const body = e.response?.data as { code?: number; message?: string } | undefined;
      throw new ApiError(body?.code ?? e.response?.status ?? 0, body?.message ?? '요청에 실패했습니다.');
    }
    throw e;
  }
}

export const api = {
  // auth
  signup: (email: string, password: string, name: string) =>
    request<unknown>({ method: 'POST', url: '/auth/signup', data: { email, password, name } }),
  signin: (email: string, password: string) =>
    request<AuthTokens>({ method: 'POST', url: '/auth/signin', data: { email, password } }),
  reissue: (refreshToken: string) =>
    request<AuthTokens>({ method: 'POST', url: '/auth/reissue', data: { refreshToken } }),
  getMe: () => request<{ id: string; email: string; name: string }>({ url: '/auth/me' }),

  // market / news
  getExchangeRate: () => request<{ usdKrw: number }>({ url: '/market/exchange-rate' }),
  getNews: (page = 0, size = 20) => request<NewsDto[]>({ url: '/news', params: { page, size } }),

  // quiz / learn
  getQuizzes: () => request<QuizDto[]>({ url: '/quiz' }),
  getQuizzesByIds: (ids: string[]) =>
    request<QuizDto[]>({ url: '/quiz', params: { ids: ids.join(',') } }),
  generateQuiz: (topic: string, difficulty: Difficulty, count: number) =>
    request<QuizDto[]>({ method: 'POST', url: '/quiz/generate', data: { topic, difficulty, count } }),
  askQuiz: (id: string, question: string, history: { role: 'USER' | 'ASSISTANT'; content: string }[]) =>
    request<{ answer: string }>({ method: 'POST', url: `/quiz/${id}/ask`, data: { question, history } }),
  submitQuizAnswer: (id: string, choice: number) =>
    request<AnswerResultDto>({ method: 'POST', url: `/quiz/${id}/answer`, data: { choice } }),

  // reward (크레딧 = 즉시 현금 적립)
  earnReading: (seconds: number) =>
    request<RewardResultDto>({ method: 'POST', url: '/rewards/reading', data: { seconds } }),
  getRewardSummary: () => request<RewardSummaryDto>({ url: '/rewards/summary' }),

  // chat (RAG 경제 챗봇)
  createChatSession: () => request<ChatSessionDto>({ method: 'POST', url: '/chat/session' }),
  getChatMessages: (id: string) =>
    request<ChatMessageDto[]>({ url: `/chat/session/${id}/messages` }),
  sendChatMessage: (id: string, content: string) =>
    request<ChatAnswerDto>({ method: 'POST', url: `/chat/session/${id}/message`, data: { content } }),
  deleteChatSession: (id: string) => request<void>({ method: 'DELETE', url: `/chat/session/${id}` }),

  // wallet / holdings / orders
  getWallet: () => request<WalletDto>({ url: '/wallet' }),
  getHoldings: () => request<HoldingDto[]>({ url: '/holdings' }),
  getOrders: () => request<OrderDto[]>({ url: '/orders' }),
  placeOrder: (
    symbol: string,
    side: 'BUY' | 'SELL',
    quantity: number,
    opts?: { type?: OrderType; limitPriceKrw?: number },
  ) =>
    request<PlaceOrderResult>({
      method: 'POST',
      url: '/orders',
      data: { symbol, side, quantity, type: opts?.type ?? 'MARKET', limitPriceKrw: opts?.limitPriceKrw },
    }),
  cancelOrder: (id: string) =>
    request<void>({ method: 'DELETE', url: `/orders/${id}` }),
};
