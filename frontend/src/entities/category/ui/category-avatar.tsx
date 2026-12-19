import type { CategoryDto } from '@expense/shared';

import { cn } from '@/shared/lib/utils';

import { CategoryIcon } from './category-icon';

const SIZES = {
  sm: { box: 'size-5', icon: 'size-3' },
  md: { box: 'size-6', icon: 'size-3.5' },
  lg: { box: 'size-10', icon: 'size-5' },
} as const;

type CategoryAvatarProps = {
  category: Pick<CategoryDto, 'color' | 'icon'>;
  size?: keyof typeof SIZES;
  className?: string;
};

/** Кружок в цвете категории с её иконкой. */
export function CategoryAvatar({ category, size = 'md', className }: CategoryAvatarProps) {
  const { box, icon } = SIZES[size];
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full text-white',
        box,
        className,
      )}
      style={{ backgroundColor: category.color }}
    >
      <CategoryIcon icon={category.icon} className={icon} />
    </span>
  );
}
