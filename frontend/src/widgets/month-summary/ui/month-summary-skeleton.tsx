import { Skeleton } from '@/shared/ui/skeleton';

export function MonthSummarySkeleton() {
  return (
    <div className="grid gap-3">
      <Skeleton className="h-4 w-32" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
