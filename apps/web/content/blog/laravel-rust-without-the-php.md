---
title: "Laravel Rust: I Never Wanted to Write PHP. This Is the Version I'll Try."
description: "Laravel Rust hit beta on December 1, 2026 — Laravel's conventions, rebuilt on Axum and Tokio. A first look at what actually shipped, what the 18x benchmark hides, and why the frontend is Inertia and Vue, not Nuxt."
date: 2026-12-02T09:00:00
tag: "Technology"
img: "/blog-laravel-rust.png"
author:
  name: "Vantol Bennett"
  img: "https://res.cloudinary.com/ddszyeplg/image/upload/v1767533048/PXL_20251010_202726442_2_hhudfr.jpg"
  website: "https://vantolbennett.com"
readTime: 15
keywords: [laravel rust, rust, axum, tokio, inertia, vue, php, taylor otwell, durable workflows]
language: "Rust"
rating: 5
---

I have been avoiding Laravel for years, and it was never Laravel's fault.

The framework is good. The docs are better than most. The conventions are the kind you only get from fifteen years of people building the same shape of application. Every time I looked at it, I understood why people swear by it.

Then I opened a file, saw the dollar signs, and left.

That is a taste argument, not a technical one. PHP runs a large part of the web, it pays a lot of bills, and I am not here to relitigate it. I just did not want to spend my evenings writing it. Rust, on the other hand, is a language I have enjoyed experimenting with. So when Laravel announced a Rust version, the thing that had always stopped me disappeared.

