'use client';

import { loginSchema, type LoginInput } from '@expense/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';

import { loginAction } from '../model/actions';

export function LoginForm() {
  const [serverError, setServerError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(undefined);
    startTransition(async () => {
      const result = await loginAction(values);
      if (result?.error) setServerError(result.error);
    });
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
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
        autoComplete="current-password"
        error={errors.password && 'Введите пароль'}
        {...register('password')}
      />
      {serverError && (
        <p role="alert" className="text-destructive text-sm">
          {serverError}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Входим…' : 'Войти'}
      </Button>
    </form>
  );
}
