export function formatMoney(cents: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-300" />
      Simulated demo
    </span>
  );
}

export function ItemVisual({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl?: string;
}) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={name}
        className="mb-3 h-28 w-full rounded-lg object-cover"
        loading="lazy" decoding="async"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="mb-3 flex h-28 w-full items-center justify-center rounded-lg border border-border/60 bg-gradient-to-br from-raised/80 to-background"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        className="h-8 w-8 text-muted/50"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25l-9-5.25-9 5.25v7.5l9 5.25 9-5.25v-7.5z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3.75 8.25L12 13l8.25-4.75"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 13v9" />
      </svg>
    </div>
  );
}

export const modulePanelCls =
  "rounded-2xl border border-border bg-surface/70 p-5 sm:p-6";

export const moduleInputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";

export const moduleButtonCls =
  "rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40";

export const modulePrimaryCls =
  "rounded-full bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";
