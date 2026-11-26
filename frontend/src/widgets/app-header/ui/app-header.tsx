import Link from 'next/link';
import { Wallet } from 'lucide-react';

import { LogoutMenuItem } from '@/features/logout';
import { UserAvatar } from '@/entities/user';
import { getMe } from '@/entities/user/server';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

/** Шапка приложения: логотип (на мобильных) и меню профиля. */
export async function AppHeader() {
  const user = await getMe();

  return (
    <header className="bg-background/95 sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b px-4 backdrop-blur md:justify-end md:px-6">
      <Link href="/" className="flex items-center gap-2 font-semibold md:hidden">
        <Wallet className="size-5" aria-hidden />
        Expense Tracker
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Меню профиля">
            <UserAvatar name={user.name} className="size-8" />
            <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">
              {user.name}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="flex items-center gap-3 font-normal">
            <UserAvatar name={user.name} className="size-9" />
            <div className="grid min-w-0">
              <span className="truncate text-sm font-medium">{user.name}</span>
              <span className="text-muted-foreground truncate text-xs">{user.email}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <LogoutMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
