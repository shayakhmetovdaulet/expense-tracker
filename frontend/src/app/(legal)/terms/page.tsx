import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Пользовательское соглашение' };

export default function TermsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Пользовательское соглашение</h1>
      <p className="text-muted-foreground mt-4">
        Здесь будет текст пользовательского соглашения трекера расходов.
      </p>
    </>
  );
}
