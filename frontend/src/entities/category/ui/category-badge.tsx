import type { CategoryDto } from '@expense/shared';

import { cn } from '@/shared/lib/utils';

import { CategoryAvatar } from './category-avatar';

type CategoryBadgeProps = {
  category: Pick<CategoryDto, 'name' | 'color' | 'icon'> | undefined;
  className?: string;
};

/** Компактная метка категории: иконка в цвете категории + имя. */
export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  if (!category) {
    return <span className={cn('text-muted-foreground text-sm', className)}>Без категории</span>;
  }

  return (
    <span className={cn('inline-flex items-center gap-2 text-sm', className)}>
      <CategoryAvatar category={category} />
      <span className="truncate">{category.name}</span>
    </span>
  );
}
