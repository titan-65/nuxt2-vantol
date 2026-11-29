---
title: "Step 5: Async Data with Loading and Errored"
description: "Replace the static cake array with an async memo, then use Loading, Errored, For, and Show to build a menu that survives slow data, filters, and an empty shelf."
series: "solidjs-christ-cakes"
order: 5
feature: "Async memos & boundaries"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 18
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The menu is the first place where the app has to wait. In Solid 1.x that meant `createResource`, a loading property, an error property, and a `Suspense` boundary. In Solid 2 the fetch is an ordinary computation.

```ts
const cakes = createMemo(() => fetchCakes());
```

That is the whole data primitive. `cakes` is a memo that happens to return a promise. Everything downstream understands.

## The fake API

The catalog is local, but the shape is a real async boundary:

```ts [apps/christ-cakes/src/lib/catalog.ts]
export async function fetchCakes(): Promise<Cake[]> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, 260);
  await promise;
  return CAKES;
}
```

A real app would call `fetch("/api/cakes")` and validate the response. The component contract would not change: a promise in, a value out, with a boundary for the waiting state.

## Boundaries, not booleans

```tsx [apps/christ-cakes/src/pages/Menu.tsx]
const cakes = createMemo(() => fetchCakes());

<Errored
  fallback={(error) => {
    const value = error();
    return (
      <div class="empty-state">
        <h2>The counter did not load.</h2>
        <p>{value instanceof Error ? value.message : String(value)}</p>
      </div>
    );
  }}
>
  <Loading fallback={<MenuSkeleton />}>
    <MenuContent cakes={cakes()} />
  </Loading>
</Errored>
```

`<Loading>` owns the first answer: it shows the skeleton until the memo resolves, then renders the real menu. `<Errored>` owns the rejection path. The error accessor is a function; read it with `error()`.

This is intent-revealing. There is no `loading` boolean to get out of sync with `error`, and no `if (loading) return <Spinner />` in the component body.

::BlogAlert{type="info"}
The app also supports refetching, even though this menu only loads once. In Solid 2, `isPending(() => cakes())` tells you a **new answer** is in flight for a read that already settled. Put it under the `Loading` boundary that owns the read. Do not model it as “is anything fetching anywhere.”
::

## The content boundary

`MenuContent` receives a resolved array and owns the filter:

```tsx
function MenuContent(props: { cakes: Cake[] }) {
  const [filter, setFilter] = createSignal<Filter>("All");

  const visible = createMemo(() =>
    filter() === "All"
      ? props.cakes
      : props.cakes.filter((cake) => cake.category === filter()),
  );

  const counter = createMemo(() => visible().length);

  return (
    <>
      <div class="menu-toolbar">{/* filter buttons */}</div>
      <Show
        when={visible().length > 0}
        fallback={<div class="empty-state">…</div>}
      >
        <div class="cake-grid">
          <For each={visible()}>{(cake) => <CakeCard cake={cake} />}</For>
        </div>
      </Show>
    </>
  );
}
```

The async result and the filter are separate concerns. The filter is synchronous and instant. The async boundary is above it. When a real refetch lands, the content can update without remounting the filters.

## Show vs ternary

`Show` is more than a conditional because it can keep the DOM and pass an accessor:

```tsx
<Show when={selectedCake()} fallback={<EmptyShelf />}>
  {(cake) => <CakeDetail cake={cake()} />}
</Show>
```

For a simple boolean with no accessor, a ternary is fine. For a nullable value and a large subtree, `Show` avoids a remount when the value changes from one truthy object to another only if you use `keyed` deliberately. The default is non-keyed.

`Switch` and `Match` handle more than two states:

```tsx
<Switch fallback={<Idle />}>
  <Match when={status() === "loading"}><Skeleton /></Match>
  <Match when={status() === "error"}><ErrorPanel /></Match>
  <Match when={status() === "ready"}><Menu /></Match>
</Switch>
```

The bakery uses `Show` for filters and empty states. Use `Switch` when the states are genuinely exclusive.

## Skeleton, not a spinner

The skeleton is a `For` over six placeholders:

```tsx
function MenuSkeleton() {
  return (
    <div class="cake-grid" aria-label="Loading cakes">
      <For each={[1, 2, 3, 4, 5, 6]}>
        {() => (
          <div class="cake-card skeleton-card" aria-hidden="true">
            <div class="skeleton-image" />
            <div class="skeleton-body">…</div>
          </div>
        )}
      </For>
    </div>
  );
}
```

It gives the page a stable height, which means the filter controls do not jump when the data arrives. That is a product decision disguised as CSS.

## Checkpoint

- Async is a memo that returns a promise.
- `<Loading>` owns first readiness; `<Errored>` owns rejection.
- `isPending` is for a changed answer, not for “loading.”
- `For` renders arrays; `Show` renders branches; `Switch` renders exclusive states.
- A skeleton is a layout decision, not decoration.

## Do it yourself

1. Make `fetchCakes` reject when a query parameter is `?fail=1`.
2. Add a retry button inside the `Errored` fallback with `refresh(cakes)`.
3. Add a “featured first” sort and keep the filter state while the sort changes.

## Files touched

- `apps/christ-cakes/src/lib/catalog.ts`
- `apps/christ-cakes/src/pages/Menu.tsx`

Next, the menu becomes an order.
