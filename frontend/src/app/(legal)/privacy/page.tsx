import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Политика обработки данных' };

export default function PrivacyPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Политика обработки данных</h1>
      <p className="text-muted-foreground mt-4">
        Здесь будет текст политики обработки персональных данных.
      </p>
    </>
  );
}
