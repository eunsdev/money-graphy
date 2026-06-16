import { Module } from '@nestjs/common';
import { NewsController } from './controller/NewsController';
import { NewsService } from './service/NewsService';

// NewsRssClient 는 전역 CoreModule 에서 제공.
@Module({
  controllers: [NewsController],
  providers: [NewsService],
})
export class NewsModule {}
