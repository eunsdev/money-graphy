import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type OrderType } from '../lib/apiClient';
import { useAuthStore } from '../store/authStore';

/** 로그인 상태에서만 활성화되는 쿼리 옵션 */
function useAuthed() {
  return useAuthStore((s) => s.isLoggedIn);
}

export function useWallet() {
  const enabled = useAuthed();
  return useQuery({ queryKey: ['wallet'], queryFn: api.getWallet, enabled });
}

export function useHoldings() {
  const enabled = useAuthed();
  return useQuery({ queryKey: ['holdings'], queryFn: api.getHoldings, enabled });
}

export function useOrders() {
  const enabled = useAuthed();
  // 지정가 대기 주문이 서버에서 체결될 수 있으니 주기적으로 갱신.
  return useQuery({ queryKey: ['orders'], queryFn: api.getOrders, enabled, refetchInterval: 5000 });
}

/** wallet·holdings·orders 를 한꺼번에 무효화. */
function useInvalidateTrading() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['wallet'] });
    qc.invalidateQueries({ queryKey: ['holdings'] });
    qc.invalidateQueries({ queryKey: ['orders'] });
  };
}

/** 매수/매도(시장가/지정가). 성공 시 관련 쿼리 무효화 → 자동 갱신. */
export function usePlaceOrder() {
  const invalidate = useInvalidateTrading();
  return useMutation({
    mutationFn: (vars: {
      symbol: string;
      side: 'BUY' | 'SELL';
      quantity: number;
      type?: OrderType;
      limitPriceKrw?: number;
    }) =>
      api.placeOrder(vars.symbol, vars.side, vars.quantity, {
        type: vars.type,
        limitPriceKrw: vars.limitPriceKrw,
      }),
    onSuccess: invalidate,
  });
}

/** 대기 중인 지정가 주문 취소. */
export function useCancelOrder() {
  const invalidate = useInvalidateTrading();
  return useMutation({
    mutationFn: (id: string) => api.cancelOrder(id),
    onSuccess: invalidate,
  });
}
