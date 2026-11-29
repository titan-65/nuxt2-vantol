---
title: "SolidJS in Practice: Rebuild Christ Cakes"
description: "A seven-step rebuild of a small bakery site in Solid 2. Start with signals, grow into stores, routing, async data, forms, and a finished order flow — using a real app you can run."
series: "solidjs-christ-cakes"
releaseDate: 2026-11-28
difficulty: "Beginner"
estMinutes: 125
img: "/learn-solidjs-christ-cakes.jpg"
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1636919468/DSC_0988_zsfhgy.jpg"
  website: "https://vantolbennett.com"
---

In 2021 I built a tiny bakery page for Christ Cakes: two HTML files, Tailwind from a CDN, and a lot of lorem ipsum. It did its job. It was not a real application.

This series rebuilds it in **Solid 2** — not as a toy snippet, but as the app that now lives in this monorepo: a cake catalog, filters, a persistent cart, checkout validation, and a confirmation flow. Each step takes one idea and puts it into the running code.

::BlogAlert{type="info"}
Solid 2.0 is the current stable release. It is **not** Solid 1.x with a new version number: effects have two phases, stores use draft setters, writes stage until the microtask, and `createResource` is gone. The series calls those differences out where they matter.
::

## What you will build

- A Vite + Solid 2 app with a typed component tree.
- Signals and memos for the pieces that change often.
- A store for the cart, with draft updates and `localStorage` persistence.
- Solid Router 2 with real anchors and a shared layout.
- Async data through an async memo, `<Loading>`, and `<Errored>`.
- A checkout form with derived validation and an async order boundary.
- A final pass on focus, reduced motion, and shipping the static build.

## The steps

1. **[Start a Solid 2 app with Vite](/learn/solidjs-christ-cakes/01-setup)** — packages, entry point, JSX ownership, and the first component.
2. **[Signals, memos, and the cost of a rebuild](/learn/solidjs-christ-cakes/02-signals)** — `createSignal`, `createMemo`, and why reads are function calls.
3. **[Stores and the cake box](/learn/solidjs-christ-cakes/03-stores)** — `createStore`, draft setters, `For`, and persistence.
4. **[Routing without a wrapper](/learn/solidjs-christ-cakes/04-routing)** — `createRouter`, route objects, plain anchors, and the app shell.
5. **[Async data with Loading and Errored](/learn/solidjs-christ-cakes/05-async)** — async memos, boundaries, filters, and skeletons.
6. **[Forms, derived validation, and the order flow](/learn/solidjs-christ-cakes/06-forms)** — field signals, error memos, and an async submit.
7. **[Ship it: accessibility, motion, and the build](/learn/solidjs-christ-cakes/07-ship)** — focus, reduced motion, persistence, and `vp build`.

## The code

The app lives at `apps/christ-cakes` in the Vantol Bennett monorepo. The original 2021 page is preserved at [titan-65/bug-free-octo-meme](https://github.com/titan-65/bug-free-octo-meme). The rebuild keeps the name and the occasion; everything under the hood is new.

Each step ends with the files it touched, so you can read the finished app beside the lesson. Start with step one and keep the dev server open.

## When you are ready for more

The **[advanced series](/learn/solidjs-advanced)** builds the baker's side of the same app: route data, projections, async holds, optimistic actions, diagnostics, and the server boundary. It assumes you can already explain signals, stores, and `<Loading>`.
