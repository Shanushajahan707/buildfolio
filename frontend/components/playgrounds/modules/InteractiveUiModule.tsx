"use client";

import { useMemo } from "react";
import type {
  PlaygroundInteractiveUiConfig,
  PlaygroundItem,
  PublicPlaygroundModule,
} from "@/types/playground";
import { useModuleState } from "@/lib/playgrounds/use-module-state";
import {
  formatMoney,
  ItemVisual,
  moduleButtonCls,
  moduleInputCls,
  modulePanelCls,
} from "./shared";

interface UiState {
  query: string;
  category: string;
  sort: "default" | "name" | "price-asc" | "price-desc";
  page: number;
  cart: Record<string, number>;
}

function isUiState(value: unknown): value is UiState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.query === "string" &&
    typeof record.category === "string" &&
    typeof record.sort === "string" &&
    typeof record.page === "number" &&
    typeof record.cart === "object" &&
    record.cart !== null
  );
}

function initialUiState(): UiState {
  return {
    query: "",
    category: "",
    sort: "default",
    page: 0,
    cart: {},
  };
}

export function InteractiveUiModule({
  projectSlug,
  playgroundSlug,
  module,
  onInteraction,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
}) {
  const config = module.config as PlaygroundInteractiveUiConfig;
  const options = config.options ?? {};
  const showSearch = options.searchable !== false;
  const showCategories =
    options.categoryFilter !== false &&
    config.items.some((item) => item.category);
  const showSort = options.sortable === true;
  const cartEnabled = options.cart === true;
  const pageSize =
    options.pageSize && options.pageSize > 0 ? options.pageSize : 0;

  const [state, setState, reset] = useModuleState<UiState>(
    projectSlug,
    playgroundSlug,
    module.id,
    initialUiState,
    isUiState,
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of config.items) {
      if (item.category) set.add(item.category);
    }
    return [...set].sort();
  }, [config.items]);

  const filtered = useMemo(() => {
    const query = state.query.trim().toLowerCase();
    let items = config.items.filter((item) => {
      if (state.category && item.category !== state.category) return false;
      if (!query) return true;
      const haystack = [item.name, item.description ?? "", item.category ?? ""]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
    if (state.sort === "name") {
      items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sort === "price-asc" || state.sort === "price-desc") {
      items = [...items].sort((a, b) => {
        const diff = (a.priceCents ?? 0) - (b.priceCents ?? 0);
        return state.sort === "price-asc" ? diff : -diff;
      });
    }
    return items;
  }, [config.items, state.query, state.category, state.sort]);

  const totalPages =
    pageSize > 0 ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const page = Math.min(state.page, totalPages - 1);
  const visible =
    pageSize > 0
      ? filtered.slice(page * pageSize, page * pageSize + pageSize)
      : filtered;

  const cartEntries = Object.entries(state.cart).filter(([, qty]) => qty > 0);
  const cartCount = cartEntries.reduce((sum, [, qty]) => sum + qty, 0);
  const cartTotal = cartEntries.reduce((sum, [id, qty]) => {
    const item = config.items.find((entry) => entry.id === id);
    return sum + (item?.priceCents ?? 0) * qty;
  }, 0);

  function patch(partial: Partial<UiState>) {
    setState((prev) => ({ ...prev, ...partial }));
    onInteraction?.("ui_interaction");
  }

  function setQuantity(item: PlaygroundItem, delta: number) {
    setState((prev) => {
      const current = prev.cart[item.id] ?? 0;
      const next = Math.max(0, current + delta);
      const cart = { ...prev.cart };
      if (next === 0) delete cart[item.id];
      else cart[item.id] = next;
      return { ...prev, cart };
    });
    onInteraction?.("cart_update");
  }

  return (
    <div
      className={`grid gap-6 ${cartEnabled ? "2xl:grid-cols-[minmax(0,1fr)_300px]" : ""}`}
    >
      <div className={`${modulePanelCls} min-w-0`}>
        <div className="flex flex-wrap items-center gap-3">
          {showSearch ? (
            <input
              type="search"
              value={state.query}
              onChange={(event) =>
                patch({ query: event.target.value, page: 0 })
              }
              placeholder={`Search ${config.datasetLabel ?? "items"}…`}
              aria-label="Search items"
              className={`${moduleInputCls} max-w-xs`}
            />
          ) : null}
          {showCategories ? (
            <select
              value={state.category}
              onChange={(event) =>
                patch({ category: event.target.value, page: 0 })
              }
              aria-label="Filter by category"
              className={`${moduleInputCls} w-auto`}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          ) : null}
          {showSort ? (
            <select
              value={state.sort}
              onChange={(event) =>
                patch({
                  sort: event.target.value as UiState["sort"],
                  page: 0,
                })
              }
              aria-label="Sort items"
              className={`${moduleInputCls} w-auto`}
            >
              <option value="default">Default order</option>
              <option value="name">Name</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className={`${moduleButtonCls} ml-auto text-xs`}
          >
            Reset demo
          </button>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            {filtered.length}{" "}
            {filtered.length === 1
              ? (config.datasetLabel ?? "item").replace(/s$/, "")
              : (config.datasetLabel ?? "items")}
          </span>
        </div>

        {visible.length === 0 ? (
          <p className="mt-8 text-center text-sm text-muted">
            No items match your filters. Try resetting the demo.
          </p>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {visible.map((item) => {
              const quantity = state.cart[item.id] ?? 0;
              return (
                <li
                  key={item.id}
                  className="flex flex-col rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-accent/50"
                >
                  <ItemVisual name={item.name} imageUrl={item.imageUrl} />
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-medium text-foreground">
                      {item.name}
                    </h4>
                    {item.priceCents !== undefined ? (
                      <span className="shrink-0 rounded-md border border-accent/30 bg-accent/10 px-2 py-0.5 font-mono text-[11px] text-accent">
                        {formatMoney(item.priceCents)}
                      </span>
                    ) : null}
                  </div>
                  {item.category ? (
                    <p className="mt-1.5">
                      <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                        {item.category}
                      </span>
                    </p>
                  ) : null}
                  {item.description ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">
                      {item.description}
                    </p>
                  ) : null}
                  {cartEnabled ? (
                    <div className="mt-auto flex items-center gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => setQuantity(item, -1)}
                        disabled={quantity === 0}
                        aria-label={`Remove one ${item.name}`}
                        className="grid h-7 w-7 place-items-center rounded-full border border-border text-sm text-foreground transition-colors hover:border-accent disabled:opacity-30"
                      >
                        −
                      </button>
                      <span
                        aria-live="polite"
                        className="w-8 text-center font-mono text-xs text-foreground"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(item, 1)}
                        aria-label={`Add one ${item.name}`}
                        className="grid h-7 w-7 place-items-center rounded-full border border-border text-sm text-foreground transition-colors hover:border-accent"
                      >
                        +
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {totalPages > 1 ? (
          <nav
            aria-label="Item pages"
            className="mt-6 flex items-center justify-center gap-3"
          >
            <button
              type="button"
              onClick={() => patch({ page: Math.max(0, page - 1) })}
              disabled={page === 0}
              className={moduleButtonCls}
            >
              ← Prev
            </button>
            <span className="font-mono text-xs text-muted">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() =>
                patch({ page: Math.min(totalPages - 1, page + 1) })
              }
              disabled={page >= totalPages - 1}
              className={moduleButtonCls}
            >
              Next →
            </button>
          </nav>
        ) : null}
      </div>

      {cartEnabled ? (
        <aside
          aria-label="Demo cart"
          className="h-fit rounded-2xl border border-border bg-surface/70 p-5 2xl:sticky 2xl:top-24"
        >
          <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Demo cart
          </h3>
          {cartEntries.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              Your cart is empty. Add items to try the flow.
            </p>
          ) : (
            <>
              <ul className="mt-3 space-y-2">
                {cartEntries.map(([id, qty]) => {
                  const item = config.items.find((entry) => entry.id === id);
                  if (!item) return null;
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-foreground">
                        {item.name} ×{qty}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted">
                        {item.priceCents !== undefined
                          ? formatMoney(item.priceCents * qty)
                          : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm text-muted">Total</span>
                <span className="font-mono text-sm text-foreground">
                  {formatMoney(cartTotal)}
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-4 text-muted">
                {cartCount} {cartCount === 1 ? "item" : "items"} — simulated
                only, no payment is processed.
              </p>
            </>
          )}
        </aside>
      ) : null}
    </div>
  );
}
