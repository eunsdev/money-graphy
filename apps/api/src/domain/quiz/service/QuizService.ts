import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Quiz } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/PrismaService';
import { RedisService } from '../../../infrastructure/redis/RedisService';
import { OpenRouterClient } from '../../../infrastructure/external/OpenRouterClient';
import { RewardService } from '../../reward/service/RewardService';
import { BusinessException } from '../../../global/exception/BusinessException';
import { rewardConfig } from '../../../global/config/reward.config';
import { QUIZZES } from '../quiz.data';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface PublicQuiz {
  id: string;
  category: string;
  question: string;
  options: string[];
  difficulty: string;
  solved: boolean;
}

export interface AnswerResult {
  correct: boolean;
  answerIndex: number;
  explanation: string;
  correctRate: number;
  rewardKrw: number;
  balanceKrw: number;
  alreadySolved: boolean;
}

@Injectable()
export class QuizService implements OnModuleInit {
  private readonly logger = new Logger(QuizService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly openRouter: OpenRouterClient,
    private readonly reward: RewardService,
  ) {}

  /** 추천 문제가 없으면 정적 시드 문제를 1회 적재. */
  async onModuleInit(): Promise<void> {
    try {
      const count = await this.prisma.quiz.count({ where: { recommended: true } });
      if (count > 0) return;
      await this.prisma.quiz.createMany({
        data: QUIZZES.map((q) => ({
          category: q.category,
          question: q.question,
          options: q.options,
          answerIndex: q.answerIndex,
          explanation: q.explanation,
          difficulty: 'NORMAL',
          source: 'SEED',
          recommended: true,
          seedTotal: q.seedTotal,
          seedCorrect: q.seedCorrect,
        })),
      });
      this.logger.log(`추천 퀴즈 시드 ${QUIZZES.length}개 적재`);
    } catch (e) {
      this.logger.error(`퀴즈 시드 실패: ${e}`);
    }
  }

  private toPublic(q: Quiz, solved: boolean): PublicQuiz {
    return {
      id: q.id,
      category: q.category,
      question: q.question,
      options: q.options as string[],
      difficulty: q.difficulty,
      solved,
    };
  }

  private async solvedSet(userId: string, quizIds: string[]): Promise<Set<string>> {
    if (quizIds.length === 0) return new Set();
    const solves = await this.prisma.quizSolve.findMany({
      where: { userId, quizId: { in: quizIds } },
      select: { quizId: true },
    });
    return new Set(solves.map((s) => s.quizId));
  }

  /** 추천 퀴즈 목록 + 유저 풀이 여부. */
  async getRecommended(userId: string): Promise<PublicQuiz[]> {
    const quizzes = await this.prisma.quiz.findMany({
      where: { recommended: true },
      orderBy: { createdAt: 'asc' },
    });
    const solvedSet = await this.solvedSet(
      userId,
      quizzes.map((q) => q.id),
    );
    return quizzes.map((q) => this.toPublic(q, solvedSet.has(q.id)));
  }

  /** id 목록으로 조회 (생성 문제 풀이 화면용, 요청 순서 보존). */
  async getByIds(userId: string, ids: string[]): Promise<PublicQuiz[]> {
    if (ids.length === 0) return [];
    const quizzes = await this.prisma.quiz.findMany({ where: { id: { in: ids } } });
    const solvedSet = await this.solvedSet(userId, ids);
    const map = new Map(quizzes.map((q) => [q.id, q]));
    return ids
      .map((id) => map.get(id))
      .filter((q): q is Quiz => !!q)
      .map((q) => this.toPublic(q, solvedSet.has(q.id)));
  }

  /** 정답 채점 + 정답률(Redis) + 첫 풀이 시 리워드 적립. */
  async submitAnswer(userId: string, quizId: string, choice: number): Promise<AnswerResult> {
    const quiz = await this.prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) throw new BusinessException(HttpStatus.NOT_FOUND, '존재하지 않는 퀴즈입니다.');
    const options = quiz.options as string[];
    if (!Number.isInteger(choice) || choice < 0 || choice >= options.length) {
      throw new BusinessException(HttpStatus.BAD_REQUEST, '올바르지 않은 선택입니다.');
    }

