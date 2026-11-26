import { Skeleton } from '@/shared/ui/skeleton';

export function CategoriesListSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-18 rounded-xl" />
      ))}
    </div>
  );
}
