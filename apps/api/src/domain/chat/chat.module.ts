import { Module } from '@nestjs/common';
import { ChatController } from './controller/ChatController';
import { ChatService } from './service/ChatService';
import { RagIngestService } from './service/RagIngestService';

// Prisma/Redis/NewsRssClient/OpenRouterClient/QdrantStore 는 전역 CoreModule 제공.
@Module({
  controllers: [ChatController],
  providers: [ChatService, RagIngestService],
})
export class ChatModule {}
