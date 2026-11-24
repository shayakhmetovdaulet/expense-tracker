import type { ReactNode } from 'react';

export default function LegalLayout({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-2xl p-6">{children}</main>;
}
