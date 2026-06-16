import { create } from 'zustand';

/**
 * 인증 상태(클라이언트 전역). accessToken 은 **메모리에만** 보관(앱 종료 시 사라짐).
 * refreshToken 은 SecureStore(lib/secureToken)에 영속 저장하고, 콜드스타트 시 재발급에 사용.
 */
interface AuthState {
  accessToken: string | null;
  userName: string | null;
  isLoggedIn: boolean;
  setAuth: (accessToken: string, userName: string) => void;
  /** 토큰만 갱신(이름 유지) — 자동 리프레시 시 사용 */
  setAccessToken: (accessToken: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  userName: null,
  isLoggedIn: false,
  setAuth: (accessToken, userName) => set({ accessToken, userName, isLoggedIn: true }),
  setAccessToken: (accessToken) => set({ accessToken, isLoggedIn: true }),
  logout: () => set({ accessToken: null, userName: null, isLoggedIn: false }),
}));
