import { CategoriesList } from '@/widgets/categories-list';

/** Страница категорий: список категорий пользователя. */
export function CategoriesPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Категории</h1>
      <CategoriesList />
    </div>
  );
}
