---
title: "SolidJS in Production: The Async Bakery Board"
description: "Take the Christ Cakes app past the beginner path. Build an operations board with route data, projections, async holds, optimistic actions, diagnostics, and a real test suite."
series: "solidjs-advanced"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 150
img: "/learn-solidjs-advanced.jpg"
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The beginner series ended with a checkout that could take an order. This one builds the other side of the counter: the board the baker uses to move orders from the queue, through the oven, onto the pickup shelf.

The app is still Christ Cakes. The questions are harder. Where does route data start? Which rows survive a filter? What does the page show while a new answer is in flight? What happens when a mutation is optimistic and the server disagrees?

::BlogAlert{type="info"}
This series uses the `apps/christ-cakes` app and its `/orders` route. The data layer is a local mock: it resets on reload and it does not write to a database. The reactive architecture is real. The final step covers the server boundary you would add next.
::

## Before you start

You should be comfortable with:

- Solid 2 components, signals, memos, and stores.
- Solid Router 2 route objects and plain anchors.
- Async memos and the `<Loading>` boundary.

The [beginner series](/learn/solidjs-christ-cakes) covers those. If you can explain why a store setter takes a draft, you are ready.

## What you will build

- A typed order model with one status transition table.
- Route data through `query`, `preload`, and link intent preloading.
- A keyed `createProjection` that keeps order rows while they move between columns.
- A board that shows first-load, pending, and deferred states honestly.
- An optimistic `createOptimisticStore` action for advancing an order.
- A real Vitest suite for the transition rules.
- A clear boundary for the server functions that would replace the mock.

## The shape

Each piece of state has one owner:

| State | Owner | Why |
| --- | --- | --- |
| Order status | `advanceOrder` in `src/lib/orders.ts` | One transition table, one authority |
| Cached board reads | `getOrders` query | Route preload and component share one request |
| Column layout | `createProjection` | Derived from the optimistic store, keyed by order id |
| Optimistic movement | `createOptimisticStore` + `action` | The UI can show intent before the mock API settles |
| Activity feed | `getActivity` query + `createDeferred` | It can lag without making the board wrong |

## The steps

1. **[Model the work, not the screen](/learn/solidjs-advanced/01-model)** — status transitions, `query`, `preload`, and intent preloading.
2. **[Projections keep the rows](/learn/solidjs-advanced/02-projections)** — `createProjection`, draft columns, and keyed identity.
3. **[The async graph in the open](/learn/solidjs-advanced/03-async)** — holds, `isPending`, `createDeferred`, and honest fallbacks.
4. **[Optimistic actions](/learn/solidjs-advanced/04-optimistic)** — `createOptimisticStore`, `action`, revalidation, and rollback.
5. **[Diagnostics and tests](/learn/solidjs-advanced/05-diagnostics)** — read the graph, catch the common mistakes, run the suite.
6. **[The server boundary](/learn/solidjs-advanced/06-server-boundary)** — server functions, `formAction`, and what to change before a real bakery uses this.

## Run the board

```bash
cd apps/christ-cakes
vp dev --port 3004
```

Open `http://localhost:3004/orders`. The demo starts with six orders. Advance one and watch it move columns before the mock request settles. Reload to reset the data.
