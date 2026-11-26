import { Suspense } from 'react';

import { CategoriesList, CategoriesListSkeleton } from '@/widgets/categories-list';
import { CreateCategoryDialog } from '@/features/create-category';
import { SectionErrorBoundary } from '@/shared/ui/section-error-boundary';

/** Страница категорий: добавление и список категорий пользователя. */
export function CategoriesPage() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Категории</h1>
        <CreateCategoryDialog />
      </div>
      <SectionErrorBoundary title="Не удалось загрузить категории">
        <Suspense fallback={<CategoriesListSkeleton />}>
          <CategoriesList />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
