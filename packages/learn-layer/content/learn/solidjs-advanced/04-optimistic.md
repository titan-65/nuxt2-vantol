---
title: "Step 4: Optimistic Actions"
description: "Move an order before the mock API confirms it. Use createOptimisticStore, action, revalidate, and refresh, then force a failure to watch the board roll back."
series: "solidjs-advanced"
order: 4
feature: "Optimistic stores & actions"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 24
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

A board that waits 650 milliseconds to move a card feels broken. The baker clicks, nothing happens, then the card jumps. Optimistic state fixes the feedback without pretending the server agreed.

## The optimistic store

```tsx [apps/christ-cakes/src/pages/Orders.tsx]
const [orders, setOrders] = createOptimisticStore(() => getOrders(), [] as KitchenOrder[]);
```

The source is the same `getOrders` query. The seed is an empty array. Once the query resolves, the optimistic store reconciles the rows by `id`.

The setter has the same draft API as `createStore`. The difference is when a write happens inside an action: it is tentative. The UI shows it immediately. When the action settles, Solid replaces it with the value derived from the source.

## The action

```ts
const advance = action(function* (id: string) {
  const order = orders.find((entry) => entry.id === id);
  const next = order ? NEXT_STATUS[order.status] : null;
  if (!order || !next) return;

  setOrders((draft) => {
    const target = draft.find((entry) => entry.id === id);
    if (target) target.status = next;
  });

  yield advanceOrder(id);
  revalidate(getOrders.key);
  refresh(orders);
});
```

The handler calls the action from the card:

```tsx
<button
  class="order-advance"
  type="button"
  onClick={() => props.onAdvance(props.order.id)}
>
  Move to {STATUS_LABELS[next()!].toLowerCase()}
  <ArrowIcon size={14} />
</button>
```

The write before `yield` is the optimistic move. The yield is the async gap. The code after the yield runs only if the promise resolves.

## What the user sees

On click:

1. `setOrders` moves the card to the next column immediately.
2. The action yields to `advanceOrder`.
3. The mock API resolves after 650 milliseconds.
4. `revalidate` marks the query stale; `refresh` re-reads it.
5. The optimistic write is replaced by the refreshed source.

If the API rejects, the optimistic write is removed and the card returns to its previous column. The board does not show a half-moved order.

::BlogAlert{type="info"}
The action's ordinary writes are held by the transaction. The optimistic store write is visible because it is designed to be. That difference is the whole point of `createOptimisticStore`.
::

## Pending is quiet here

The board's `pending` label tracks `getOrders`, not the optimistic store. After the action, `refresh(orders)` re-reads the query, so the label can show “Syncing the board…” if the read is slow. A bare `refresh` is quiet by design: it asks the same question without presenting as pending. If the refresh must read as pending, declare the affected read with `affects` before refreshing.

The optimistic move is already visible, so a second spinner would be noise. The status movement is the feedback.

## Force the rollback

Make the mock API fail for a known order:

```ts
export async function advanceOrder(id: string): Promise<KitchenOrder> {
  await delay(650);
  if (id === "CC-1040") throw new Error("The oven is full.");
  // ...
}
```

Click CC-1040's move button. The card moves, then returns when the action rejects. Add a visible error state if the failure should be explained to the baker. The current demo swallows it; a production board would not.

## Why revalidate and refresh?

`revalidate(getOrders.key)` marks every cached board read stale. `refresh(orders)` re-runs the optimistic store's source. The first keeps the router cache honest; the second re-seeds the optimistic store.

The order matters less than the ownership: the action is the only place that knows the mutation happened. The cache does not guess.

## Checkpoint

- `createOptimisticStore` takes a source and a seed.
- Write the expected value before `yield`.
- `yield` is the async boundary.
- Revalidate the query and refresh the store after success.
- A rejection rolls the tentative writes back automatically.

## Do it yourself

1. Add a second action that moves an order back one status. Compare its optimistic behavior with `advance`.
2. Make `advanceOrder` reject every third call. Confirm the board returns to the source value.
3. Add an `aria-live` error region that names the order when an action rejects.

## Files touched

- `apps/christ-cakes/src/pages/Orders.tsx`
- `apps/christ-cakes/src/lib/orders.ts`

Next, the graph tells you where it is wrong.
