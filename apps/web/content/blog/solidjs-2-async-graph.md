---
title: "Solid 2.0: After Five Years, Async Finally Joins the Graph"
description: "Solid 2.0 is stable. Async computations, server functions, draft stores, a Rust compiler, and a much smaller API — here is what actually changed, what breaks, and what Vue and Nuxt developers should steal from it."
date: 2026-11-28
tag: "Technology"
img: "https://images.unsplash.com/photo-1555066931-4365d14bab8c"
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1767533048/PXL_20251010_202726442_2_hhudfr.jpg"
  website: "https://vantolbennett.com"
readTime: 11
keywords: [solidjs, solid 2, signals, reactivity, typescript, vite, frontend, solidstart]
language: "TypeScript"
rating: 5
---

# Introduction

On November 16, 2026, [Solid 2.0 shipped stable](https://www.solidjs.com/blog/solid-2-0-the-long-hold). Five years after 1.0, and roughly two and a half years after the real work started, Ryan Carniato's framework did something rarer than a version bump: it changed what a reactive graph is responsible for.

Solid 1.0 bet on fine-grained reactivity when that was an unusual position. In 2026, signals are in Angular, Svelte's runes, Vue Vapor, a TC39 proposal, and even the conversation around React's compiler. That bet paid off. But the problem that never went away was async — every framework, Solid included, treated a pending network request as a condition the synchronous core had to weather.

Solid 2.0 stops weathering it. A computation can return a promise or an async iterator, and everything downstream understands. That one decision cascades through the API, the tooling, and the migration story.

<!--more-->

::BlogAlert{type="info"}
This is not a "switch your Nuxt app to Solid" post. It is a look at the release that finally made async a first-class citizen of a reactive graph — and at the parts worth borrowing even if you never write a `.tsx` file.
::

# The Model: Async Is a Value, Not a State Machine

In Solid 1.x, fetching data meant `createResource`, plus `loading`, plus `error`, plus a `Suspense` boundary, plus whatever you did to avoid race conditions when the user changed a filter faster than the network responded.

In Solid 2.0, it means a memo that happens to be async:

```tsx [Profile.tsx]
import { createMemo, isPending, Loading } from "solid-js";

function Profile(props: { id: string }) {
  const user = createMemo(() => fetchUser(props.id));

  return (
    <Loading fallback={<Skeleton />}>
      <h1 class={{ stale: isPending(user) }}>{user().name}</h1>
    </Loading>
  );
}
```

That is the whole fetching story. `user` is a computed value. `<Loading>` owns initial readiness. When `props.id` changes, the old answer stays on screen while the new one is in flight, and `isPending(user)` tells you a change is coming for *this* question — not "is anything fetching anywhere."

The guarantees that used to be application code now live in the graph:

- Race conditions are resolved by the runtime, not by an effect that tracks a request ID.
- Speculative state is rolled back automatically when the server remains the authority.
- The framework knows which reads produced which values, so it can hold an update until the new answer arrives.

That last point has teeth. A write to an input of an async computation is **held** until that computation produces its next answer, and everything else in the same update waits with it. For a single fetch, that is exactly what you want. For a dashboard where a shared date selector feeds six independent queries, it means one slow endpoint can hold the whole screen. The migration docs are refreshingly blunt about this and recommend converting [one fetch at a time](https://docs.solidjs.com/migration/data-fetching-from-solid-1), choosing the refetch behavior per fetch rather than flipping everything at once.

::Callout{icon="🧠" title="The Mental Shift"}
Solid 2.0 does not add a better loading flag. It removes the need to model loading, error, and transition as separate state machines, because the graph already knows the shape of the dependency and whether a new answer is pending.
::

# Server Functions Came Home

SolidStart introduced server functions in early 2022. In Solid 2.0 they are core, backed by `@solidjs/web/server-functions`, with ordinary `"use server"` functions that compile into typed RPC over `Request`/`Response`.

```ts [todos.ts]
import { reload } from "@solidjs/web";

export async function addTodo(title: string) {
  "use server";
  await db.insert(title);
  return reload({ revalidate: "todos" });
}
```

Anything referenced only inside the function body never reaches the client. Validation, auth, and logging are just lines of code inside the body — not framework hooks. The directive boundary is the privacy mechanism.

The part I did not expect: server functions also support persistent connections over Server-Sent Events, with an async generator on the server and a memo on the client.

```ts [stock.ts]
import { live } from "@solidjs/web/server-functions";

const stockPrice = live(async function* (symbol: string) {
  "use server";
  for await (const tick of subscribe(symbol)) yield tick.price;
});

// in a component
const price = createMemo(() => stockPrice());
```

Streaming values as reactive values, with the same `Loading` and `isPending` semantics as a one-shot fetch. That is a much cleaner primitive than hand-rolling an `EventSource` into a signal and hoping the cleanup is right.

# Less API, More Guarantees

The release notes lead with capability, but the more impressive part is subtraction. Solid 2.0 removed APIs that existed to work around the old execution model.

| Solid 1.x | Solid 2.0 replacement |
| --- | --- |
| `createResource` | Async `createMemo` + `<Loading>` |
| `batch` | Writes batch by default; `flush()` for a synchronous boundary |
| `startTransition` / `useTransition` | Held updates; `isPending()` / `latest()` |
| `on` | Reads live in the effect's compute function |
| `createComputed` | `createMemo` or a split effect |
| `createMutable` / `produce` | `createStore` with draft setters |
| `<Suspense>` / `<ErrorBoundary>` / `<SuspenseList>` | `<Loading>` / `<Errored>` / `<Reveal>` |
| `<Index>` | `<For keyed={false}>` |
| `classList` | Object or array form of `class` |

Effects are the clearest example of the new split. In 1.x, tracking and side effects lived in one callback. In 2.0 they are two phases:

```tsx
// Solid 1.x
createEffect(() => {
  document.title = title();
});

// Solid 2.0 — compute tracks, effect applies
createEffect(
  () => title(),
  (value) => {
    document.title = value;
  },
);
```

The compute function reads reactive values and must stay free of application writes. The effect function is untracked, performs imperative work, and returns its own cleanup. It is a smaller surface, but a stricter one: development builds now reject writes inside ordinary owned scopes such as component bodies and memo computations, and they warn when a component body reads a reactive value at the top level.

Signals also stage their writes. A setter call commits on the next microtask, so a read immediately after `setCount(1)` still returns the previous value until the queue flushes. Most event handlers never notice. Tests absolutely do:

```ts
setCount(2);
flush();
expect(count()).toBe(2);
```

Stores followed the same philosophy. The setter now hands you a mutable draft instead of a path expression:

```ts
const [state, setState] = createStore({ user: { address: { city: "" } } });

setState((draft) => {
  draft.user.address.city = "Paris";
});
```

`produce` disappears because the draft *is* the API. `reconcile` runs against a selected draft. `unwrap` becomes `snapshot`, `mergeProps` becomes `merge`, and `splitProps` becomes `omit`.

# The Toolchain Got the Same Treatment

Solid 2.0 ships a compiler written in Rust on top of Oxc, and the new `@solidjs/vite-plugin` uses it by default. No configuration, no migration. The Babel preset is still available.

The published numbers are not subtle:

| Workload | Babel plugin | Oxc compiler | Speedup |
| --- | --- | --- | --- |
| Fixture corpus (88 files, 175 KB) | 440 ms | 19 ms | 23x |
| 129 KB single module | 545 ms | 9.4 ms | 58x |
| 1 MB single module | 24,975 ms | 70 ms | 355x |

Bigger than the raw speed is what the plugin absorbed. `start: true` now gives you a complete app on plain Vite — entries, dev serving, build, file-system routing, API routes, SSR when you ask for it, and a `handleRequest(request)` production contract that speaks the same Fetch-style language as Cloudflare Workers, Netlify, Nitro, Bun, and `deno serve`.

That is also why SolidStart is retired. Its job was to fill gaps in core; over the 2.0 cycle, server functions moved into core, the serving layer moved into start mode, and file-system routing moved into a router-neutral package. What remained was a wrapper around things that no longer needed wrapping. Existing SolidStart apps keep receiving maintenance releases, but new work goes into start mode, Solid Router 2.0, and Solid Meta 1.0.

# Built to Be Written by Agents — and Debugged by Them

Every framework claims to work well with AI. Usually that means the model has seen a lot of it. Solid's argument is different: a fine-grained graph knows exactly what was read, where, and what will update, so it can tell you when a reactive mistake happens instead of silently rendering the wrong thing.

Development builds now emit stable diagnostic codes with a source location and a fix:

```bash
[STRICT_READ_UNTRACKED] Reactive value read directly in an effect callback will not update.
Move it into a tracking scope (JSX, a memo, or an effect's compute function).
in <App> › <Item> › effect
at http://localhost:5173/src/Item.tsx:12:19
[STRICT_READ_UNTRACKED] what it means and how to fix it:
https://docs.solidjs.com/reference/solid-js/diagnostics/strict-read-untracked
[STRICT_READ_UNTRACKED] agent repair guide:
node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md#strict_read_untracked
```

Async in the graph also lets the runtime detect waterfalls, poorly constructed effect loops, and graph shapes that fan out or fan in too widely. The same observability powers the updated Sentry plugin in production, and Solid 2.0 ships experimental support for ReactiveScript and TSRX, both betting that compilation can make agent-authored UI safer.

I am skeptical of most "AI-ready framework" claims, because they usually describe training data rather than correctness. This one is at least falsifiable: either the diagnostic fires on a real mistake and names the fix, or it does not. That is the right kind of claim.

::BlogAlert{type="warning"}
A passing type check is **not** proof that a Solid 1.x integration works on 2.0. Compiler transforms, root event delegation, hydration IDs, and async scheduling are runtime contracts. The migration guide is explicit about testing initial load, changed-input updates, manual refresh, successful and failed mutations, and boundary recovery as separate states.
::

# What Breaks, and What to Do About It

This is an application-level upgrade, not a dependency bump. The package graph moved:

```ts
// Solid 1.x
import { createStore, reconcile } from "solid-js/store";
import { hydrate, render } from "solid-js/web";

// Solid 2.0
import { createStore, reconcile } from "solid-js";
import { hydrate, render } from "@solidjs/web";
```

The JSX type owner is now the renderer (`@solidjs/web`), not `solid-js`. The Vite plugin is `@solidjs/vite-plugin`, not `vite-plugin-solid`. Alternate renderers moved to `@solidjs/h`, `@solidjs/html`, and `@solidjs/universal`.

The recommended order is sensible: record a passing 1.x baseline, upgrade the runtime, renderer, compiler, and adapters together, fix the package boundary, then convert timing, effects, stores, resources, and rendering one subsystem at a time. There is a [migration assistant](https://github.com/solidjs-community/solid-migration-assistant) that scans for the obvious sites, but the docs are clear that it flags patterns, not behavior.

The async hold is the change most likely to surprise teams. Converting every fetch at once changes update timing everywhere, and a shared input can end up waiting on the slowest query. Convert one fetch at a time; choose per fetch whether a refetch should present as pending; keep a `Loading` boundary for first readiness and `isPending` for a changed answer.

The ecosystem is in better shape than most 2.0 releases: Solid Router 2.0, Solid Meta 1.0, Kobalte, Solid Primitives, Solid Testing Library, Storybook, AG Grid, and TanStack Router/Query all have 2.0-compatible releases or templates. But "compatible release" is the bar. Audit anything that imports removed paths or depends on 1.x effect, store, or resource behavior.

# What a Vue or Nuxt Developer Should Take From This

Vue's `ref` and `computed` already give you most of the mental model, and Nuxt's async data layer already centralizes a lot of this. So the practical lessons are not API translations. They are design lessons:

1. **Loading is not a boolean.** `isPending` names *which* question is awaiting a new answer. That is a better primitive than a global `loading` flag, even if your framework makes you compose it yourself.
2. **Held updates are a product decision.** Keeping stale content visible during revalidation is usually better than a skeleton flash. Making it the default forces you to think about which updates should block and which should not.
3. **Diagnostics beat documentation.** A framework that can point at the exact line where reactivity was lost is worth more to an agent-driven workflow than another guide.
4. **Subtraction is a feature.** Removing `batch`, `produce`, and `createResource` sounds like churn until you see the replacement: default batching, draft setters, and ordinary async memos. Fewer escape hatches means fewer ways to be subtly wrong.

Would I move this Nuxt site to Solid? No. The site is built on Nuxt Content, layers, and a Vue component ecosystem that would take real work to replace, and Solid 2.0 does not offer a migration path for that stack — it offers a better model for a new one.

Would I start a new interactive app in Solid 2.0? If the app is async-heavy and the team is small, yes. The value proposition is no longer just "fast." It is "the hard parts are in the graph, so the application code is smaller."

# The Long Hold Is Over

The release post ends with a nice detail: *The Long Hold* is itself a diagnostic in Solid 2.0 — it fires when a pending state has been shown but enough time has passed since the last input. The name fits. Async was the long hold, and the team spent years rewriting the reactive core until the model held up.

Solid 2.0 is not a release you adopt because signals are fashionable. It is a release you adopt because the framework finally made a promise that most UI frameworks still leave to application code: async is part of the system, not a condition it has to survive.

```bash
npm create solid@latest
```

The docs and migration guides are live at [docs.solidjs.com](https://docs.solidjs.com), and the 2.0 RFCs are in the [Solid repository](https://github.com/solidjs/solid/blob/next/documentation/solid-2.0/README.md).

---

*If you are migrating a Solid 1.x app, start with the [official migration guide](https://docs.solidjs.com/migration/from-solid-1) and convert one subsystem at a time. The type checker will not save you from a scheduling change.*
