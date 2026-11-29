---
title: "Step 4: Routing Without a Wrapper"
description: "Add Solid Router 2 to Christ Cakes with createRouter, route objects, real anchors, and a shared app shell. Keep navigation accessible without wrapping every link in a component."
series: "solidjs-christ-cakes"
order: 4
feature: "@solidjs/router 2"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 18
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

Solid Router 2 changed the shape of routing. There is one router instance, a route tree defined as objects, and plain `<a href>` elements. There is no `<Routes>` component to nest or `<Link>` wrapper to remember.

That is a good thing for a small bakery app: the browser keeps its normal idea of a link, and the router upgrades the interaction.

## Define the tree once

```tsx [apps/christ-cakes/src/router.tsx]
import { createRouter } from "@solidjs/router";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import About from "./pages/About";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/NotFound";

export const Router = createRouter({
  routes: [
    { path: "/", component: Home },
    { path: "/menu", component: Menu },
    { path: "/about", component: About },
    { path: "/order", component: Checkout },
    { path: "*404", component: NotFound },
  ],
});

export const { paths } = Router;
```

The config is the single source of truth for matching and for the typed `paths` builder. The instance is the provider. There is no second server router and no raw route array to export.

`paths` is optional here. It gives you typed URL builders:

```tsx
<a href={paths()}>Home</a>
<a href={paths.menu}>The menu</a>
```

The app mostly uses ordinary strings because there are four routes and no parameters. Strings are still real anchors, and the router intercepts them. We will use `paths` again when a route needs a parameter.

## Mount the instance as the layout provider

```tsx [apps/christ-cakes/src/index.tsx]
import { render } from "@solidjs/web";
import { Router } from "./router";
import { AppShell } from "./components/AppShell";

render(
  () => (
    <Router>
      {(props) => <AppShell>{props.children}</AppShell>}
    </Router>
  ),
  document.getElementById("root")!,
);
```

The child of `Router` is a render prop, not a component child. It stays mounted for the life of the app and receives `props.children`, which is the matched page. This is where the header, footer, and cart drawer live.

```tsx [apps/christ-cakes/src/components/AppShell.tsx]
export function AppShell(props: { children?: JSX.Element }) {
  const location = useLocation();

  createEffect(
    () => location.pathname,
    () => window.scrollTo({ top: 0, behavior: "auto" }),
  );

  return (
    <div class="app-shell">
      <SiteHeader />
      <main id="main">{props.children}</main>
      <SiteFooter />
      <CartDrawer />
    </div>
  );
}
```

`useLocation` is a hook because it reads the live session. `paths` is on the instance because it is a fact about the app. That split is the mental model: could two requests disagree? Then it is a hook.

## Mark the current page

The header reads `location.pathname` in the class expression:

```tsx [apps/christ-cakes/src/components/SiteHeader.tsx]
const location = useLocation();

<For each={NAV}>
  {(item) => (
    <a
      class={location.pathname === item.href ? "nav-link is-active" : "nav-link"}
      href={item.href}
    >
      {item.label}
    </a>
  )}
</For>
```

Because `location.pathname` is read inside the JSX expression, only that anchor's class updates when the route changes. The rest of the header does not re-render.

The router also sets `aria-current` on matching anchors. The class is for the visual state; the attribute is for assistive technology.

## Close the mobile menu on navigation

The mobile menu is local UI state, but it should not survive a route change:

```tsx
const [mobileOpen, setMobileOpen] = createSignal(false);

createEffect(
  () => location.pathname,
  () => setMobileOpen(false),
);
```

This is a legitimate use of an effect: a route change is an external event, and the menu is imperative UI state. The compute function reads the location; the apply function closes the menu.

## What about lazy routes?

For a four-page bakery, eager imports are the right default. Code splitting four pages saves less than the extra request costs on a warm cache.

When a page grows, the route tree supports lazy components and lazy subtrees:

```tsx
import { lazy } from "solid-js";

const Admin = lazy(() => import("./pages/Admin"));

{ path: "/admin", component: Admin }
```

One tree, still typed, still one router. You do not mount a second router for a feature area.

## Checkpoint

- `createRouter({ routes })` returns the provider instance and the typed `paths` builder.
- The `Router` child is a render prop; use it for the shell.
- Links are plain anchors. The router intercepts them.
- `useLocation`, `useParams`, and `useNavigate` are session hooks.
- `*404` handles unmatched URLs.

## Do it yourself

1. Add a `/journal` route with a simple page component.
2. Link it from the footer and the mobile menu.
3. Add a `data-pending` class or a small loading state with `useIsRouting`.
4. Change one anchor to a button with `onClick={() => navigate("/menu")}`. Note what the browser loses: middle-click, copy link, and open in a new tab.

## Files touched

- `apps/christ-cakes/src/router.tsx`
- `apps/christ-cakes/src/index.tsx`
- `apps/christ-cakes/src/components/AppShell.tsx`
- `apps/christ-cakes/src/components/SiteHeader.tsx`

Next, the menu stops being a static array and becomes an async boundary.
