import { Body, Controller, Get, Post } from '@nestjs/common';
import { createExpenseSchema, type CreateExpenseInput } from '@expense/shared';

import { UserId } from '../common/decorators/user-id.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  findAll(@UserId() userId: string) {
    return this.expenses.findAll(userId);
  }

  @Post()
  create(
    @UserId() userId: string,
    @Body(new ZodValidationPipe(createExpenseSchema)) input: CreateExpenseInput,
  ) {
    return this.expenses.create(userId, input);
  }
}
