"use client";

import { useMemo } from "react";
import type {
  PlaygroundEcommerceConfig,
  PlaygroundItem,
  PublicPlaygroundModule,
} from "@/types/playground";
import { useModuleState } from "@/lib/playgrounds/use-module-state";
import {
  DemoBadge,
  formatMoney,
  ItemVisual,
  moduleButtonCls,
  moduleInputCls,
  modulePanelCls,
  modulePrimaryCls,
} from "./shared";

interface CartLine {
  productId: string;
  quantity: number;
}

interface OrderInfo {
  orderId: string;
  placedAt: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  couponCode: string | null;
  itemCount: number;
}

interface EcommerceState {
  query: string;
  category: string;
  cart: CartLine[];
  couponInput: string;
  appliedCoupon: string | null;
  couponError: string | null;
  step: "browse" | "checkout" | "confirmation";
  order: OrderInfo | null;
}

function isEcommerceState(value: unknown): value is EcommerceState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.query === "string" &&
    typeof record.category === "string" &&
    Array.isArray(record.cart) &&
    typeof record.step === "string" &&
    (record.order === null || typeof record.order === "object")
  );
}

function initialEcommerceState(): EcommerceState {
  return {
    query: "",
    category: "",
    cart: [],
    couponInput: "",
    appliedCoupon: null,
    couponError: null,
    step: "browse",
    order: null,
  };
}

function cartQuantity(cart: CartLine[], productId: string): number {
  return cart.find((line) => line.productId === productId)?.quantity ?? 0;
}

function demoOrderId(): string {
  return `DEMO-${Date.now().toString(36).toUpperCase()}`;
}

