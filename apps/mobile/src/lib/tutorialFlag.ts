import * as SecureStore from 'expo-secure-store';

const KEY = 'mg.tutorial.trade';

/** 거래 화면 튜토리얼을 본 적 있는지(1회만 자동 노출). */
export async function isTradeTutorialSeen(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markTradeTutorialSeen(): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, '1');
  } catch {
    /* noop */
  }
}
