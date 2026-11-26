import Link from 'next/link';
import { Suspense } from 'react';
import { Wallet } from 'lucide-react';

import { UserMenu, UserMenuSkeleton } from './user-menu';

/**
 * Шапка приложения: логотип (на мобильных) и меню профиля.
 * Профиль грузится в Suspense, чтобы каркас и меню навигации не ждали /users/me.
 */
export function AppHeader() {
  return (
    <header className="bg-background/95 sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b px-4 backdrop-blur md:justify-end md:px-6">
      <Link href="/" className="flex items-center gap-2 font-semibold md:hidden">
        <Wallet className="size-5" aria-hidden />
        Expense Tracker
      </Link>

      <Suspense fallback={<UserMenuSkeleton />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}
