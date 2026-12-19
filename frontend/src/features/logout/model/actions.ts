'use server';

import { redirect } from 'next/navigation';

import { destroySession } from '@/entities/session';

/** Server action выхода: удаляет cookie сессии и ведёт на страницу входа. */
export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/login');
}
