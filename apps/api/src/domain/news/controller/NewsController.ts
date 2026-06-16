import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { NewsService } from '../service/NewsService';
import { NewsResponse } from '../dto/response/NewsResponse';

/** 경제 뉴스 (공개 — 인증 불필요). */
@ApiTags('news')
@Controller({ path: 'news', version: '1' })
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  /** 경제 뉴스 목록 (RSS 수집, 페이지네이션) */
  @Get()
  @ApiQuery({ name: 'page', required: false, example: 0 })
  @ApiQuery({ name: 'size', required: false, example: 20 })
  async list(
    @Query('page', new DefaultValuePipe(0), ParseIntPipe) page: number,
    @Query('size', new DefaultValuePipe(20), ParseIntPipe) size: number,
  ): Promise<NewsResponse[]> {
    const articles = await this.newsService.getPage(page, Math.min(size, 30));
    return articles.map((a) => new NewsResponse(a));
  }
}
