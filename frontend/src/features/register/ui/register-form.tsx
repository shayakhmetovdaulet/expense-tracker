'use client';

import { registerSchema, type RegisterInput } from '@expense/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';

import { registerAction } from '../model/actions';

export function RegisterForm() {
  const [serverError, setServerError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    setServerError(undefined);
    startTransition(async () => {
      const result = await registerAction(values);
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
