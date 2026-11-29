---
title: "Step 3: Stores and the Cake Box"
description: "Move the cart from a signal to a Solid store. Update quantities through a draft, keep row identity with For, and persist the whole box to localStorage without turning every change into a rebuild."
series: "solidjs-christ-cakes"
order: 3
feature: "createStore & draft setters"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 20
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

A signal is the right tool when a value is read and replaced as one unit: the drawer is open, the filter is `Cakes`, the order id is `CC-1042`.

A cart is not one unit. The header reads the item count. The drawer reads each name, price, and quantity. The checkout reads the subtotal. If every quantity change replaces the entire array, every row is a new object and `For` has to decide what to keep.

Solid stores track each property separately. That is the whole reason they exist.

## Create the store

```ts [apps/christ-cakes/src/lib/cart.ts]
import { createStore } from "solid-js";

interface CartItem {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

const [cart, setCart] = createStore<{ items: CartItem[] }>({
  items: [],
});
```

`cart` is a read-only proxy. `cart.items` is a proxied array. `cart.items[0].quantity` is a tracked number. Reading a property inside JSX or a memo subscribes that one reader.

The setter takes a **draft**, not a path:

```ts
setCart((draft) => {
  const item = draft.items.find((line) => line.id === id);
  if (item) item.quantity = 2;
});
```

You mutate the draft with normal assignments and array methods. Solid applies the diff when the callback returns. There is no `produce`, no path setter, and no `createMutable`.

## Add a cake

```ts [apps/christ-cakes/src/lib/cart.ts]
export function addToCart(cake: Cake): void {
  setCart((draft) => {
    const existing = draft.items.find((item) => item.id === cake.id);
    if (existing) {
      existing.quantity += 1;
      return;
    }
    draft.items.push({
      id: cake.id,
      name: cake.name,
      price: cake.price,
      image: cake.image,
      quantity: 1,
    });
  });
}
```

The store line for an existing cake changes one number. The image, name, and row stay put. The `cartCount` memo recomputes because it read `quantity`.

The immutable version is a trap:

```ts
// ❌ new object for the changed line; the row can lose focus
setCart((draft) => {
  draft.items = draft.items.map((item) =>
    item.id === cake.id ? { ...item, quantity: item.quantity + 1 } : item,
  );
});
```

Solid writes the returned array by index and keeps the surviving objects, but a brand-new object is still a new identity. In the cart drawer, the input you were editing would be replaced. The draft version updates the binding instead.

## Change quantity and remove

```ts [apps/christ-cakes/src/lib/cart.ts]
export function setQuantity(id: string, quantity: number): void {
  setCart((draft) => {
    const item = draft.items.find((line) => line.id === id);
    if (!item) return;
    if (quantity <= 0) {
      draft.items = draft.items.filter((line) => line.id !== id);
      return;
    }
    item.quantity = quantity;
  });
}

export function removeItem(id: string): void {
  setCart((draft) => {
    draft.items = draft.items.filter((line) => line.id !== id);
  });
}
```

Removing is one of the cases where returning a replacement is clearer than mutation. The remaining items are the same objects, so their rows survive.

## Lists keep identity

The drawer renders the cart with `For`:

```tsx
<ul class="cart-lines">
  <For each={cart.items}>
    {(item) => (
      <li class="cart-line">
        <img src={item.image} alt="" />
        <h3>{item.name}</h3>
        <span>{item.quantity}</span>
      </li>
    )}
  </For>
</ul>
```

`For` is keyed by object identity. Because the store returns the same proxy for an unchanged item, the row is the same DOM. That is why the quantity stepper can be clicked repeatedly without the drawer flickering.

If you need positional rendering instead of identity, Solid 2 uses `<For keyed={false}>`. The old `<Index>` component is gone.

## Persist the box

The cart should survive a refresh. Read once, then write on change.

```ts [apps/christ-cakes/src/lib/cart.ts]
function readCart(): CartItem[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartItem);
  } catch {
    return [];
  }
}

const [cart, setCart] = createStore<{ items: CartItem[] }>({
  items: readCart(),
});
```

Two details matter for a real app:

- Parse `unknown`, then narrow. A stale or hand-edited `localStorage` value should not crash the site.
- Read synchronously before the first render. Hydrating in an effect means the first paint shows an empty cart and then jumps.

The write side is the effect from step 2:

```tsx [apps/christ-cakes/src/components/AppShell.tsx]
createEffect(
  () => cart.items.map((item) => `${item.id}:${item.quantity}`).join("|"),
  () => persistCart(),
);
```

The compute function builds a cheap signature from the properties that matter. The apply function serializes the cart. The effect runs after a change settles, not during the click handler.

::BlogAlert{type="info"}
`localStorage` is synchronous and blocks the main thread. For a cart of this size that is fine. For large drafts, write a compact schema and debounce the persistence. The store shape stays the same.
::

## Checkpoint

- A store is a proxy with property-level tracking.
- The setter receives a draft; mutate it directly.
- Use draft updates for the row that changes; replace arrays when removing.
- `For` keeps rows by identity; `keyed={false}` is the positional mode.
- Persist from an effect, not from every setter.

## Do it yourself

1. Add a `notes` field to each cart line and edit it from the drawer.
2. Type in the note while the quantity changes. Confirm the input does not lose focus.
3. Replace the note draft update with an immutable map and watch the row rebuild.

## Files touched

- `apps/christ-cakes/src/lib/cart.ts`
- `apps/christ-cakes/src/components/CartDrawer.tsx`
- `apps/christ-cakes/src/components/AppShell.tsx`

Next, we give the bakery more than one page.
