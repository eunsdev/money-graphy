import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ChatService } from '../service/ChatService';
import { RagIngestService } from '../service/RagIngestService';
import { SendMessageRequest } from '../dto/request/SendMessageRequest';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

@ApiTags('chat')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'chat', version: '1' })
export class ChatController {
  constructor(
    private readonly chat: ChatService,
    private readonly ingest: RagIngestService,
  ) {}

  /** 활성 세션 조회/생성. 신규면 온보딩(환영 + 추천 질문 3개) 동봉. */
  @Post('session')
  @HttpCode(HttpStatus.OK)
  async session(@CurrentUser() userId: string) {
    const { session, isNew } = await this.chat.getOrCreateSession(userId);
    const onboarding = isNew ? await this.chat.onboarding() : null;
    return { sessionId: session.id, isNew, onboarding };
  }

  /** 대화 내역 */
  @Get('session/:id/messages')
  messages(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.chat.listMessages(userId, id);
  }

  /** 질문 → RAG 답변 */
  @Post('session/:id/message')
  @HttpCode(HttpStatus.OK)
  send(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Body() body: SendMessageRequest,
  ) {
    return this.chat.sendMessage(userId, id, body.content);
  }

  /** 질문 → RAG 답변 (SSE 스트리밍). @Res 사용 → ResponseInterceptor 우회. */
  @Post('session/:id/stream')
  async stream(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Body() body: SendMessageRequest,
    @Res() res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    try {
      const { message, sources, followups } = await this.chat.streamAnswer(
        userId,
        id,
        body.content,
        (token) => res.write(`data: ${JSON.stringify({ token })}\n\n`),
      );
      res.write(
        `event: done\ndata: ${JSON.stringify({ id: message.id, createdAt: message.createdAt, sources, followups })}\n\n`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : '답변 생성에 실패했어요.';
      res.write(`event: error\ndata: ${JSON.stringify({ message: msg })}\n\n`);
    } finally {
      res.end();
    }
  }

  /** 마지막 답변 재생성 (SSE 스트리밍) */
  @Post('session/:id/regenerate')
  async regenerate(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    try {
      const { message, sources, followups } = await this.chat.regenerateStream(userId, id, (token) =>
        res.write(`data: ${JSON.stringify({ token })}\n\n`),
      );
      res.write(
        `event: done\ndata: ${JSON.stringify({ id: message.id, createdAt: message.createdAt, sources, followups })}\n\n`,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : '재생성에 실패했어요.';
      res.write(`event: error\ndata: ${JSON.stringify({ message: msg })}\n\n`);
    } finally {
      res.end();
    }
  }

  /** 채팅 초기화 (세션 삭제) */
  @Delete('session/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reset(@CurrentUser() userId: string, @Param('id') id: string): Promise<void> {
    await this.chat.deleteSession(userId, id);
  }

  /** 인제스트 상태 */
  @Get('status')
  async status() {
    return {
      vectorCount: await this.ingest.vectorCount(),
      lastIngestAt: await this.ingest.lastIngestAt(),
    };
  }

  /** (개발/관리) 인제스트 즉시 실행 */
  @Post('ingest')
  @HttpCode(HttpStatus.OK)
  runIngest() {
    return this.ingest.ingest();
  }
}
