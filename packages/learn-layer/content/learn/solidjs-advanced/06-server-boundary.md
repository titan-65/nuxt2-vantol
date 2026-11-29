---
title: "Step 6: The Server Boundary"
description: "The board is client-local. Move the same domain rules behind Solid server functions and a router form action, then decide what must be true before a real bakery uses it."
series: "solidjs-advanced"
order: 6
feature: "Server functions & rollout"
releaseDate: 2026-11-29
difficulty: "Advanced"
estMinutes: 26
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The board is honest about being a demo. The mock module holds orders in memory. Reload the page and every order goes back to its seed. That is fine for a teaching lab and impossible for a bakery.

The reactive architecture does not change at the server boundary. The source of truth moves.

## Enable the serving layer

Server functions need start mode:

```ts [apps/christ-cakes/vite.config.ts]
import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
  plugins: [
    solid({
      start: true,
      ssr: true,
      serverFunctions: true,
    }),
  ],
});
```

The plugin owns the entries, the server build, and the server-function endpoint. The app is no longer a static `dist/` folder. It emits a client build and a server module whose default export is a Fetch handler.

## Move the transition table

Keep `NEXT_STATUS` in a shared module. It is a domain rule, not a server implementation detail.

```ts [src/data/orders.ts]
"use server";

import { getRequestEvent, reload } from "@solidjs/web";
import { NEXT_STATUS, type KitchenOrder } from "../lib/orders";

export async function getOrders(): Promise<KitchenOrder[]> {
  const userId = getRequestEvent()?.locals.userId;
  if (!userId) throw new Error("Unauthorized");

  return database.orders.listForBakery();
}

export async function advanceOrder(id: string): Promise<KitchenOrder> {
  const userId = getRequestEvent()?.locals.userId;
  if (!userId) throw new Error("Unauthorized");

  const order = await database.orders.find(id);
  if (!order) throw new Error(`Order ${id} was not found.`);

  const next = NEXT_STATUS[order.status];
  if (!next) throw new Error(`Order ${id} is already complete.`);

  await database.orders.setStatus(id, next);
  return reload({ revalidate: "kitchen-orders" });
}
```

Three rules are visible:

- The caller is checked inside the function. A server function is a public endpoint. The fact that the UI does not show a button does not protect it.
- The transition table is still the only transition logic.
- `reload({ revalidate })` tells the router which query is stale.

A module-level `"use server"` makes every export a server function. The client bundle keeps the typed stub, not the database import.

## Keep the query on the client

```ts
import { query } from "@solidjs/router";
import { getOrders as readOrders } from "../data/orders";

export const getOrders = query(readOrders, "kitchen-orders");
```

The query wrapper still gives preload and the board one cached read. The only difference is where the implementation runs.

## A form that works before JavaScript

A button is convenient. A form is durable. `formAction` makes the same mutation work as a normal HTML post:

```ts
import { formAction } from "@solidjs/router";
import { reload } from "@solidjs/web";

export async function advanceOrderForm(form: FormData) {
  "use server";

  const id = String(form.get("id") ?? "");
  const order = await database.orders.find(id);
  if (!order) throw new Error("Order not found.");

  const next = NEXT_STATUS[order.status];
  if (!next) throw new Error("Order is already complete.");

  await database.orders.setStatus(id, next);
  return reload({ revalidate: "kitchen-orders" });
}

export const advanceOrderAction = formAction(advanceOrderForm);
```

```tsx
<form method="post" action={advanceOrderAction}>
  <input type="hidden" name="id" value={order.id} />
  <button type="submit">Move to the next step</button>
</form>
```

With JavaScript disabled, the browser posts the form and follows the response. With the router mounted, the submit is intercepted and the board is updated through the query cache. The latter is the path a baker uses; the former is the recovery path.

## What the server changes

| Concern | Demo board | Production board |
| --- | --- | --- |
| Source of truth | Module array | Database owned by the bakery |
| Authorization | None | Session plus bakery membership |
| Validation | None | Validate every argument at the endpoint |
| Idempotency | None | A request id or a status precondition |
| Audit | None | Who moved which order, and when |
| Failure | Throw a local error | `throw respond(...)` with a safe message |
| Deployment | Static `dist/` | Client build plus a Fetch server |

The last row is the one people forget. Start mode is a server deployment. `dist/server/server.js` needs a host that can run the Fetch handler, such as Node, Bun, Netlify Functions, Cloudflare Workers, or a Node adapter. A static host that only serves files will not run the order board.

## Before a real bakery uses it

1. **Authenticate the baker.** A shared password is not enough. Use the site session and a role check on every server function.
2. **Validate arguments.** The id is untrusted. A status transition is untrusted. Parse at the boundary.
3. **Add a precondition.** `new → baking` should fail if the order is already `baking`. The transition table is not enough when two tabs click at once.
4. **Record the actor.** “Who moved this order?” is a support question, not a nice-to-have.
5. **Make failures visible.** A full oven, a missing order, and a network failure are different messages.
6. **Test the server path.** A pure transition test does not prove the endpoint checks the session.

The board remains a useful design even when the server arrives. The query still starts early. The projection still keeps rows. The optimistic store still gives immediate feedback. Only the function body moves.

## Checkpoint

- Server functions need `start` mode and the `serverFunctions` transform.
- Every server function is a public endpoint; validate and authorize inside it.
- `query` still owns the cached read on the client.
- `formAction` gives the mutation a no-JavaScript path.
- Start mode changes deployment, not just code.

## Do it yourself

1. Put `NEXT_STATUS` in a shared module and import it from both the client and the server.
2. Add a session check to `getOrders`. Return a safe 403 rather than leaking a database error.
3. Add a precondition that rejects `advanceOrder` when the order is no longer in the expected status.
4. Deploy the start-mode build to a host that runs the Fetch handler. Load `/orders` with JavaScript disabled and submit the form.

## Files touched

- `apps/christ-cakes/vite.config.ts`
- `src/data/orders.ts` (new server module)
- `src/lib/orders.ts` (shared domain types and transitions)
- `apps/christ-cakes/src/pages/Orders.tsx`

This is the end of the series. The public bakery is the beginner path. The board is the advanced path. The server is the next project.
