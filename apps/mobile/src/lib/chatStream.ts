import { API_BASE } from './config';
import { useAuthStore } from '../store/authStore';
import type { ChatSourceDto } from './apiClient';

export interface StreamHandlers {
  onToken: (delta: string) => void;
  onDone: (payload: {
    id: string;
    createdAt: string;
    sources: ChatSourceDto[];
    followups: string[];
  }) => void;
  onError: (message: string) => void;
}

/**
 * 챗 SSE 스트리밍 (XHR onprogress 로 증분 파싱).
 * RN fetch 는 본문 스트리밍을 지원하지 않아 XHR 의 responseText 누적을 사용한다.
 * 반환값을 호출하면 중단(abort).
 */
/** 질문 스트리밍 */
export function streamChatMessage(sessionId: string, content: string, h: StreamHandlers): () => void {
  return openStream(`/chat/session/${sessionId}/stream`, { content }, h);
}

/** 마지막 답변 재생성 스트리밍 */
export function streamRegenerate(sessionId: string, h: StreamHandlers): () => void {
  return openStream(`/chat/session/${sessionId}/regenerate`, {}, h);
}

function openStream(path: string, body: Record<string, unknown>, h: StreamHandlers): () => void {
  const xhr = new XMLHttpRequest();
  const token = useAuthStore.getState().accessToken;
  xhr.open('POST', `${API_BASE}${path}`);
  xhr.setRequestHeader('Content-Type', 'application/json');
  if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

  let processed = 0; // responseText 중 이미 파싱한 길이
  let finished = false;

  const parseBlock = (block: string) => {
    let event = 'message';
    let data = '';
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) return;
    try {
      const parsed = JSON.parse(data);
      if (event === 'done') {
        finished = true;
        h.onDone(parsed);
      } else if (event === 'error') {
        finished = true;
        h.onError(parsed.message ?? '오류가 발생했어요');
      } else if (parsed.token != null) {
        h.onToken(parsed.token);
      }
    } catch {
      /* 부분 데이터 무시 */
    }
  };

  const drain = () => {
    const text = xhr.responseText;
    let rest = text.slice(processed);
    let sep: number;
    // \n\n 단위 완성 블록만 처리, 미완성은 다음 progress 로.
    while ((sep = rest.indexOf('\n\n')) !== -1) {
      const block = rest.slice(0, sep);
      processed += sep + 2;
      rest = rest.slice(sep + 2);
      if (block.trim()) parseBlock(block);
    }
  };

  xhr.onprogress = drain;
  xhr.onload = () => {
    drain();
    if (!finished) h.onError('연결이 종료됐어요');
  };
  xhr.onerror = () => {
    if (!finished) h.onError('네트워크 오류가 발생했어요');
  };
  xhr.send(JSON.stringify(body));

  return () => {
    finished = true;
    xhr.abort();
  };
}
