'use client';

import { CATEGORY_ICONS, createCategorySchema } from '@expense/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { CATEGORY_ICON_LABELS, CategoryAvatar, CategoryIcon } from '@/entities/category';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';

import { createCategoryAction } from '../model/actions';
import { CATEGORY_COLORS } from '../model/palette';

/** Общий вид «плитки» выбора (цвет или иконка). */
const optionClass =
  'focus-visible:ring-ring/50 flex items-center justify-center rounded-md outline-none focus-visible:ring-[3px]';

export function CreateCategoryForm({ onSuccess }: { onSuccess?: () => void }) {
  const [serverError, setServerError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createCategorySchema),
    defaultValues: { name: '', color: CATEGORY_COLORS[0], icon: 'tag' },
  });
  const [name, color, icon] = useWatch({ control, name: ['name', 'color', 'icon'] });

  const onSubmit = handleSubmit((values) => {
    setServerError(undefined);
    startTransition(async () => {
      const result = await createCategoryAction(values);
      if (result.error) {
        setServerError(result.error);
        return;
      }
      reset();
      onSuccess?.();
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-5" noValidate>
      <div className="bg-muted/50 flex items-center gap-3 rounded-lg p-3" aria-hidden>
        <CategoryAvatar category={{ color, icon }} size="lg" />
        <span className="truncate font-medium">{name.trim() || 'Новая категория'}</span>
      </div>

      <FormField
        id="name"
        label="Название"
        placeholder="Например, Продукты"
        maxLength={50}
        autoComplete="off"
        error={errors.name && 'Введите название (до 50 символов)'}
        {...register('name')}
      />

      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Цвет</legend>
            <div role="radiogroup" aria-label="Цвет" className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((preset) => {
                const selected = field.value.toUpperCase() === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={preset}
                    onClick={() => field.onChange(preset)}
                    className={cn(optionClass, 'size-8 rounded-full text-white')}
                    style={{ backgroundColor: preset }}
                  >
                    {selected && <Check className="size-4" />}
                  </button>
                );
              })}
              <label
                className={cn(
                  optionClass,
                  'relative size-8 cursor-pointer overflow-hidden rounded-full border',
                )}
                title="Свой цвет"
              >
                <span className="sr-only">Свой цвет</span>
                <span
                  className="size-full"
                  style={{
                    background:
                      'conic-gradient(#ef4444, #f59e0b, #22c55e, #0ea5e9, #a855f7, #ef4444)',
                  }}
                />
                <input
                  type="color"
                  value={field.value}
                  onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
              </label>
            </div>
            {errors.color && <p className="text-destructive text-sm">Выберите цвет</p>}
          </fieldset>
        )}
      />

      <Controller
        control={control}
        name="icon"
        render={({ field }) => (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Иконка</legend>
            <div role="radiogroup" aria-label="Иконка" className="grid grid-cols-10 gap-1">
              {CATEGORY_ICONS.map((key) => {
                const selected = field.value === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={CATEGORY_ICON_LABELS[key]}
                    title={CATEGORY_ICON_LABELS[key]}
                    onClick={() => field.onChange(key)}
                    className={cn(
                      optionClass,
                      'aspect-square border transition-colors',
                      selected
                        ? 'border-transparent text-white'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                    style={selected ? { backgroundColor: color } : undefined}
                  >
                    <CategoryIcon icon={key} className="size-4" />
                  </button>
                );
              })}
            </div>
            {errors.icon && <p className="text-destructive text-sm">Выберите иконку</p>}
          </fieldset>
        )}
      />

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
