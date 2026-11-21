import { Injectable } from '@nestjs/common';
import type { CreateExpenseInput } from '@expense/shared';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.expense.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 100,
    });
  }

  create(userId: string, input: CreateExpenseInput) {
    return this.prisma.expense.create({
      data: { ...input, userId },
    });
  }
}
