import { useEffect, useRef } from 'react';
import { useOrders } from '../../hooks/useTrading';
import { baseAsset } from '../../lib/binance';
import { formatKrw, formatQuantity } from '../../lib/format';
import { useToast } from './ToastProvider';

/**
 * 지정가 주문 체결을 전역에서 감지해 토스트로 알린다.
 * useOrders 는 5초마다 폴링되므로, PENDING→FILLED 로 새로 바뀐 LIMIT 주문을 잡아낸다.
 * (어느 화면에 있든 보이도록 루트에 마운트)
 */
export function LimitFillWatcher() {
  const { data: orders } = useOrders();
  const show = useToast();
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!orders) return;
    const filled = orders.filter((o) => o.type === 'LIMIT' && o.status === 'FILLED');

    // 첫 로드(또는 로그인 직후)는 기준선만 잡고 알리지 않는다.
    if (known.current === null) {
      known.current = new Set(filled.map((o) => o.id));
      return;
    }

    for (const o of filled) {
      if (known.current.has(o.id)) continue;
      known.current.add(o.id);
      const side = o.side === 'BUY' ? '매수' : '매도';
      show(
        `지정가 ${side} 체결! ${baseAsset(o.symbol)} ${formatQuantity(o.quantity)} · ${formatKrw(o.amountKrw ?? 0)}`,
        'success',
      );
    }
  }, [orders, show]);

  return null;
}
