---
title: "Step 1: Model the Work, Not the Screen"
description: "Define the order domain once, wrap the board read in a query, start it from the route, and lazy-load the page so the public bakery bundle stays small."
series: "solidjs-advanced"
order: 1
feature: "Route data & domain model"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 22
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

A board is easy to draw and hard to keep correct. The first decision is not the layout. It is what an order is allowed to do.

## One status table

The order status is a closed set:

```ts [apps/christ-cakes/src/lib/orders.ts]
export type OrderStatus = "new" | "baking" | "ready" | "picked-up";

export interface KitchenOrder {
  id: string;
  customer: string;
  items: KitchenOrderItem[];
  total: number;
  status: OrderStatus;
  placedAt: string;
  pickupDate: string;
}
```

The transition table sits beside it:

```ts
export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  new: "baking",
  baking: "ready",
  ready: "picked-up",
  "picked-up": null,
};
```

This is the whole workflow. No boolean flags, no `isBaking`, no allowed status list copied into three components. If you add `cancelled`, TypeScript refuses to compile until you add it to `NEXT_STATUS`, `STATUS_LABELS`, and the board columns.

The mutation uses the same table:

```ts
export async function advanceOrder(id: string): Promise<KitchenOrder> {
  await delay(650);
  const order = orders.find((entry) => entry.id === id);
  if (!order) throw new Error(`Order ${id} was not found.`);
  const next = NEXT_STATUS[order.status];
  if (!next) throw new Error(`Order ${id} is already complete.`);
  order.status = next;
  return cloneOrder(order);
}
```

The server or the mock owns the transition. The UI asks for the next step; it does not compute it with its own copy of the rules.

## Route data starts before the component

The board read is a router query:

```ts
export const getOrders = query(async (): Promise<KitchenOrder[]> => {
  await delay(320);
  return orders.map(cloneOrder);
}, "kitchen-orders");
```

The name is the cache key. The same name and arguments share one request. The route preload starts it as soon as the route matches:

```tsx [apps/christ-cakes/src/router.tsx]
import { createRouter, intentPreload } from "@solidjs/router";
import { lazy } from "solid-js";

const Orders = lazy(() => import("./pages/Orders"));

export const Router = createRouter({
  preloadLinks: intentPreload(),
  routes: [
    // ...
    {
      path: "/orders",
      component: Orders,
      preload: async () => {
        const { getOrders } = await import("./lib/orders");
        void getOrders();
      },
    },
  ],
});
```

Three details matter.

`void getOrders()` starts the request and returns nothing. If `preload` returned the orders, the route would capture that value once and show a stale board after the next navigation. The page reads the query reactively instead.

`lazy` keeps the board code and its data module out of the first bundle. The checkout path does not pay for the operations screen.

`intentPreload()` warms the route when the pointer rests on a link, when the link receives focus, or when a touch starts. The footer link to `/orders` gets the same treatment as a main navigation link.

## What preload does not do

Preload does not render a fallback and it does not block navigation. It starts work. The route still mounts, the component still reads the query, and the query cache decides whether that read is instant or a short wait.

This separation is the point. Starting data and deciding what the user sees are two different jobs.

## The cache boundary

`getOrders` caches the result. After an order moves, the cached list is stale. The action calls `revalidate(getOrders.key)` and `refresh(orders)` in step 4. For now, know that the cache is explicit: nothing updates it by accident.

In a real service, `getOrders` is a server function wrapped in `query`. The cache rules do not change. Step 6 covers that boundary.

## Checkpoint

- One union and one transition table own the workflow.
- `query` gives the route and the component one cached read.
- `preload` starts the query with `void`, never returns the data.
- Lazy routing keeps the board out of the public checkout bundle.
- Revalidation is explicit.

## Do it yourself

1. Add a `cancelled` status to `OrderStatus`. Run `npx tsc --noEmit` and fix every place the compiler names.
2. Add a `preload` to the menu route that starts `getOrders` only when the intent is a real navigation.
3. Remove `preloadLinks` and compare the network panel on a slow 3G throttle.

## Files touched

- `apps/christ-cakes/src/lib/orders.ts`
- `apps/christ-cakes/src/router.tsx`
- `apps/christ-cakes/src/pages/Orders.tsx`

Next, the columns become a projection instead of four filtered copies.
