import type { ComponentProps } from 'react';

import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';

interface FormFieldProps extends ComponentProps<typeof Input> {
  label: string;
  error?: string;
}

/** Поле формы: подпись + input + текст ошибки валидации. */
export function FormField({ label, error, id, ...props }: FormFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={error ? true : undefined} {...props} />
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}
