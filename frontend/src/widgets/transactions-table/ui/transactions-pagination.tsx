import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/shared/ui/button';

type TransactionsPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  /** Ссылка на страницу с номером n. */
  hrefFor: (page: number) => string;
};

/** Навигация по страницам: «Показано 11–20 из 35» и кнопки «Назад»/«Вперёд». */
export function TransactionsPagination({
  page,
  pageSize,
  total,
  hrefFor,
}: TransactionsPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Страницы транзакций"
      className="flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-muted-foreground text-sm">
        Показано {from}–{to} из {total}
      </p>
      <div className="flex items-center gap-2">
        <PageButton href={page > 1 ? hrefFor(page - 1) : null} label="Назад">
          <ChevronLeft />
          Назад
        </PageButton>
        <span className="text-sm tabular-nums">
          {page} / {totalPages}
        </span>
        <PageButton href={page < totalPages ? hrefFor(page + 1) : null} label="Вперёд">
          Вперёд
          <ChevronRight />
        </PageButton>
      </div>
    </nav>
  );
}

function PageButton({
  href,
  label,
  children,
}: {
  href: string | null;
  label: string;
  children: React.ReactNode;
}) {
  if (!href) {
    return (
      <Button variant="outline" size="sm" disabled aria-label={label}>
        {children}
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={href} aria-label={label}>
        {children}
      </Link>
    </Button>
  );
}
