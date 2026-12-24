import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { HealthResponse } from '@expense/shared';

import { Public } from '../auth/decorators/public.decorator';
import { apiRef } from '../common/swagger/api-schemas';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({
    summary: 'Проверка работоспособности',
    description:
      'Публичный. Пингует БД: при недоступной БД ответ всё равно 200, но `database: down`.',
  })
  @ApiOkResponse({ description: 'Сервер работает.', schema: apiRef('HealthResponse') })
  async check(): Promise<HealthResponse> {
    let database: HealthResponse['database'] = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }
    return { status: 'ok', database, timestamp: new Date().toISOString() };
  }
}
