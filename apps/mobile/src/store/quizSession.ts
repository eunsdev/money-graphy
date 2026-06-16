import { create } from 'zustand';
import type { QuizDto } from '../lib/apiClient';

interface QuizSessionState {
  /** 현재 풀이 화면에서 풀 문제 묶음. 비어있으면 추천 문제를 불러온다. */
  quizzes: QuizDto[] | null;
  /** 묶음 제목 (예: "추천 문제", "AI 생성 문제") */
  title: string;
  setSession: (quizzes: QuizDto[], title: string) => void;
  clear: () => void;
}

export const useQuizSession = create<QuizSessionState>((set) => ({
  quizzes: null,
  title: '경제 퀴즈',
  setSession: (quizzes, title) => set({ quizzes, title }),
  clear: () => set({ quizzes: null }),
}));
