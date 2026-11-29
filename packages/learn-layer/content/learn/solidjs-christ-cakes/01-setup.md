---
title: "Step 1: Start a Solid 2 App with Vite"
description: "Create the Christ Cakes app with Solid 2, Vite+, and TypeScript. Set up JSX ownership, the browser entry point, and the first component without carrying React or Solid 1.x habits."
series: "solidjs-christ-cakes"
order: 1
feature: "Project setup"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 15
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The first decision is the smallest one that matters: what owns JSX?

In Solid 2, the answer is the renderer, not `solid-js`. Web projects use `@solidjs/web` for DOM rendering and JSX types. Set that correctly once and the rest of the app stops fighting you.

## The packages

The app lives at `apps/christ-cakes`. Its package manifest is intentionally short:

```json [apps/christ-cakes/package.json]
{
  "type": "module",
  "dependencies": {
    "@solidjs/router": "^2.0.1",
    "@solidjs/web": "^2.0.4",
    "solid-js": "^2.0.4"
  },
  "devDependencies": {
    "@solidjs/vite-plugin": "^3.0.1",
    "typescript": "^5.9.3",
    "vite": "^8.3.8",
    "vite-plus": "^0.1.16"
  }
}
```

`solid-js` owns the reactive core and the control-flow components. `@solidjs/web` owns `render`, `Portal`, and the DOM JSX runtime. The Vite plugin compiles JSX into fine-grained DOM operations.

```bash
vp install
vp run dev -- --port 3004
```

Vite+ wraps the dev server, build, and package manager. The app script is `vp dev --port 3004`; if a script shares a name with a built-in command, `vp run <script>` runs yours.

## Point TypeScript at the renderer

Two compiler options do the work:

```json [apps/christ-cakes/tsconfig.json]
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidjs/web",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "lib": ["ES2024", "DOM", "DOM.Iterable"],
    "baseUrl": ".",
    "paths": { "~/*": ["./src/*"] }
  }
}
```

`jsx: "preserve"` leaves the transform to the Solid plugin. `jsxImportSource` tells TypeScript where the JSX namespace lives. If your editor says a JSX element has no call signature, this is the line to check first.

`ES2024` is here because the app later uses `Promise.withResolvers()` in its fake order API. It is a small thing, but a tutorial that pretends the tsconfig does not matter is not a real tutorial.

## The Vite config

```ts [apps/christ-cakes/vite.config.ts]
import { defineConfig } from "vite-plus";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
  plugins: [solid()],
  resolve: { tsconfigPaths: true },
  server: { port: 3004 },
  build: { target: "es2022" },
});
```

`resolve.tsconfigPaths` is what makes the `~/*` alias in `tsconfig.json` work at build time. Without it, the app compiles in the editor and fails in Vite with an unresolved import.

No Babel preset, no JSX pragma, no extra runtime. The plugin is the whole integration.

::BlogAlert{type="info"}
The package `@solidjs/vite-plugin` replaces `vite-plugin-solid`. If you are following a Solid 1.x tutorial and it tells you to install the old plugin, stop and check the version.
::

## The browser entry

The HTML shell is ordinary Vite: one root element and one module script.

```html [apps/christ-cakes/index.html]
<div id="root"></div>
<script type="module" src="/src/index.tsx"></script>
```

The entry imports `render` from the **web** package and mounts a function, not a component instance:

```tsx [apps/christ-cakes/src/index.tsx]
import { render } from "@solidjs/web";
import { Router } from "./router";
import { AppShell } from "./components/AppShell";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");

render(
  () => (
    <Router>
      {(props) => <AppShell>{props.children}</AppShell>}
    </Router>
  ),
  root,
);
```

We will replace the router with real routes in step 4. For now, the shape is the lesson: `render` takes a function that returns JSX. Solid runs that function once to build the DOM. There is no virtual DOM diff and no component re-render loop.

## A component is a function that runs once

Create `src/components/Hello.tsx`:

```tsx
export function Hello() {
  return (
    <section class="section">
      <p class="eyebrow">Christ Cakes</p>
      <h1>Baked with grace.</h1>
      <p>Small-batch cakes, made to order in Kingston.</p>
    </section>
  );
}
```

Then mount it instead of the shell:

```tsx
import { render } from "@solidjs/web";
import { Hello } from "./components/Hello";

render(() => <Hello />, document.getElementById("root")!);
```

That is a complete Solid app. The component function runs once. Anything reactive inside it is a signal read inside JSX, not a state variable that triggers a re-render.

## The trap: React habits

Two habits from React will cost you time:

1. **Do not destructure props.** In `function Cake({ name })`, `name` is read once. Use `function Cake(props)` and read `props.name` in JSX so the property access can track.
2. **Do not pass accessors to children.** Call the signal at the JSX boundary: `<Cake price={price()} />`, not `<Cake price={price} />`.

```tsx
// ✅ the parent gives a value
<CakeCard cake={cake} />

// ✅ the child reads the property where it is used
function CakeCard(props: { cake: Cake }) {
  return <h2>{props.cake.name}</h2>;
}
```

## Checkpoint

At this point you should have:

- a running Vite dev server on port 3004;
- `@solidjs/web` owning JSX;
- a single `render(() => <App />, root)` entry;
- no React `useState`, no `useEffect`, and no `solid-js/web` import.

## Do it yourself

1. Change the hero copy in `Hello.tsx`.
2. Add a second component and render it below the first.
3. Break the `jsxImportSource` on purpose, restart the dev server, and read the error. Put it back.

## Files touched

- `apps/christ-cakes/package.json`
- `apps/christ-cakes/tsconfig.json`
- `apps/christ-cakes/vite.config.ts`
- `apps/christ-cakes/index.html`
- `apps/christ-cakes/src/index.tsx`
- `apps/christ-cakes/src/components/Hello.tsx` (temporary)

Next, we replace the static copy with signals and derived state.
