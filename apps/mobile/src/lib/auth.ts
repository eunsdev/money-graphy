import { api, type AuthTokens } from './apiClient';
import { clearRefreshToken, getRefreshToken, saveRefreshToken } from './secureToken';
import { useAuthStore } from '../store/authStore';

/**
 * 콜드스타트 세션 복원: 저장된 refresh 토큰으로 access 재발급 → 내 정보 로드.
 * 성공 시 true(=로그인 유지), 없거나 실패 시 false.
 */
export async function bootstrapSession(): Promise<boolean> {
  const rt = await getRefreshToken();
  if (!rt) return false;
  try {
    const tokens = await api.reissue(rt);
    await saveRefreshToken(tokens.refreshToken); // rotation
    useAuthStore.getState().setAccessToken(tokens.accessToken);
    const me = await api.getMe();
    useAuthStore.getState().setAuth(tokens.accessToken, me.name);
    return true;
  } catch {
    await clearRefreshToken();
    useAuthStore.getState().logout();
    return false;
  }
}

/** 로그인 성공 처리: refresh 영속 저장 + access/이름 메모리 저장. */
export async function finishLogin(tokens: AuthTokens, userName: string): Promise<void> {
  await saveRefreshToken(tokens.refreshToken);
  useAuthStore.getState().setAuth(tokens.accessToken, userName);
}

/** 로그아웃: refresh 삭제 + 메모리 초기화. */
export async function signOut(): Promise<void> {
  await clearRefreshToken();
  useAuthStore.getState().logout();
}
