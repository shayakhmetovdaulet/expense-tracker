import { NextResponse, type NextRequest } from 'next/server';

import { SESSION_COOKIE } from '@/entities/session';

/**
 * Оптимистичная защита приватных маршрутов: без cookie сессии — на /login.
 * Валидность токена проверяет backend; при 401 authFetch тоже уводит на /login.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/categories/:path*'],
};