export function EcommerceModule({
  projectSlug,
  playgroundSlug,
  module,
  onInteraction,
  onCompleted,
}: {
  projectSlug: string;
  playgroundSlug: string;
  module: PublicPlaygroundModule;
  onInteraction?: (category: string) => void;
  onCompleted?: () => void;
}) {
  const config = module.config as PlaygroundEcommerceConfig;
  const currency = config.currency || "USD";
  const [state, setState, reset] = useModuleState<EcommerceState>(
    projectSlug,
    playgroundSlug,
    module.id,
    initialEcommerceState,
    isEcommerceState,
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const product of config.products) {
      if (product.category) set.add(product.category);
    }
    return [...set].sort();
  }, [config.products]);

  const visibleProducts = useMemo(() => {
    const query = state.query.trim().toLowerCase();
    return config.products.filter((product) => {
      if (state.category && product.category !== state.category) return false;
      if (!query) return true;
      return [product.name, product.description ?? "", product.category ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [config.products, state.query, state.category]);

  const lines = useMemo(
    () =>
      state.cart
        .map((line) => ({
          product: config.products.find((p) => p.id === line.productId),
          quantity: line.quantity,
        }))
        .filter(
          (line): line is { product: PlaygroundItem; quantity: number } =>
            line.product !== undefined && line.quantity > 0,
        ),
    [state.cart, config.products],
  );

  const subtotalCents = lines.reduce(
    (sum, line) => sum + (line.product.priceCents ?? 0) * line.quantity,
    0,
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);

  const coupon = config.coupons.find(
    (entry) => entry.code.toUpperCase() === state.appliedCoupon?.toUpperCase(),
  );
  const couponEligible =
    coupon !== undefined &&
    (coupon.minSubtotalCents === undefined ||
      subtotalCents >= coupon.minSubtotalCents);
  const discountCents = couponEligible
    ? coupon.kind === "percent"
      ? Math.round((subtotalCents * coupon.value) / 100)
      : Math.min(coupon.value, subtotalCents)
    : 0;
  const afterDiscount = Math.max(0, subtotalCents - discountCents);
  const shippingCents =
    itemCount === 0
      ? 0
      : config.shipping.freeOverCents !== undefined &&
          afterDiscount >= config.shipping.freeOverCents
        ? 0
        : config.shipping.flatCents;
  const taxCents =
    config.taxPercent !== undefined
      ? Math.round(((afterDiscount + shippingCents) * config.taxPercent) / 100)
      : 0;
  const totalCents = afterDiscount + shippingCents + taxCents;

  function patch(partial: Partial<EcommerceState>) {
    setState((prev) => ({ ...prev, ...partial }));
  }

  function setQuantity(productId: string, delta: number) {
    setState((prev) => {
      const cart = [...prev.cart];
      const index = cart.findIndex((line) => line.productId === productId);
      const current = index >= 0 ? cart[index]!.quantity : 0;
      const next = Math.max(0, current + delta);
      if (index >= 0) {
        if (next === 0) cart.splice(index, 1);
        else cart[index] = { productId, quantity: next };
      } else if (next > 0) {
        cart.push({ productId, quantity: next });
      }
      return { ...prev, cart, couponError: null };
    });
    onInteraction?.("cart_update");
  }

  function applyCoupon() {
    const code = state.couponInput.trim().toUpperCase();
    if (!code) {
      patch({ appliedCoupon: null, couponError: null });
      return;
    }
    const found = config.coupons.find(
      (entry) => entry.code.toUpperCase() === code,
    );
    if (!found) {
      patch({ appliedCoupon: null, couponError: "Unknown coupon code." });
      onInteraction?.("coupon_rejected");
      return;
    }
    if (
      found.minSubtotalCents !== undefined &&
      subtotalCents < found.minSubtotalCents
    ) {
      patch({
        appliedCoupon: null,
        couponError: `This coupon requires a subtotal of at least ${formatMoney(found.minSubtotalCents, currency)}.`,
      });
      onInteraction?.("coupon_rejected");
      return;
    }
    patch({ appliedCoupon: found.code, couponError: null });
    onInteraction?.("coupon_applied");
  }

  function placeOrder() {
    if (itemCount === 0) return;
    const order: OrderInfo = {
      orderId: demoOrderId(),
      placedAt: new Date().toISOString(),
      subtotalCents,
      discountCents,
      shippingCents,
      taxCents,
      totalCents,
      couponCode: couponEligible ? (coupon?.code ?? null) : null,
      itemCount,
    };
    setState((prev) => ({ ...prev, step: "confirmation", order }));
    onInteraction?.("checkout_completed");
    onCompleted?.();
  }

  function resetAll() {
    reset();
    onInteraction?.("demo_reset");
  }

  const couponStillValid =
    state.appliedCoupon !== null &&
    coupon !== undefined &&
    (coupon.minSubtotalCents === undefined ||
      subtotalCents >= coupon.minSubtotalCents);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBadge />
        <button
          type="button"
          onClick={resetAll}
          className={`${moduleButtonCls} text-xs`}
        >
          Reset demo
        </button>
      </div>

      {state.step === "confirmation" && state.order ? (
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-lg text-emerald-300"
            >
              ✓
            </span>
            <div>
              <h3 className="text-lg font-medium text-foreground">
                Demo order placed
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                Order <code className="font-mono text-foreground">{state.order.orderId}</code>{" "}
                was simulated successfully. No payment was processed and no
                real order was created.
              </p>
              <dl className="mt-4 grid max-w-sm gap-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Items</dt>
                  <dd className="font-mono text-foreground">
                    {state.order.itemCount}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd className="font-mono text-foreground">
                    {formatMoney(state.order.subtotalCents, currency)}
                  </dd>
                </div>
                {state.order.discountCents > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      Discount{state.order.couponCode ? ` (${state.order.couponCode})` : ""}
                    </dt>
                    <dd className="font-mono text-emerald-300">
                      −{formatMoney(state.order.discountCents, currency)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping</dt>
                  <dd className="font-mono text-foreground">
                    {state.order.shippingCents === 0
                      ? "Free"
                      : formatMoney(state.order.shippingCents, currency)}
                  </dd>
                </div>
                {state.order.taxCents > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-muted">Tax</dt>
                    <dd className="font-mono text-foreground">
                      {formatMoney(state.order.taxCents, currency)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-border pt-1.5 font-medium">
                  <dt className="text-foreground">Total</dt>
                  <dd className="font-mono text-foreground">
                    {formatMoney(state.order.totalCents, currency)}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={resetAll}
                className={`${modulePrimaryCls} mt-6`}
              >
                Start a new demo order
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className={`${modulePanelCls} min-w-0`}>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={state.query}
                onChange={(event) => patch({ query: event.target.value })}
                placeholder="Search products…"
                aria-label="Search products"
                className={`${moduleInputCls} max-w-xs`}
              />
              <select
                value={state.category}
                onChange={(event) => patch({ category: event.target.value })}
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
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                {visibleProducts.length}{" "}
                {visibleProducts.length === 1 ? "product" : "products"}
              </span>
            </div>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {visibleProducts.map((product) => {
                const quantity = cartQuantity(state.cart, product.id);
                return (
                  <li
                    key={product.id}
                    className="flex flex-col rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-accent/50"
                  >
                    <ItemVisual
                      name={product.name}
                      imageUrl={product.imageUrl}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-medium text-foreground">
                        {product.name}
                      </h4>
                      <span className="shrink-0 rounded-md border border-accent/30 bg-accent/10 px-2 py-0.5 font-mono text-[11px] text-accent">
                        {formatMoney(product.priceCents ?? 0, currency)}
                      </span>
                    </div>
                    {product.category ? (
                      <p className="mt-1.5">
                        <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                          {product.category}
                        </span>
                      </p>
                    ) : null}
                    {product.description ? (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">
                        {product.description}
                      </p>
                    ) : null}
                    <div className="mt-auto flex items-center gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => setQuantity(product.id, -1)}
                        disabled={quantity === 0}
                        aria-label={`Remove one ${product.name}`}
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
                        onClick={() => setQuantity(product.id, 1)}
                        aria-label={`Add one ${product.name}`}
                        className="grid h-7 w-7 place-items-center rounded-full border border-border text-sm text-foreground transition-colors hover:border-accent"
                      >
                        +
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {visibleProducts.length === 0 ? (
              <p className="mt-8 text-center text-sm text-muted">
                No products match your filters.
              </p>
            ) : null}
          </div>

          <aside
            aria-label="Shopping cart"
            className="h-fit rounded-2xl border border-border bg-surface/70 p-5 2xl:sticky 2xl:top-24"
          >
            <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
              Your cart
            </h3>
            {lines.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                Add products to build a demo order.
              </p>
            ) : (
              <>
                <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                  {lines.map((line) => (
                    <li
                      key={line.product.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="min-w-0 truncate text-foreground">
                        {line.product.name} ×{line.quantity}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-xs text-muted">
                          {formatMoney(
                            (line.product.priceCents ?? 0) * line.quantity,
                            currency,
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.product.id, -1)}
                          aria-label={`Decrease ${line.product.name}`}
                          className="text-muted transition-colors hover:text-foreground"
                        >
                          −
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 border-t border-border pt-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={state.couponInput}
                      onChange={(event) =>
                        patch({ couponInput: event.target.value })
                      }
                      placeholder="Coupon code"
                      aria-label="Coupon code"
                      className={`${moduleInputCls} flex-1 font-mono text-xs uppercase`}
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className={moduleButtonCls}
                    >
                      Apply
                    </button>
                  </div>
                  {state.couponError ? (
                    <p role="alert" className="mt-2 text-xs text-red-300">
                      {state.couponError}
                    </p>
                  ) : null}
                  {state.appliedCoupon && !couponStillValid ? (
                    <p className="mt-2 text-xs text-amber-300">
                      Coupon no longer meets the minimum subtotal.
                    </p>
                  ) : null}
                  {couponStillValid && coupon ? (
                    <p className="mt-2 text-xs text-emerald-300">
                      Coupon {coupon.code} applied
                      {coupon.kind === "percent"
                        ? ` (${coupon.value}% off)`
                        : ""}
                      .
                    </p>
                  ) : null}
                </div>

                <dl className="mt-4 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal</dt>
                    <dd className="font-mono text-foreground">
                      {formatMoney(subtotalCents, currency)}
                    </dd>
                  </div>
                  {discountCents > 0 ? (
                    <div className="flex justify-between">
                      <dt className="text-muted">Discount</dt>
                      <dd className="font-mono text-emerald-300">
                        −{formatMoney(discountCents, currency)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      Shipping
                      {config.shipping.freeOverCents !== undefined
                        ? ` (free over ${formatMoney(config.shipping.freeOverCents, currency)})`
                        : ""}
                    </dt>
                    <dd className="font-mono text-foreground">
                      {shippingCents === 0
                        ? "Free"
                        : formatMoney(shippingCents, currency)}
                    </dd>
                  </div>
                  {taxCents > 0 ? (
                    <div className="flex justify-between">
                      <dt className="text-muted">
                        Tax{config.taxPercent ? ` (${config.taxPercent}%)` : ""}
                      </dt>
                      <dd className="font-mono text-foreground">
                        {formatMoney(taxCents, currency)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-border pt-2 font-medium">
                    <dt className="text-foreground">Total</dt>
                    <dd className="font-mono text-foreground">
                      {formatMoney(totalCents, currency)}
                    </dd>
                  </div>
                </dl>

                {state.step === "browse" ? (
                  <button
                    type="button"
                    onClick={() => {
                      patch({ step: "checkout" });
                      onInteraction?.("checkout_started");
                    }}
                    disabled={itemCount === 0}
                    className={`${modulePrimaryCls} mt-4 w-full`}
                  >
                    Checkout (simulated)
                  </button>
                ) : (
                  <div className="mt-4 rounded-xl border border-border bg-background/60 p-4">
                    <h4 className="text-sm font-medium text-foreground">
                      Simulated checkout
                    </h4>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      This demo never collects payment details or personal
                      information.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => patch({ step: "browse" })}
                        className={`${moduleButtonCls} flex-1`}
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={placeOrder}
                        className={`${modulePrimaryCls} flex-1`}
                      >
                        Place demo order
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
