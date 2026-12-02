'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Tags, Wallet, type LucideIcon } from 'lucide-react';

import { cn } from '@/shared/lib/utils';

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Транзакции', icon: ArrowLeftRight },
  { href: '/categories', label: 'Категории', icon: Tags },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

/**
 * Главное меню приложения. На десктопе — боковая колонка,
 * на мобильных — горизонтальная полоса под шапкой.
 */
export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="bg-muted/40 border-b md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0">
      <Link href="/" className="hidden h-14 items-center gap-2 border-b px-5 font-semibold md:flex">
        <Wallet className="size-5" aria-hidden />
        Expense Tracker
      </Link>
      <nav aria-label="Главное меню" className="flex gap-1 p-2 md:flex-col md:p-3">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
