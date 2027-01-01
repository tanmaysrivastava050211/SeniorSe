interface ListingSkeletonGridProps {
  count?: number;
}

export function ListingSkeletonGrid({ count = 8 }: ListingSkeletonGridProps) {
  return (
    <div
      role="status"
      aria-label="Loading campus listings"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-sage-200 bg-white p-3.5 shadow-sm dark:border-ink-800 dark:bg-ink-900"
        >
          <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-sage-100 dark:bg-ink-800" />
          <div className="mt-3 h-3 w-1/3 animate-pulse rounded bg-sage-100 dark:bg-ink-800" />
          <div className="mt-2 h-4 w-4/5 animate-pulse rounded bg-sage-200 dark:bg-ink-700" />
          <div className="mt-4 flex items-center justify-between">
            <div className="h-5 w-1/3 animate-pulse rounded bg-sage-200 dark:bg-ink-700" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-sage-100 dark:bg-ink-800" />
          </div>
        </div>
      ))}
    </div>
  );
}
