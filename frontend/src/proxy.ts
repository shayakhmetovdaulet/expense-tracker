import { NextResponse, type NextRequest } from 'next/server';

import { SESSION_COOKIE } from '@/shared/api';

/** Маршруты, доступные без входа. Всё остальное — приватное по умолчанию. */
const PUBLIC_PATHS = ['/login', '/register', '/terms', '/privacy'];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Оптимистичная защита: без cookie сессии любой непубличный маршрут ведёт на /login.
 * Валидность токена проверяет backend; при 401 authFetch тоже уводит на /login.
 */
export function proxy(request: NextRequest) {
  if (isPublic(request.nextUrl.pathname) || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  // Не трогаем внутренности Next и статические файлы (всё, что с расширением).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
