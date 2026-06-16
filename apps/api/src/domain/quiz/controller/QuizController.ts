import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { QuizService } from '../service/QuizService';
import { QuizResponse } from '../dto/response/QuizResponse';
import { AnswerResultResponse } from '../dto/response/AnswerResultResponse';
import { SubmitAnswerRequest } from '../dto/request/SubmitAnswerRequest';
import { GenerateQuizRequest } from '../dto/request/GenerateQuizRequest';
import { AskQuizRequest } from '../dto/request/AskQuizRequest';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

/** 경제 퀴즈 (학습). */
@ApiTags('quiz')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'quiz', version: '1' })
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  /** 추천 퀴즈 목록 (+ 내가 푼 문제 표시). ids 쿼리로 특정 문제 조회. */
  @Get()
  async list(
    @CurrentUser() userId: string,
    @Query('ids') ids?: string,
  ): Promise<QuizResponse[]> {
    const quizzes = ids
      ? await this.quizService.getByIds(userId, ids.split(',').filter(Boolean))
      : await this.quizService.getRecommended(userId);
    return quizzes.map((q) => new QuizResponse(q));
  }

  /** AI 문제 생성 (주제·난이도) */
  @Post('generate')
  @HttpCode(HttpStatus.CREATED)
  async generate(
    @CurrentUser() userId: string,
    @Body() req: GenerateQuizRequest,
  ): Promise<QuizResponse[]> {
    const quizzes = await this.quizService.generate(userId, req.topic, req.difficulty, req.count);
    return quizzes.map((q) => new QuizResponse(q));
  }

  /** 이 문제에 대해 질문 (RAG·웹 없이 문제 컨텍스트만) */
  @Post(':id/ask')
  @HttpCode(HttpStatus.OK)
  async ask(@Param('id') id: string, @Body() req: AskQuizRequest) {
    return this.quizService.ask(id, req.question, req.history ?? []);
  }

  /** 정답 제출 → 채점 + 정답률 + 리워드 */
  @Post(':id/answer')
  @HttpCode(HttpStatus.OK)
  async answer(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Body() request: SubmitAnswerRequest,
  ): Promise<AnswerResultResponse> {
    return new AnswerResultResponse(
      await this.quizService.submitAnswer(userId, id, request.choice),
    );
  }
}
