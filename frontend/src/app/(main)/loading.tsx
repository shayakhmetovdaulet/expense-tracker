import { Skeleton } from '@/shared/ui/skeleton';

export default function MainLoading() {
  return (
    <div className="grid gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
