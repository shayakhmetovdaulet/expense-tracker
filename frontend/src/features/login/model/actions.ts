'use server';

import { loginSchema, type AuthResponse, type LoginInput } from '@expense/shared';
import { redirect } from 'next/navigation';

import { createSession } from '@/entities/session';
import { apiFetch, ApiError, getApiErrorMessage } from '@/shared/api';

export interface ActionState {
  error?: string;
}

/** Server action входа: валидирует данные, логинит через API, кладёт токен в cookie. */
export async function loginAction(input: LoginInput): Promise<ActionState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: 'Проверьте введённые данные' };

  try {
    const { accessToken } = await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    await createSession(accessToken);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { error: 'Неверный email или пароль' };
    }
    return { error: getApiErrorMessage(error, 'Не удалось войти. Попробуйте позже') };
  }

  redirect('/');
}
