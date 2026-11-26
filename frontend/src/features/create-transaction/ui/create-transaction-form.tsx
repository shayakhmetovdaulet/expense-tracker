'use client';

import { createTransactionSchema, type CategoryDto, type TransactionType } from '@expense/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { CategoryIcon } from '@/entities/category';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';

import { createTransactionAction } from '../model/actions';

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'EXPENSE', label: 'Расход' },
  { value: 'INCOME', label: 'Доход' },
];

/** Сегодняшняя дата в локальном поясе пользователя в формате YYYY-MM-DD. */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

type CreateTransactionFormProps = {
  categories: CategoryDto[];
  /** Вызывается после успешного сохранения (например, чтобы закрыть диалог). */
  onSuccess?: () => void;
};

export function CreateTransactionForm({ categories, onSuccess }: CreateTransactionFormProps) {
  const [serverError, setServerError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: {
      type: 'EXPENSE',
      amount: '',
      date: today(),
      categoryId: '',
      description: '',
    },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(undefined);
    startTransition(async () => {
      const result = await createTransactionAction(values);
      if (result.error) {
        setServerError(result.error);
        return;
      }
      reset();
      onSuccess?.();
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <div
            role="radiogroup"
            aria-label="Тип транзакции"
            className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1"
          >
            {TYPE_OPTIONS.map((option) => {
              const selected = field.value === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => field.onChange(option.value)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                    selected
                      ? cn(
                          'bg-background shadow-sm',
                          option.value === 'INCOME' ? 'text-emerald-600' : 'text-red-600',
                        )
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          label="Сумма"
          placeholder="0,00"
          error={errors.amount && 'Введите сумму больше нуля (до 2 знаков после запятой)'}
          {...register('amount')}
        />
        <FormField
          id="date"
          type="date"
          label="Дата"
          error={errors.date && 'Укажите дату'}
          {...register('date')}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="categoryId">Категория</Label>
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                id="categoryId"
                className="w-full"
                aria-invalid={errors.categoryId ? true : undefined}
              >
                <SelectValue placeholder="Выберите категорию" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <span
                      className="flex size-5 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: category.color }}
                    >
                      <CategoryIcon icon={category.icon} className="size-3 text-white" />
                    </span>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.categoryId && <p className="text-destructive text-sm">Выберите категорию</p>}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="description">
          Описание <span className="text-muted-foreground font-normal">(необязательно)</span>
        </Label>
        <Textarea
          id="description"
          rows={2}
          maxLength={500}
          placeholder="Например, продукты в супермаркете"
          aria-invalid={errors.description ? true : undefined}
          {...register('description')}
        />
        {errors.description && <p className="text-destructive text-sm">Не длиннее 500 символов</p>}
      </div>

      {serverError && (
        <p role="alert" className="text-destructive text-sm">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? 'Сохраняем…' : 'Добавить'}
      </Button>
    </form>
  );
}
