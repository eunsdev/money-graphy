import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Difficulty } from '../lib/apiClient';
import { useAuthStore } from '../store/authStore';

/** 추천 퀴즈 목록 (+ 내가 푼 문제 표시). */
export function useQuizzes() {
  const enabled = useAuthStore((s) => s.isLoggedIn);
  return useQuery({ queryKey: ['quiz'], queryFn: api.getQuizzes, enabled, staleTime: 30_000 });
}

/** 정답 제출. 성공 시 목록/지갑/리워드 갱신(풀이표시·적립 반영). */
export function useSubmitAnswer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; choice: number }) =>
      api.submitQuizAnswer(vars.id, vars.choice),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quiz'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
      qc.invalidateQueries({ queryKey: ['reward'] });
    },
  });
}

/** AI 문제 생성 */
export function useGenerateQuiz() {
  return useMutation({
    mutationFn: (vars: { topic: string; difficulty: Difficulty; count: number }) =>
      api.generateQuiz(vars.topic, vars.difficulty, vars.count),
  });
}

/** 적립 요약 + 내역 */
export function useRewardSummary() {
  const enabled = useAuthStore((s) => s.isLoggedIn);
  return useQuery({ queryKey: ['reward'], queryFn: api.getRewardSummary, enabled });
}
