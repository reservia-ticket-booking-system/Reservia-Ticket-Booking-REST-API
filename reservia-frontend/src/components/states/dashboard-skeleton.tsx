import { Skeleton } from "@/components/ui/skeleton";

type DashboardSkeletonProps = { grid?: string; spans?: string[] };

export function DashboardSkeleton({
  grid = "grid-cols-2 lg:grid-cols-4",
  spans = ["", "", "", ""],
}: DashboardSkeletonProps) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading</span>
      <Skeleton className="h-12 max-w-72" />
      <div className={`grid gap-4 lg:gap-6 ${grid}`}>
        {spans.map((span, index) => (
          <Skeleton key={index} className={`h-40 rounded-card ${span}`} />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Skeleton className="h-96 rounded-card xl:col-span-8" />
        <Skeleton className="h-96 rounded-card xl:col-span-4" />
      </div>
    </div>
  );
}
