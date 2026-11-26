import type { CategoryDto } from '@expense/shared';

import { authFetch } from '@/shared/api/server';

/** Все категории текущего пользователя. */
export function getCategories(): Promise<CategoryDto[]> {
  return authFetch<CategoryDto[]>('/categories');
}
