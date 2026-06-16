import * as SecureStore from 'expo-secure-store';

const REFRESH_KEY = 'mg.refreshToken';

/** refresh 토큰은 SecureStore(키체인/키스토어)에 영속 저장. access 토큰은 메모리(authStore)에만. */
export async function saveRefreshToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(REFRESH_KEY, token);
  } catch {
    /* 저장 실패는 무시(다음 로그인 시 재설정) */
  }
}

export async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_KEY);
  } catch {
    return null;
  }
}

export async function clearRefreshToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(REFRESH_KEY);
  } catch {
    /* noop */
  }
}
