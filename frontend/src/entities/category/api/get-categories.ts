import type { CategoryDto } from '@expense/shared';

import { authFetch } from '@/entities/session';

/** Все категории текущего пользователя. */
export function getCategories(): Promise<CategoryDto[]> {
  return authFetch<CategoryDto[]>('/categories');
}
