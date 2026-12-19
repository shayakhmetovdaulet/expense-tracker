'use client';

import { useTransition } from 'react';
import { LogOut } from 'lucide-react';

import { DropdownMenuItem } from '@/shared/ui/dropdown-menu';

import { logoutAction } from '../model/actions';

/** Пункт выпадающего меню «Выйти». */
export function LogoutMenuItem() {
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenuItem
      variant="destructive"
      disabled={isPending}
      onSelect={(event) => {
        // Не закрываем меню до редиректа, чтобы было видно состояние загрузки.
        event.preventDefault();
        startTransition(() => logoutAction());
      }}
    >
      <LogOut />
      {isPending ? 'Выходим…' : 'Выйти'}
    </DropdownMenuItem>
  );
}
