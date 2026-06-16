import { ApiProperty } from '@nestjs/swagger';
import { NewsArticle } from '../../../../infrastructure/external/NewsRssClient';

/** 경제 뉴스 기사 응답. */
export class NewsResponse {
  @ApiProperty({ description: '식별자(기사 URL)' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ example: '연합뉴스' })
  press: string;

  @ApiProperty({ description: '원문 링크' })
  url: string;

  @ApiProperty({ nullable: true, format: 'date-time' })
  publishedAt: string | null;

  @ApiProperty({ nullable: true })
  thumbnailUrl: string | null;

  constructor(a: NewsArticle) {
    this.id = a.url;
    this.title = a.title;
    this.press = a.press;
    this.url = a.url;
    this.publishedAt = a.publishedAt;
    this.thumbnailUrl = a.thumbnailUrl;
  }
}
