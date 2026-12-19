'use client';

import { catchError, type ErrorInfo } from 'next/error';

import { ErrorState } from './error-state';

type SectionErrorFallbackProps = { title: string };

function SectionErrorFallback({ title }: SectionErrorFallbackProps, { retry }: ErrorInfo) {
  return (
    <ErrorState
      title={title}
      description="Сервер не ответил или произошла ошибка."
      onRetry={retry}
    />
  );
}

/**
 * Граница ошибок для отдельного блока страницы: падение одного виджета
 * не ломает остальные. redirect()/notFound() пропускает дальше (catchError из Next).
 */
export const SectionErrorBoundary = catchError(SectionErrorFallback);
