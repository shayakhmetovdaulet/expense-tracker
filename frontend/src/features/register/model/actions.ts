'use server';

import { registerSchema, type AuthResponse, type RegisterInput } from '@expense/shared';
import { redirect } from 'next/navigation';

import { createSession } from '@/entities/session';
import { apiFetch, ApiError, getApiErrorMessage } from '@/shared/api';

export interface ActionState {
  error?: string;
}

/** Server action регистрации: создаёт пользователя через API и сразу открывает сессию. */
export async function registerAction(input: RegisterInput): Promise<ActionState> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { error: 'Проверьте введённые данные' };

  try {
    const { accessToken } = await apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    await createSession(accessToken);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return { error: 'Пользователь с таким email уже существует' };
    }
    return { error: getApiErrorMessage(error, 'Не удалось зарегистрироваться. Попробуйте позже') };
  }

  redirect('/');
}
