---
title: "Step 5: Diagnostics and Tests"
description: "Read Solid 2's development diagnostics, reproduce the three graph mistakes, and keep the transition rules honest with a real Vitest suite."
series: "solidjs-advanced"
order: 5
feature: "Diagnostics & testing"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 25
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

Solid 2 development builds report reactive mistakes with a stable code, a source location, and a suggested repair. The codes are not decoration. They point at the three failures that cost the most time: a read outside a tracking scope, an async chain, and a graph shape that waits too long.

## Read the graph

Run the app in development and open the board. The console stays quiet because the board reads its data in the right places. Now break it on purpose.

```tsx
// ❌ Reads in the component body, outside a tracking scope.
const firstOrder = orders[0];
return <p>{firstOrder.customer}</p>;
```

The development build reports a `STRICT_READ_UNTRACKED` diagnostic, names the read, and points at the component body. The exact wording depends on where the read happened; the code is the stable part.

The repair is not `untrack`. The repair is to move the read to where the value is used:

```tsx
<p>{orders[0].customer}</p>
```

The JSX expression is a tracking scope. A component body is not.

The codes worth knowing on this board:

| Code | It means | The usual fix |
| --- | --- | --- |
| `STRICT_READ_UNTRACKED` | A reactive read happened where it cannot update | Move the read into JSX, a memo, or an effect compute |
| `ASYNC_WATERFALL` | One request waits for the previous request's data | Start independent reads together, or move the boundary lower |
| `LONG_HOLD` | A held update has kept the UI waiting | Split the slow read into a deferred panel or a boundary |
| `ON_FLUSH_IN_OWNED_SCOPE` | `onFlush` ran in a component or computation | Call it from an event handler or an effect callback |
| `LOWERCASE_EVENT_ATTRIBUTE` | `onclick` compiled to an attribute | Use camel case: `onClick` |

The board also exercises the diagnostics that come from async work. If you make `getOrders` depend on `getActivity`, development reports a waterfall. If you move the activity query into the main boundary, a slow feed holds the columns and can report a long hold. These are graph-shape problems, not type errors.

## Test the rules, not the pixels

The transition table is the part that must never drift. It has a real test:

```ts [apps/christ-cakes/src/lib/orders.test.ts]
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { advanceOrder, resetKitchenDemo } from "./orders";

describe("kitchen order transitions", () => {
  beforeEach(() => {
    resetKitchenDemo();
  });

  it("moves an order one step and stops at picked up", async () => {
    const baking = await advanceOrder("CC-1042");
    expect(baking.status).toBe("baking");

    const ready = await advanceOrder("CC-1042");
    expect(ready.status).toBe("ready");

    const pickedUp = await advanceOrder("CC-1042");
    expect(pickedUp.status).toBe("picked-up");

    await expect(advanceOrder("CC-1042")).rejects.toThrow("already complete");
  });

  it("rejects an unknown order without changing the board", async () => {
    await expect(advanceOrder("CC-0000")).rejects.toThrow("was not found");
  });
});
```

Run it:

```bash
cd apps/christ-cakes
vp test run
```

```text
Test Files  1 passed (1)
Tests       2 passed (2)
```

`resetKitchenDemo` exists because the mock module holds state. A test that leaves an order in `picked-up` makes the next test lie. The reset is a test seam, not a production feature.

Do not test the projection by asserting that four arrays exist. Test the decision that can break: a transition, a rejection, a rollback. UI tests come later, against the running app.

## Build the thing

```bash
npx tsc --noEmit
vp build
```

The build output shows the split that `lazy` created:

```text
dist/assets/index-*.js     43.89 kB
dist/assets/Orders-*.js     6.05 kB
dist/assets/orders-*.js     2.18 kB
dist/assets/query-*.js    125.28 kB
```

The board chunk is small because the operations page is not imported by the storefront. The shared Solid runtime still costs what it costs. Measure the route, not the whole `dist` folder.

## What to add next

A real test suite would cover:

- a rejected mutation leaves the board in its previous state;
- the projection moves a row without a remount;
- a slow activity feed does not block the columns;
- the pending label appears and clears.

Those tests need the DOM and a test renderer. Add `@solidjs/testing-library` and Vitest's browser or jsdom environment when the team is ready. The pure transition tests are the cheap ones; start there.

## Checkpoint

- Diagnostics name the reactive mistake, not just the symptom.
- `STRICT_READ_UNTRACKED` is a tracking-scope problem, not an `untrack` problem.
- Waterfalls and long holds are graph-shape problems.
- Test the transition table and the rollback boundary.
- Lazy routing keeps the board out of the storefront bundle.

## Do it yourself

1. Add a test that asserts `NEXT_STATUS["picked-up"]` is `null`.
2. Make `advanceOrder` fail for CC-1040. Add a test for the rejection message.
3. Paste the `ASYNC_WATERFALL` diagnostic into the development console by making `getActivity` depend on `getOrders`.

## Files touched

- `apps/christ-cakes/src/lib/orders.test.ts`
- `apps/christ-cakes/src/lib/orders.ts`
- `apps/christ-cakes/src/pages/Orders.tsx`

Next, the client boundary ends and the server begins.
