'use client';

import { registerFormSchema, type RegisterFormValues } from '@expense/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';

import { registerAction } from '../model/actions';

const linkClass = 'underline underline-offset-4 hover:text-foreground';

export function RegisterForm() {
  const [serverError, setServerError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(({ name, email, password }) => {
    setServerError(undefined);
    startTransition(async () => {
      const result = await registerAction({ name, email, password });
      if (result?.error) setServerError(result.error);
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <FormField
        id="name"
        label="Имя"
        autoComplete="name"
        error={errors.name && 'Введите имя (до 100 символов)'}
        {...register('name')}
      />
      <FormField
        id="email"
        type="email"
        label="Email"
        autoComplete="email"
        error={errors.email && 'Введите корректный email'}
        {...register('email')}
      />
      <FormField
        id="password"
        type="password"
        label="Пароль"
        autoComplete="new-password"
        error={errors.password && 'Пароль должен содержать от 8 до 128 символов'}
        {...register('password')}
      />
      <div className="grid gap-2">
        <div className="flex items-start gap-2">
          <input
            id="acceptTerms"
            type="checkbox"
            className="mt-[3px] size-3.5 shrink-0 accent-neutral-900"
            aria-invalid={errors.acceptTerms ? true : undefined}
            {...register('acceptTerms')}
          />
          <label htmlFor="acceptTerms" className="text-muted-foreground text-sm leading-snug">
            Согласен с{' '}
            <Link href="/terms" target="_blank" className={linkClass}>
              пользовательским соглашением
            </Link>{' '}
            и{' '}
            <Link href="/privacy" target="_blank" className={linkClass}>
              политикой обработки данных
            </Link>
          </label>
        </div>
        {errors.acceptTerms && (
          <p className="text-destructive text-sm">Необходимо принять условия, чтобы продолжить</p>
        )}
      </div>
      {serverError && (
        <p role="alert" className="text-destructive text-sm">
          {serverError}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
      </Button>
    </form>
  );
}
