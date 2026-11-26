import type { CategoryDto } from '@expense/shared';

import { cn } from '@/shared/lib/utils';

import { CategoryIcon } from './category-icon';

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
      <span
        className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
        style={{ backgroundColor: category.color }}
      >
        <CategoryIcon icon={category.icon} className="size-3.5" />
      </span>
      <span className="truncate">{category.name}</span>
    </span>
  );
}
