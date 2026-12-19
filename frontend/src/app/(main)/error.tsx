'use client';

import { useEffect } from 'react';

import { ErrorState } from '@/shared/ui/error-state';

type MainErrorProps = {
  error: unknown;
  retry: () => void;
};

/** Ошибка при загрузке страницы приватной части (API недоступен, 5xx и т.п.). */
export default function MainError({ error, retry }: MainErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      title="Не удалось загрузить данные"
      description="Сервер не ответил или произошла ошибка. Проверьте соединение и попробуйте ещё раз."
      onRetry={retry}
      className="py-16"
    />
  );
}