On December 1, 2026, [Laravel Rust entered beta](https://laravel.com/blog/introducing-laravel-for-rust). Same philosophy, same batteries, different runtime. Taylor Otwell built it in about two months, with heavy use of coding agents, and shipped it at near feature parity with Laravel PHP.

I have also wanted Laravel and Nuxt to be a real stack for years. I need to be honest about that too: **Laravel Rust does not ship a Nuxt adapter.** What it ships is Inertia, and Inertia means Vue. That is the first thing to get straight.

<!--more-->

# Main Content

## What actually shipped

This is not a line-by-line port. Taylor has been clear that Laravel Rust is a reimagining: every API was redesigned for Rust, and the legacy pieces that do not fit Rust or agent-assisted development were left out.

Under the framework: Axum and Tokio, async all the way down. Handlers, middleware, database queries, the HTTP client, Redis, queues, S3, SQS, and WebSockets are non-blocking. Blocking work like bcrypt and local disk I/O is pushed onto Tokio's blocking pool.

What is in the box:

- Routing, middleware, sessions, authentication, authorization, and policies
- An ORM with typed columns and relationships, plus a query builder, migrations, seeding, pagination, and Redis
- Queues on the database, Redis, or SQS, with chains, batches, retries, and a scheduler
- Durable workflows — new to Laravel, not just new to Rust
- Events and broadcasting, including a Rust Reverb server
- Mail, notifications, file storage, social login, feature flags, and OpenTelemetry tracing
- Inertia v3 for React, Vue, and Svelte, with SSR, deferred props, live props, and prefetching
- Server-rendered views with Jinja-style templates
- Isolated full-stack tests that run in parallel
- One compiled binary

The version is `0.1.2`, MIT licensed. Laravel says it plans to call it stable after six to eight weeks of feedback. It requires Rust 1.99 or newer.

```bash [terminal]
laravel new example-app --rust
cd example-app
laravel migrate
laravel dev
```

`laravel dev` starts the server, a queue worker, and Vite Plus together. New apps come with Inertia, React, TypeScript, Tailwind, and Vite Plus preconfigured. Your crate is always named `app`, so imports start with `app::`.

One caveat on the "one binary" line: that is the Rust application. If you enable Inertia server-side rendering, you also run a Node process (`node bootstrap/ssr/app.js`) to render pages. The backend is one binary; the frontend still has a build step and, with SSR, a runtime.

## The code is Laravel-shaped, and that is the point

A model is a struct. Fields are columns. Nullable columns are `Option<T>`. Relationships are attributes.

```rust [src/models/post.rs]
use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::User;

#[model]
pub struct Post {
    pub id: i64,
    pub user_id: i64,
    pub title: String,
    pub body: Option<String>,
    #[default]
    pub votes: i64,
    pub published_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}
```

A handler loads models and returns an Inertia page. No serializer, no API resource, no client-side fetch.

```rust [src/http/handlers/posts.rs]
use laravel::inertia::{self, Page, props};

use crate::models::Post;

pub async fn index() -> laravel::Result<Page> {
    let posts = Post::query()
        .filter(Post::votes.gt(100) & Post::published_at.is_not_null())
        .order_by(Post::published_at.desc())
        .get()
        .await?;

    Ok(inertia::render("Posts/Index", props! { posts }))
}
```

Here is the part PHP cannot give you: `Post::votes` is a typed column. Comparing it to a string fails the build. Renaming a database column and forgetting a query fails the build. Relationship names and validated input fields are checked before anything runs.

Validation goes further than types. Every input struct must declare who may submit it, or the code will not compile.

```rust [src/http/handlers/posts.rs]
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Post, User};

#[laravel::input(fills = Post)]
#[validate(authenticated)]
pub struct StorePost {
    #[validate(required, max_length(255))]
    pub title: String,
    #[validate(required)]
    pub body: String,
}

pub async fn store(
    Authenticated(user): Authenticated<User>,
    Valid(input): Valid<StorePost>,
) -> laravel::Result<Redirect> {
    let post = create!(Post { user: &user, ..input }).await?;

    Ok(redirect!(posts::show, &post))
}
```

Because `..input` only fills the columns declared on `StorePost`, extra fields sent by a client are ignored. `Password` keeps plaintext out of logs. `PasswordHash` does not implement `Serialize`, so a password hash cannot leak into an Inertia prop by accident. Those are the kinds of bugs you normally catch in review, if you catch them at all.

Routes generate URLs through macros like `route!(posts::show, &post)` and `redirect!(posts::show, &post)`. String URLs are not required, so renaming a handler path does not leave dead links behind.

## The benchmark is real. So is the build time.

Laravel's numbers, measured on Laravel Cloud with the same application and instance size:

|                            | Laravel Rust | Laravel PHP |
| -------------------------- | -----------: | ----------: |
| Peak throughput            |  1,774 req/s |    97 req/s |
| Median latency at 50 req/s |        62 ms |       78 ms |
| Memory at 50 req/s         |        16 MB |      134 MB |
| Median wake from sleep     |       154 ms |      712 ms |
| CPU at 50 req/s            |          ~4% |        ~52% |

That is 18x the throughput, roughly an eighth of the memory, and a wake time fast enough that scale-to-zero stops feeling like a penalty.

Apply the usual skepticism. This is a vendor benchmark, on a read-only workload, on their platform, reported as the busiest ten-second window in a twenty-minute ramp. It is not your app, your queries, or your traffic. But an 18x gap is not a rounding error. Even if your workload cuts it in half, it changes what one instance can absorb.

The catch is compile time. A cold build on Laravel Cloud takes a median of about three minutes, against 27 seconds for Laravel PHP. On a laptop, the first build of a large dependency graph is worse. Rust does a lot of checking up front, and you feel it every time you touch a dependency.

New apps ship with two defaults that make this survivable:

- A shared Cargo build directory at `~/.cargo/build/laravel-rust`, so three apps or three worktrees do not compile the same dependency tree three times.
- A trimmed dev profile: `debug = "line-tables-only"` for your code and `debug = false` for third-party crates.

Incremental builds are fine. Clean builds are the tax. If you are used to Vite's instant server start, the first `laravel dev` will feel like a different sport.

## The feature I did not expect to care about

Every new Laravel Rust app ships with agent instructions:

- `AGENTS.md` with the app layout, conventions, and verification commands
- `CLAUDE.md` that imports `@AGENTS.md`
- `.agents/skills/` with seven focused skills
- The complete Markdown docs for your exact `Cargo.lock` version, bundled inside the `laravel-rust` crate

The skills cover writing Laravel Rust apps, database and models, validation and input, auth and authorization, queues and workflows, testing, and the Inertia frontend. A helper script prints the path to the version-matched docs, so an agent reads the real guide for the installed version instead of guessing from training data.

This is the first framework release I have seen that treats "the agent will write most of this" as a design constraint rather than a blog post. Taylor's framing is blunt: humans will increasingly neither write nor manually read application code at scale, so guardrails, strict compilers, and conventions matter more than ever.

I buy that, partly because this site already works that way. My frontend has an `AGENTS.md` and a Vite+ toolchain that an agent can verify against. The weak point has always been the backend: an agent can write a plausible auth flow, but it cannot prove the flow is safe. A compiler that refuses to build an input struct without an authorization rule is a different kind of feedback.

The bundled, version-matched docs are the underrated part. Most agent failures I see are not reasoning failures. They are a model confidently using last year's API. Shipping the docs inside the crate fixes that at the source.

## The frontend is Inertia, not Nuxt

Here is where I have to correct a hope I have carried for years.

I wanted Laravel and Nuxt in one repository. That pairing existed once: the `nuxt-laravel` module and `m2s/laravel-nuxt` generated a Nuxt SPA into Laravel's `public/` directory, proxied the dev server, and shared cookies and session state. It was Nuxt 2-era glue, and it required two routers to share one URL space. Nuxt 3 moved the frontend onto Nitro, and the bridge stopped making sense.

Laravel Rust's answer is Inertia, and it is a better answer. Inertia removes the API: the Rust handler returns a page component and its props, and Inertia swaps pages in the browser without a full reload. There is no REST layer, no client cache, and no loading state to invent. The router stays on the server, where Laravel's conventions live.

That means Vue, not Nuxt. Inertia ships client adapters for React, Vue, and Svelte. Nuxt is not one of them, and it cannot be without turning off the router, the server engine, and most of what makes Nuxt Nuxt. So the frontend for a Laravel Rust app is a Vue application, mounted by Inertia.

A page is a Vue single-file component in `resources/js/pages`, and the props arrive as typed data:

```vue [resources/js/pages/Posts/Index.vue]
<script setup lang="ts">
type Post = {
  id: number;
  title: string;
  votes: number;
};

defineProps<{ posts: Post[] }>();
</script>

<template>
  <ul>
    <li v-for="post in posts" :key="post.id">{{ post.title }} — {{ post.votes }} votes</li>
  </ul>
</template>
```

The handler from earlier renders `"Posts/Index"`, and this component receives `posts` directly. No `useFetch`, no API client, no client-side serialization. Forms use Inertia's `<Form>` component or `useForm` hook against Rust handlers; validation errors come back as props and redirects become Inertia visits. Deferred and live props let a slow query, or a broadcast, refresh one part of the page without a full navigation.

What you give up is the Nuxt module ecosystem: file-based routing, auto-imports, Nitro server routes, Nuxt Content, and the rest. What you keep is Vue 3, single-file components, TypeScript, Tailwind, and Vite Plus. For a product surface behind a login, that is a trade I will take. For this site, with its content collections and SEO requirements, it is not a trade I would make today.

::BlogAlert{type="info"}
Nuxt UI is not Nuxt. Nuxt UI's Vue package works with Inertia (`router: 'inertia'`) and there are Laravel starter kits built on it. That gives you Nuxt's component library and design language, not Nuxt's framework, router, modules, or server engine. Worth knowing before you read "Laravel + Nuxt" somewhere and assume it means the framework.
::

### Nuxt can wait

I was talking about Nuxt 5 in the future tense, and that is still where it belongs. As of today, Nuxt 5 does not exist: Nuxt 4.7.1 is the latest release, the roadmap estimates Q4 2026, and Nitro v3 is still a release candidate. Nuxt 4.7 can already run Nitro v3, which I wrote about in [Nuxt 4.7: The Test Drive](/blog/nuxt-47-the-test-drive). There is also no Inertia adapter for Nuxt, and putting Nuxt in front would mean maintaining a JSON API again — the exact thing Inertia exists to remove.

So I am not pairing them for this build. Laravel Rust + Inertia + Vue is a complete stack today, and it is the one I can measure without chasing two moving targets. When Nuxt 5 ships and the ecosystem settles, I will test it as a separate frontend against the same Rust API and write down whether the extra boundary is worth it. That is a later post, not a prerequisite for this one.

If I do get there, Laravel Cloud now runs Nuxt apps alongside Laravel Rust, so both halves can share one platform and one bill. That is the closest the old dream has come to being supported — and it arrived by Laravel becoming a platform, not by Nuxt becoming an Inertia client.

## Queues and workflows: the part PHP Laravel does not have

Jobs are plain structs. Derive `Queueable`, put `handle` inside `#[job]`, and Laravel discovers it. No registration.

```rust [src/jobs/process_podcast.rs]
use laravel::prelude::*;

#[derive(Queueable)]
pub struct ProcessPodcast {
    pub podcast: Podcast,
}

#[job(tries = 3)]
impl ProcessPodcast {
    async fn handle(self) -> laravel::Result<()> {
        // ...
        Ok(())
    }
}
```

The more interesting feature is durable workflows, which are new to Laravel generally. A workflow is a multi-day process written as one async function. Each step runs once and checkpoints its result. Sleeping does not hold a worker.

```rust [src/workflows/onboard_user.rs]
#[workflow]
impl OnboardUser {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("send welcome", self.send_welcome()).await?;

        run.sleep(3.days()).await?;

        // Send the getting-started tips...

        Ok(())
    }
}
```

A workflow waiting two weeks consumes no worker resources, survives deploys and restarts, and resumes from the last checkpoint. You do not deploy Temporal or build a status table and a sweep command.

The status-table version of this is a rite of passage. It works until a deploy lands mid-flow and you spend a morning reconciling rows. Having it in the framework, on the same queue workers, is the feature I would actually notice in production.

Broadcasting is wired into Inertia too. Annotate an event, attach it to a prop with `.live()`, and the browser refreshes that prop over WebSockets when the event fires. Real-time without writing a client socket layer.

## Testing is where the compiler stops

Rust checks types and column names. It does not check that `/posts` is public when it should be private. That is what the test client is for.

```rust [tests/posts.rs]
use laravel::testing::prelude::*;

#[laravel::test]
async fn the_home_page_loads(app: Application) {
    app.get("/").await.assert_ok();
}
```

Every `#[laravel::test]` gets an isolated application, cache, and controllable clock. With `refresh_database`, an isolated database. Tests run in parallel, through the real routes, middleware, policies, and handlers, without booting a server. The assertion list is long: status codes, redirects, headers, session state, authentication, validation errors, JSON fragments, Inertia pages, views, and time travel.

Before a pull request, the verification loop is:

```bash [terminal]
cargo test
cargo fmt
cargo clippy --all-targets
npm run types:check
npm run check
```

That is a lot of independent checks, and every one of them is mechanical. Which is the point: the agent can run them, read the failures, and fix them without asking me what I meant.

## What is still rough

I am not going to pretend a one-day-old beta is ready for your revenue system.

- **It is beta.** Releases before 1.0 may break APIs and configuration. The stable target is six to eight weeks, not a promise.
- **Compile time and disk.** The shared cache helps; it does not make Cargo fast. A careless setup can eat tens of gigabytes.
- **The learning curve is Rust.** The borrow checker, async lifetimes, and trait bounds are still there. Agents absorb some of it, but you are reviewing code in a language you need to read.
- **The talent pool is smaller.** PHP developers are everywhere. Rust developers are not. That is a hiring decision, not a syntax decision.
- **The ecosystem is young.** Laravel Rust packages are not Composer packages. The core framework is unusually complete for a beta; the surrounding library of third-party integrations is not.
- **No Nuxt adapter.** Inertia is the frontend story, and it is a Vue/React/Svelte story. If your requirements depend on Nuxt modules, this is not the stack.
- **Benchmarks are vendor-run.** The direction is convincing; the exact multiplier is not your multiplier.
- **Inertia SSR needs Node.** One binary is true for the backend, not for the whole stack.

## Who this is for

If you write Rust and have spent a week wiring Axum, SQLx, Tower, auth, sessions, and a queue before writing a feature, this is the shortest path to a real application.

If you write Laravel PHP and have a service where CPU, memory, or cold starts are the constraint, this is the least dramatic migration available. Same conventions, different runtime.

If you are a Nuxt developer like me, leave Nuxt at the door for this one. The language objection is gone, and Inertia + Vue keeps the part of Vue you already know: single-file components, typed props, Vite, and Tailwind. You lose the Nuxt modules. You gain a backend you actually want to touch, with routing, auth, and data loading handled on the Rust side. That is a much better problem to have than "I refuse to write the backend."

And if you are building with agents, this is the first full-stack framework that assumes it. The instructions, the skills, the bundled docs, and the compiler are all part of the product.

## What I am doing next

I am not moving this site. It is a Nuxt site, it is happy, and rewriting a working content site to prove a point is how you get neither a site nor a point.

I am going to build the small service I keep putting off: a Laravel Rust app with auth, a queue, one durable workflow, and an Inertia + Vue frontend. I want three numbers before I recommend it to anyone: cold build time on my machine, incremental build time after a one-line handler change, and p95 under a realistic mixed workload.

If the build loop is tolerable, this becomes a real option for me. If it is not, I will say so.

Nuxt stays on the shelf until Nuxt 5 is real. When it is, I will point a Nuxt frontend at the same Rust API and see whether the second boundary earns its keep. That is a separate experiment, not a dependency for this one.

Full disclosure: I have not shipped a Laravel Rust app. This is a first look at a one-day-old beta, written by someone who has wanted to like Laravel for a decade and finally has a reason to try.

I still do not want to write PHP. I do not have to. Laravel's ideas were never the problem. The runtime was.

Now the runtime is Tokio, the types are checked before the query runs, and the frontend can still be Vue. That is the version of Laravel I was waiting for.
