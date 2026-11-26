import { Suspense } from 'react';

import { CategoriesList, CategoriesListSkeleton } from '@/widgets/categories-list';
import { SectionErrorBoundary } from '@/shared/ui/section-error-boundary';

/** Страница категорий: список категорий пользователя. */
export function CategoriesPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Категории</h1>
      <SectionErrorBoundary title="Не удалось загрузить категории">
        <Suspense fallback={<CategoriesListSkeleton />}>
          <CategoriesList />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
