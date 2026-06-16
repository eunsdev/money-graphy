import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { HoldingService } from '../service/HoldingService';
import { HoldingResponse } from '../dto/response/HoldingResponse';
import { JwtAuthGuard } from '../../../global/guard/JwtAuthGuard';
import { CurrentUser } from '../../../global/decorator/CurrentUser';

@ApiTags('holding')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller({ path: 'holdings', version: '1' })
export class HoldingController {
  constructor(private readonly holdingService: HoldingService) {}

  /** 내 보유 코인 목록 */
  @Get()
  async list(@CurrentUser() userId: string): Promise<HoldingResponse[]> {
    const holdings = await this.holdingService.list(userId);
    return holdings.map((h) => new HoldingResponse(h));
  }
}
