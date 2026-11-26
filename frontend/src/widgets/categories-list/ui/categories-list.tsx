import { Tags } from 'lucide-react';

import { CategoryIcon } from '@/entities/category';
import { getCategories } from '@/entities/category/server';
import { Card, CardContent } from '@/shared/ui/card';

/** Сетка категорий пользователя: иконка в цвете категории и название. */
export async function CategoriesList() {
  const categories = await getCategories();

  if (categories.length === 0) {
    return (
      <Card>
        <CardContent className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center">
          <Tags className="size-8" aria-hidden />
          <p className="text-foreground font-medium">Категорий пока нет</p>
          <p className="text-sm">Категории помогают группировать доходы и расходы</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Card className="py-4">
            <CardContent className="flex items-center gap-3">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: category.color }}
              >
                <CategoryIcon icon={category.icon} className="size-5" />
              </span>
              <span className="truncate font-medium">{category.name}</span>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
