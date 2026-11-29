import {
  action,
  createDeferred,
  createMemo,
  createOptimisticStore,
  createProjection,
  createSignal,
  For,
  isPending,
  Loading,
  refresh,
  Show,
  Errored,
} from "solid-js";
import { revalidate } from "@solidjs/router";
import {
  advanceOrder,
  getActivity,
  getOrders,
  NEXT_STATUS,
  ORDER_STATUSES,
  STATUS_LABELS,
  type KitchenOrder,
  type OrderStatus,
} from "~/lib/orders";
import { formatMoney } from "~/lib/cart";
import { ArrowIcon, ClockIcon, SparkIcon } from "~/components/icons";

type StatusFilter = OrderStatus | "all";

function BoardSkeleton() {
  return (
    <div class="board-grid" aria-label="Loading orders">
      <For each={ORDER_STATUSES}>
        {() => (
          <div class="board-column skeleton-card" aria-hidden="true">
            <div class="skeleton-line skeleton-line-short" />
            <div class="skeleton-line" />
            <div class="skeleton-line skeleton-line-medium" />
          </div>
        )}
      </For>
    </div>
  );
}

function OrderCard(props: { order: KitchenOrder; onAdvance: (id: string) => void }) {
  const next = () => NEXT_STATUS[props.order.status];
  const nextLabel = () => {
    const status = next();
    return status ? `Move to ${STATUS_LABELS[status].toLowerCase()}` : "Complete";
  };

  return (
    <article class="order-card" data-status={props.order.status}>
      <div class="order-card-heading">
        <div>
          <p class="order-id">{props.order.id}</p>
          <h3>{props.order.customer}</h3>
        </div>
        <span class={`order-status order-status-${props.order.status}`}>
          {STATUS_LABELS[props.order.status]}
        </span>
      </div>

      <ul class="order-items">
        <For each={props.order.items}>
          {(item) => (
            <li>
              <span>
                {item.quantity} × {item.name}
              </span>
            </li>
          )}
        </For>
      </ul>

      <div class="order-card-meta">
        <span>
          <ClockIcon size={14} /> {props.order.pickupDate}
        </span>
        <strong>{formatMoney(props.order.total)}</strong>
      </div>

      <Show when={next()}>
        <button class="order-advance" type="button" onClick={() => props.onAdvance(props.order.id)}>
          {nextLabel()}
          <ArrowIcon size={14} />
        </button>
      </Show>
    </article>
  );
}

function BoardContent() {
  const [orders, setOrders] = createOptimisticStore(() => getOrders(), [] as KitchenOrder[]);
  const [filter, setFilter] = createSignal<StatusFilter>("all");
  const activity = createDeferred(() => getActivity());

  const columns = createProjection(
    (draft) => {
      for (const status of ORDER_STATUSES) draft[status] = [];
      for (const order of orders) draft[order.status].push(order);
    },
    {
      new: [],
      baking: [],
      ready: [],
      "picked-up": [],
    } as Record<OrderStatus, KitchenOrder[]>,
  );

  const visibleStatuses = createMemo<OrderStatus[]>(() => {
    const selected = filter();
    if (selected === "all") return [...ORDER_STATUSES];
    return [selected];
  });

  const pending = createMemo(() => isPending(() => getOrders()));

  const refreshBoard = () => {
    revalidate(getOrders.key);
    refresh(orders);
  };

  const advance = action(function* (id: string) {
    const order = orders.find((entry) => entry.id === id);
    const next = order ? NEXT_STATUS[order.status] : null;
    if (!order || !next) return;

    setOrders((draft) => {
      const target = draft.find((entry) => entry.id === id);
      if (target) target.status = next;
    });

    yield advanceOrder(id);
    revalidate(getOrders.key);
    refresh(orders);
  });

  return (
    <>
      <div class="board-toolbar">
        <div class="filter-row" role="group" aria-label="Filter orders">
          <button
            class={filter() === "all" ? "filter-chip is-active" : "filter-chip"}
            type="button"
            aria-pressed={filter() === "all" ? "true" : "false"}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <For each={ORDER_STATUSES}>
            {(status) => (
              <button
                class={filter() === status ? "filter-chip is-active" : "filter-chip"}
                type="button"
                aria-pressed={filter() === status ? "true" : "false"}
                onClick={() => setFilter(status)}
              >
                {STATUS_LABELS[status]}
              </button>
            )}
          </For>
        </div>
        <div class="board-toolbar-end">
          <span class={pending() ? "board-pending is-pending" : "board-pending"}>
            {pending() ? "Syncing the board…" : "Live demo board"}
          </span>
          <button class="board-refresh" type="button" onClick={refreshBoard}>
            Refresh
          </button>
        </div>
      </div>

      <div class="board-grid">
        <For each={visibleStatuses()}>
          {(status) => (
            <section class="board-column" aria-labelledby={`column-${status}`}>
              <header class="board-column-header">
                <h2 id={`column-${status}`}>{STATUS_LABELS[status]}</h2>
                <span>{columns[status].length}</span>
              </header>
              <Show
                when={columns[status].length > 0}
                fallback={<p class="board-empty">Nothing here yet.</p>}
              >
                <For each={columns[status]}>
                  {(order) => (
                    <OrderCard
                      order={order}
                      onAdvance={(id) => {
                        void advance(id);
                      }}
                    />
                  )}
                </For>
              </Show>
            </section>
          )}
        </For>
      </div>

      <aside class="activity-panel" aria-labelledby="activity-title">
        <div class="activity-heading">
          <div>
            <p class="eyebrow">On the pass</p>
            <h2 id="activity-title">Recent activity</h2>
          </div>
          <SparkIcon size={20} />
        </div>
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
      </aside>
    </>
  );
}

export default function Orders() {
  return (
    <>
      <section class="page-hero orders-hero">
        <div>
          <p class="eyebrow">Baker’s board · demo data</p>
          <h1>The kitchen, at a glance.</h1>
          <p>
            A small operations surface for the bakery. Orders move from the queue to the oven to the
            pickup shelf. This route is a teaching lab: the data is local and resets when you
            reload.
          </p>
        </div>
        <div class="page-hero-note">
          <span class="note-number">→</span>
          <p>
            The board uses Solid 2 projections, an optimistic store, actions, and async boundaries.
            The advanced series walks through each decision.
          </p>
        </div>
      </section>

      <section class="section orders-section">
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
      </section>
    </>
  );
}