    const correct = choice === quiz.answerIndex;

    // 정답률 집계 (Redis)
    await this.redis.incr(`quiz:${quizId}:total`);
    if (correct) await this.redis.incr(`quiz:${quizId}:correct`);
    const total = Number(await this.redis.get(`quiz:${quizId}:total`)) || 0;
    const correctCount = Number(await this.redis.get(`quiz:${quizId}:correct`)) || 0;
    const totalAll = quiz.seedTotal + total;
    const correctAll = quiz.seedCorrect + correctCount;
    const correctRate = totalAll > 0 ? Math.round((correctAll / totalAll) * 100) : 0;

    // 첫 풀이만 리워드 (unique 제약으로 중복 방지)
    const existing = await this.prisma.quizSolve.findUnique({
      where: { userId_quizId: { userId, quizId } },
    });
    let rewardKrw = 0;
    let balanceKrw = 0;
    const alreadySolved = !!existing;
    if (!existing) {
      await this.prisma.quizSolve.create({ data: { userId, quizId, correct } });
      const amount = correct ? rewardConfig.quizCorrectKrw : rewardConfig.quizWrongKrw;
      const r = await this.reward.credit(userId, amount, 'QUIZ', quiz.category);
      rewardKrw = r.earnedKrw;
      balanceKrw = r.balanceKrw;
    } else {
      const w = await this.prisma.wallet.findUnique({ where: { userId } });
      balanceKrw = Number(w?.balance ?? 0);
    }

    return {
      correct,
      answerIndex: quiz.answerIndex,
      explanation: quiz.explanation,
      correctRate,
      rewardKrw,
      balanceKrw,
      alreadySolved,
    };
  }

  /** 특정 문제에 대한 Q&A (RAG·웹 없이 문제 컨텍스트만). */
  async ask(
    quizId: string,
    question: string,
    history: { role: 'USER' | 'ASSISTANT'; content: string }[] = [],
  ): Promise<{ answer: string }> {
    const text = question.trim();
    if (!text) throw new BusinessException(HttpStatus.BAD_REQUEST, '질문을 입력해 주세요.');
    const quiz = await this.prisma.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) throw new BusinessException(HttpStatus.NOT_FOUND, '존재하지 않는 퀴즈입니다.');

    const options = quiz.options as string[];
    const optionsText = options.map((o, i) => `${i + 1}. ${o}`).join('\n');
    const system =
      '너는 청소년 경제 교육 도우미야. 아래 [문제]에 대해 학생이 궁금해하면 문제·보기·정답·해설을 근거로 ' +
      '청소년 눈높이에 맞춰 쉽고 친절하게 한국어로 설명해. 이 문제와 무관한 일반 질문이면 정중히 "이 문제에 대해 물어봐 주세요"라고 안내해. ' +
      '답변은 간결하게.\n\n' +
      `[문제]\n${quiz.question}\n\n[보기]\n${optionsText}\n\n[정답] ${quiz.answerIndex + 1}번\n\n[해설] ${quiz.explanation}`;

    const answer = await this.openRouter.chat(
      [
        { role: 'system', content: system },
        ...history.slice(-6).map((m) => ({
          role: (m.role === 'USER' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user', content: text },
      ],
      { maxTokens: 600 },
    );
    return { answer };
  }

  /** AI(OpenRouter)로 문제 생성 → DB 저장 → 반환. */
  async generate(
    userId: string,
    topic: string,
    difficulty: Difficulty,
    count: number,
  ): Promise<PublicQuiz[]> {
    const items = await this.openRouter.generateQuizzes({ topic, difficulty, count });
    const created: Quiz[] = [];
    for (const it of items) {
      created.push(
        await this.prisma.quiz.create({
          data: {
            category: it.category,
            question: it.question,
            options: it.options,
            answerIndex: it.answerIndex,
            explanation: it.explanation,
            difficulty,
            source: 'AI',
            recommended: false,
          },
        }),
      );
    }
    return created.map((q) => this.toPublic(q, false));
  }
}
