---
title: "Step 2: Signals, Memos, and the Cost of a Rebuild"
description: "Use createSignal and createMemo for the parts of Christ Cakes that change often: menu filters, the cart drawer, and the order total. Learn why Solid reads are function calls and when writes actually land."
series: "solidjs-christ-cakes"
order: 2
feature: "createSignal & createMemo"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 18
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

Solid does not re-render a component when state changes. It updates the exact DOM node that read the value.

That sentence is easy to repeat and easy to misuse. The cart makes it concrete: a quantity changes, one text node updates, and the row stays where it is. No list rebuild unless the list itself changed.

## A signal is a getter and a setter

```ts
import { createSignal } from "solid-js";

const [cartOpen, setCartOpen] = createSignal(false);
```

The first value is a function. You read it by calling it:

```tsx
<Show when={cartOpen()}>
  <CartDrawer />
</Show>
```

The setter writes:

```ts
setCartOpen(true);
```

That is the whole state primitive. No dependency array, no `useState`, no object wrapper.

In the app, the drawer state lives in `src/lib/cart-ui.ts` so the header and the drawer can share it without prop drilling:

```ts [apps/christ-cakes/src/lib/cart-ui.ts]
import { createSignal } from "solid-js";

const [cartOpen, setCartOpen] = createSignal(false);

export { cartOpen };

export function openCart(): void {
  setCartOpen(true);
}

export function closeCart(): void {
  setCartOpen(false);
}
```

The module owns one signal for the lifetime of the page. That is a legitimate store for UI state that has no server copy and no history.

## Derived state is a memo, not an effect

The menu filter is a signal. The visible cakes are derived:

```tsx [apps/christ-cakes/src/pages/Menu.tsx]
const [filter, setFilter] = createSignal<Filter>("All");

const visible = createMemo(() =>
  filter() === "All"
    ? props.cakes
    : props.cakes.filter((cake) => cake.category === filter()),
);

const counter = createMemo(() => visible().length);
```

`createMemo` caches the result and only recomputes when a value it read changes. More importantly, it is a **read**, not a side effect. The render only needs the answer.

The wrong version is tempting:

```ts
// ❌ Do not do this
const [visible, setVisible] = createSignal<Cake[]>([]);
createEffect(
  () => filter(),
  (value) => setVisible(value === "All" ? cakes : cakes.filter((cake) => cake.category === value)),
);
```

That adds a second source of truth and an effect that writes state during a reactive update. In Solid 2, development builds reject writes from ordinary owned scopes, so this pattern is not just philosophically wrong — it is likely to warn or fail.

## Writes are staged

Solid 2 stages signal writes and commits the queue on the next microtask. A read immediately after a setter returns the **last committed** value:

```ts
const [count, setCount] = createSignal(0);

setCount(1);
count(); // 0
flush();
count(); // 1
```

Most event handlers do not need `flush()`. Solid drains the queue after the handler. Tests do. Components that measure the DOM immediately after a write do. This is why the app never sprinkles `flush()` through UI code.

If you are porting Solid 1.x, the big removal is `batch`: consecutive writes already share the default microtask batch. Do not replace `batch` with `flush`; that turns deferred work into synchronous work.

## Effects are for the outside world

The app does need one side effect: saving the cart to `localStorage`. That belongs in an effect in `AppShell`:

```tsx [apps/christ-cakes/src/components/AppShell.tsx]
createEffect(
  () => cart.items.map((item) => `${item.id}:${item.quantity}`).join("|"),
  () => persistCart(),
);
```

The compute function tracks the cart. The apply function performs the write and stays untracked. This is the Solid 2 effect shape:

```ts
createEffect(
  () => source(),
  (value) => {
    // side effect
    return () => {
      // cleanup
    };
  },
);
```

Use a memo when you want a value. Use an effect when you want to touch the browser, the network, or a third-party library.

## The cart count

`cartCount` and `cartSubtotal` are memos over the store we will build in step 3:

```ts [apps/christ-cakes/src/lib/cart.ts]
export const cartCount = createMemo(() =>
  cart.items.reduce((total, item) => total + item.quantity, 0),
);

export const cartSubtotal = createMemo(() =>
  cart.items.reduce((total, item) => total + item.price * item.quantity, 0),
);
```

The count is not a second signal updated by every add. It is derived from the one source of truth. If a quantity changes, the count recomputes because it read `item.quantity`. If the cart is cleared, the total becomes zero without a single `setTotal(0)`.

## Checkpoint

- `createSignal` returns `[read, write]`; read by calling.
- `createMemo` derives a value and tracks what it read.
- Effects are for external work, with compute and apply separated.
- Writes stage until the microtask; `flush()` is for tests and imperative boundaries.
- `batch` is gone.

## Do it yourself

1. Add a `sort` signal to the menu: `featured`, `price-low`, `price-high`.
2. Derive the visible list from both the filter and the sort.
3. Remove the sort write and replace it with an effect. Watch the development diagnostics explain why the result is wrong.

## Files touched

- `apps/christ-cakes/src/lib/cart-ui.ts`
- `apps/christ-cakes/src/lib/cart.ts`
- `apps/christ-cakes/src/pages/Menu.tsx`
- `apps/christ-cakes/src/components/AppShell.tsx`

Next, the cart outgrows a single signal and becomes a store.
