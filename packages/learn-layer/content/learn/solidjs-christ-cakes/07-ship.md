---
title: "Step 7: Ship It: Accessibility, Motion, and the Build"
description: "Finish Christ Cakes with a focus-visible pass, reduced-motion support, guarded localStorage reads, and a static build you can deploy anywhere. Then decide what the demo should become."
series: "solidjs-christ-cakes"
order: 7
feature: "Polish & deployment"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 15
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

The app works. Shipping is the part where you decide what “works” means for someone who is not you.

Three things matter more than another section: keyboard access, motion preferences, and a build that fails loudly before a customer sees it.

## Keyboard access

The first thing on every page is a skip link:

```tsx [apps/christ-cakes/src/components/AppShell.tsx]
<a class="skip-link" href="#main">Skip to content</a>
<SiteHeader />
<main id="main">{props.children}</main>
```

The link is visually hidden until it receives focus. The main element has an id, so the browser moves focus and scroll position together.

The global focus ring is not removed:

```css [apps/christ-cakes/src/styles.css]
:focus-visible {
  outline: 2px solid var(--wine);
  outline-offset: 4px;
}
```

The drawer is a real dialog:

```tsx
<aside
  class="cart-drawer"
  role="dialog"
  aria-modal="true"
  aria-labelledby="cart-title"
>
```

It closes on `Escape`, locks body scroll while open, and focuses the close button. The quantity controls are a labelled group. The cart button announces the item count in its accessible name.

The form is next: every input has a label and a name, `aria-invalid` is set only when the error is visible, and the submit state is text (“Sending the order…”), not a spinner alone.

## Motion preferences

The marquee, the drawer slide, and the card hover all respect reduced motion:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .marquee-track {
    animation: none;
  }
}
```

The hardcoded `!important` is deliberate for a global safety net. Component-level animation can still opt into a longer duration with a media query if the motion is essential to understanding.

## Guard the storage boundary

`localStorage` is an external API. Treat it like one:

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
```

The important parts are not the `try/catch`. They are:

- `unknown` after `JSON.parse`, then a type guard;
- a guard for environments without `localStorage`;
- a fallback to an empty cart, not a crash.

A cart is not important enough to take down the page.

## Build the static app

```bash
vp build
```

The output is a static `dist/`:

```text
dist/index.html
dist/assets/index-*.css
dist/assets/index-*.js
```

The current build is roughly **138 kB of JavaScript** and **29 kB of CSS** before gzip. For a four-page Solid app with a router and no component library, that is the honest number.

Preview it locally:

```bash
vp preview --port 3004
```

Any static host works: Vercel, Netlify, Cloudflare Pages, GitHub Pages, or an object store behind a CDN. The router uses the History API, so configure a fallback to `index.html` for unknown paths. Without it, a direct visit to `/menu` returns a 404 from the host before the app can route.

## Typecheck before the build

The package script is intentionally strict:

```json
{
  "scripts": {
    "build": "vp run typecheck && vp build",
    "typecheck": "tsc --noEmit"
  }
}
```

One caveat from the monorepo: `vp run` can discover task graphs across workspace packages. If an unrelated package has a broken config, run the app’s checks directly:

```bash
cd apps/christ-cakes
npx tsc --noEmit
vp build
```

That is not a Solid problem. It is the cost of a shared workspace.

## What this app deliberately does not do

- It does not take payment.
- It does not persist orders.
- It does not send email.
- It does not have an admin view.

The order boundary is a local promise. Replacing it with a real API is the next project, and it is a good one: a POST route, server validation, rate limiting, and a confirmation email. The UI contract stays the same.

## What I would add next

1. **A real order endpoint** with server-side validation and an idempotency key.
2. **A custom cake builder** with size, flavour, and writing fields.
3. **A pickup calendar** driven by available slots, not a free date input.
4. **Image uploads** for reference cakes, stored outside the app server.
5. **A CMS** for the menu and the story copy, so the baker can edit without a deploy.

None of those require changing the Solid fundamentals: a store for the cart, memos for derived values, boundaries for async, and a form that tells the truth.

## The series in one table

| Step | Idea | Where it lives |
| --- | --- | --- |
| 1 | Solid 2 + Vite | `package.json`, `vite.config.ts`, `src/index.tsx` |
| 2 | Signals and memos | `cart-ui.ts`, `Menu.tsx` |
| 3 | Stores and persistence | `cart.ts`, `CartDrawer.tsx` |
| 4 | Router 2 and the shell | `router.tsx`, `AppShell.tsx` |
| 5 | Async data and boundaries | `Menu.tsx`, `catalog.ts` |
| 6 | Forms and derived validation | `Checkout.tsx` |
| 7 | Accessibility and shipping | `styles.css`, `AppShell.tsx` |

## Run it

```bash
cd apps/christ-cakes
vp install
vp dev --port 3004
```

The original 2021 page is still at [titan-65/bug-free-octo-meme](https://github.com/titan-65/bug-free-octo-meme). The rebuild is the version that can teach: typed, tested by the compiler, and small enough to read in an afternoon.

If you build your own version, change the name, the copy, and the cakes. Keep the boundaries.
