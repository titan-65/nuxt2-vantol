---
title: "Step 2: Projections Keep the Rows"
description: "Build the four columns with createProjection. Mutate a draft, keep order identity by id, and let For move a row between columns without rebuilding it."
series: "solidjs-advanced"
order: 2
feature: "createProjection"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 22
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The board has four columns. The obvious version filters the same array four times:

```ts
const newOrders = createMemo(() => orders.filter((order) => order.status === "new"));
const baking = createMemo(() => orders.filter((order) => order.status === "baking"));
// ...
```

It works. It also creates four derived arrays with no shared identity. When an order moves from New to In the oven, the `For` in each column sees a new object and rebuilds the row. Any focus, animation, or local DOM state in that card is lost.

A projection derives one store, reconciled by key, so the order object survives the move.

## The projection

```tsx [apps/christ-cakes/src/pages/Orders.tsx]
const columns = createProjection(
  (draft) => {
    for (const status of ORDER_STATUSES) draft[status] = [];
    for (const order of orders) draft[order.status].push(order);
  },
  {
    new: [],
    baking: [],
    ready: [],
    "picked-up": [],
  } as Record<OrderStatus, KitchenOrder[]>,
);
```

The seed is a complete value of the type. It is not a partial. The draft arrives on every derive, and the function clears each column before filling it again.

`createProjection` reconciles the result against the previous value by `id` by default. An order that moves from `new` to `baking` is the same `id`, so Solid keeps its proxy and its DOM. The `For` sees a row removed from one column and added to another, not a new object in both.

::BlogAlert{type="info"}
The default reconciliation key is `"id"`. If your rows use another identity field, pass `{ key: "orderId" }`. If rows have no identity, pass `key: null` and accept positional matching.
::

## Reading the projection

Each column reads one array:

```tsx
<For each={visibleStatuses()}>
  {(status) => (
    <section class="board-column" aria-labelledby={`column-${status}`}>
      <header class="board-column-header">
        <h2 id={`column-${status}`}>{STATUS_LABELS[status]}</h2>
        <span>{columns[status].length}</span>
      </header>

      <For each={columns[status]}>
        {(order) => <OrderCard order={order} />}
      </For>
    </section>
  )}
</For>
```

Two separate subscriptions are visible:

- `columns[status].length` updates the counter.
- `columns[status]` reads the array for `For`.

Changing an order's customer name updates only the card that read `order.customer`. It does not touch the column count, the other cards, or the other columns.

## Why not a memo?

`createMemo` is the right tool for a scalar or a small immutable value. The menu filter in the beginner app uses one and it is correct:

```ts
const visible = createMemo(() =>
  filter() === "All" ? cakes : cakes.filter((cake) => cake.category === filter()),
);
```

The board is different because rows move and each row has DOM state worth preserving. Use the lighter memo until row identity matters. Then use a projection.

## The draft form versus the return form

`createProjection` supports two shapes:

```ts
// Mutation form: good for nested objects and columns.
const columns = createProjection((draft) => {
  for (const status of ORDER_STATUSES) draft[status] = [];
  for (const order of orders) draft[order.status].push(order);
}, seed);

// Return form: good for a flat collection.
const active = createProjection(
  () => orders.filter((order) => order.status !== "picked-up"),
  [] as KitchenOrder[],
);
```

Both reconcile by key. The mutation form tends to stay readable when the derived shape has several collections.

## The status filter

The visible columns are a signal, not a projection:

```ts
const [filter, setFilter] = createSignal<StatusFilter>("all");

const visibleStatuses = createMemo<OrderStatus[]>(() => {
  const selected = filter();
  if (selected === "all") return [...ORDER_STATUSES];
  return [selected];
});
```

The filter chooses which columns to show. It does not derive the order data. Keeping those responsibilities separate means filtering does not invalidate the projection or rebuild rows.

## Checkpoint

- A projection is `createMemo` for a store, reconciled by key.
- The seed must be a complete value of the type.
- The mutation form is the readable choice for grouped collections.
- Filtering columns and deriving rows are separate decisions.
- `For` keeps a card when its identity survives.

## Do it yourself

1. Add a `customer` grouping projection that puts orders into “Today” and “Later” by pickup date.
2. Give the projection `key: "id"` explicitly. Confirm the cards still move without a remount.
3. Change the seed to `undefined` and observe what `createProjection` asks for. Put it back.

## Files touched

- `apps/christ-cakes/src/pages/Orders.tsx`

Next, the board has to tell the truth while data is in flight.
