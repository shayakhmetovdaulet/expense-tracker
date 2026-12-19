import type { UserDto } from '@expense/shared';
import { unstable_rethrow } from 'next/navigation';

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
import { Skeleton } from '@/shared/ui/skeleton';

/** Профиль недоступен (ошибка API) — меню всё равно показываем, чтобы можно было выйти. */
async function loadUser(): Promise<UserDto | null> {
  try {
    return await getMe();
  } catch (error) {
    unstable_rethrow(error); // redirect('/login') при 401 — пропускаем дальше
    return null;
  }
}

/** Меню профиля: аватар, имя, email и «Выйти». */
export async function UserMenu() {
  const user = await loadUser();
  const name = user?.name ?? 'Профиль';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Меню профиля">
          <UserAvatar name={user?.name ?? ''} className="size-8" />
          <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 font-normal">
          <UserAvatar name={user?.name ?? ''} className="size-9" />
          <div className="grid min-w-0">
            <span className="truncate text-sm font-medium">{name}</span>
            <span className="text-muted-foreground truncate text-xs">
              {user?.email ?? 'Не удалось загрузить профиль'}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <LogoutMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserMenuSkeleton() {
  return (
    <div className="flex h-10 items-center gap-2 px-2">
      <Skeleton className="size-8 rounded-full" />
      <Skeleton className="hidden h-4 w-24 sm:block" />
    </div>
  );
}
