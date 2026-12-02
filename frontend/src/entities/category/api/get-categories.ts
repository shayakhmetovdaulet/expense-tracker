import type { CategoryDto } from '@expense/shared';
import { cache } from 'react';

import { authFetch } from '@/shared/api/server';

/**
 * Все категории текущего пользователя.
 * cache(): несколько виджетов на одной странице делают один запрос к API за рендер.
 */
export const getCategories = cache((): Promise<CategoryDto[]> =>
  authFetch<CategoryDto[]>('/categories'),
);
