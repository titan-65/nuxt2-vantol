---
title: "Step 3: The Async Graph in the Open"
description: "Use Loading, Errored, isPending, and createDeferred to show first loads, held updates, and a panel that is allowed to lag. Then prove the states with a refresh button."
series: "solidjs-advanced"
order: 3
feature: "Async boundaries & pending"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 26
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The board has three different waits, and they are not the same:

- The first load has nothing to show, so it needs a skeleton.
- A refresh has a valid board on screen, so it should keep it and show that work is pending.
- The activity feed can fall behind the board without making the board wrong.

Solid 2 gives each one a different primitive.

## First load: Loading and Errored

```tsx [apps/christ-cakes/src/pages/Orders.tsx]
<Errored
  fallback={(error) => {
    const value = error();
    return (
      <div class="empty-state">
        <h2>The board did not load.</h2>
        <p>{value instanceof Error ? value.message : String(value)}</p>
      </div>
    );
  }}
>
  <Loading fallback={<BoardSkeleton />}>
    <BoardContent />
  </Loading>
</Errored>
```

`<Loading>` renders the skeleton until the first answer arrives. `<Errored>` handles a rejected read. `error` is an accessor; call it.

There is no `loading` boolean and no `error` boolean. The boundary owns the state, so it cannot disagree with the data.

## A refresh: isPending

```ts
const pending = createMemo(() => isPending(() => getOrders()));

const refreshBoard = () => {
  revalidate(getOrders.key);
  refresh(orders);
};
```

`isPending` answers one question: is a new answer to this read on the way? It does not mean “is any fetch happening anywhere.” It is scoped to `getOrders`.

The `createMemo` wrapper is necessary. `isPending` returns a boolean. If you call it once in the component body, you get a snapshot. The memo keeps the boolean reactive:

```ts
// ❌ a snapshot
const pending = isPending(() => getOrders());
```

The toolbar uses it:

```tsx
<div class="board-toolbar-end">
  <span class={pending() ? "board-pending is-pending" : "board-pending"}>
    {pending() ? "Syncing the board…" : "Live demo board"}
  </span>
  <button class="board-refresh" type="button" onClick={refreshBoard}>
    Refresh
  </button>
</div>
```

Click Refresh and the label changes before the simulated request settles. The board stays on screen. That is the held update: the old answer remains valid until the new one is ready.

## What held updates mean

When an input of an async computation changes, Solid holds the update. Everyone downstream waits, and the page changes once. It never shows a mix of old and new data.

That is usually what you want on a board where totals and status counts must agree. It is not what you want for a panel that can lag. For those, use `createDeferred`.

::BlogAlert{type="warning"}
Holding waits for the slowest read in the same update. A single slow order query can hold the columns. If that becomes a product problem, the fix is a boundary or a deferred read, not a global spinner.
::

## A panel that may lag: createDeferred

```ts
const activity = createDeferred(() => getActivity());
```

`createDeferred` is a memo that may lag but never leads. Before its first answer, it waits. After that, a new request keeps the old value visible until the next answer lands. `isPending(() => activity())` reports the refetch.

The activity panel has its own boundary:

```tsx
<Loading fallback={<p class="board-empty">Loading activity…</p>}>
  <ol class="activity-list">
    <For each={activity()}>
      {(entry) => (
        <li>
          <span>{entry.at}</span>
          <p>{entry.message}</p>
        </li>
      )}
    </For>
  </ol>
</Loading>
```

If the activity query is slow, the board is still usable. If it fails, only the panel fails.

## The other async levers

Three Solid 2 tools are worth knowing when the board grows:

| Tool | Use it when |
| --- | --- |
| `latest(read)` | Imperative code must inspect the in-flight value without making the UI wait |
| `<Loading on={key}>` | A new subject should show the fallback again, not keep the old subject on screen |
| `onFlush(fn)` | A control must respond now, even if the write it triggers starts async work |

`<Loading on={key}>` is the one that surprises people. By default, a changed input keeps the current content visible. `on` says: this content belongs to the key, so replace it when the key changes.

`onFlush` belongs in event handlers and effect callbacks. Do not call it in a component body or a computation. Development builds warn with `ON_FLUSH_IN_OWNED_SCOPE`.

## Checkpoint

- `Loading` owns first readiness; `Errored` owns rejection.
- `isPending` is a boolean; wrap it in a memo for UI.
- Held updates keep the page consistent and can make it wait.
- `createDeferred` lets a panel lag without holding the board.
- `latest`, `Loading on`, and `onFlush` solve different timing problems.

## Do it yourself

1. Make `getActivity` reject when the URL hash is `#activity-fail`. Confirm the board still works.
2. Replace the activity `Loading` with `Loading on={activity()}` and see why `on` is wrong for a value that updates in place.
3. Move the pending label into a child component. Pass `pending()` as a prop and confirm it still updates.

## Files touched

- `apps/christ-cakes/src/pages/Orders.tsx`

Next, the board updates before the mock API answers.
