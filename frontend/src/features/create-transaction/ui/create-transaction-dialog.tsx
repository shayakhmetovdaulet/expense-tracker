'use client';

import type { CategoryDto } from '@expense/shared';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';

import { CreateTransactionForm } from './create-transaction-form';

/** Кнопка «Добавить транзакцию» и модальное окно с формой. */
export function CreateTransactionDialog({ categories }: { categories: CategoryDto[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Добавить транзакцию
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Новая транзакция</DialogTitle>
          <DialogDescription>Запишите доход или расход</DialogDescription>
        </DialogHeader>
        {categories.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Чтобы добавить транзакцию, нужна хотя бы одна категория.{' '}
            <Link
              href="/categories"
              onClick={() => setOpen(false)}
              className="text-foreground underline underline-offset-4"
            >
              Создать категорию
            </Link>
          </p>
        ) : (
          <CreateTransactionForm categories={categories} onSuccess={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
