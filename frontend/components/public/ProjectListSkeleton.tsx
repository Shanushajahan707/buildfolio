function SkeletonCard({ tall = false }: { tall?: boolean }) {
  return (
    <article className="relative overflow-hidden border border-border bg-surface/80 p-5">
      <div className="absolute inset-y-0 left-0 w-1 bg-raised" aria-hidden="true" />
      <div className="flex flex-col gap-5 pl-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <div className="h-3 w-8 animate-pulse rounded bg-raised" />
            <div className="h-px w-8 bg-border" />
            <div className="h-3 w-24 animate-pulse rounded bg-raised" />
          </div>
          <div
            className={`mt-4 animate-pulse rounded-xl bg-raised ${
              tall ? "h-9 w-2/3" : "h-6 w-1/2"
            }`}
          />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-raised" />
          {tall ? <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-raised" /> : null}
          <div className="mt-5 flex gap-2">
            {[0, 1, 2].map((chip) => (
              <div
                key={chip}
                className="h-6 w-16 animate-pulse rounded-full border border-border bg-raised"
              />
            ))}
          </div>
        </div>
        <div className="h-4 w-24 animate-pulse rounded bg-raised" />
      </div>
    </article>
  );
}

export function ProjectsGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} tall={index === 0} />
      ))}
    </div>
  );
}
