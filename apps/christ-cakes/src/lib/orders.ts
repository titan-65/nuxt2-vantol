import { query } from "@solidjs/router";

export type OrderStatus = "new" | "baking" | "ready" | "picked-up";

export interface KitchenOrderItem {
  name: string;
  quantity: number;
}

export interface KitchenOrder {
  id: string;
  customer: string;
  items: KitchenOrderItem[];
  total: number;
  status: OrderStatus;
  placedAt: string;
  pickupDate: string;
}

export interface KitchenActivity {
  id: string;
  at: string;
  message: string;
}

export const ORDER_STATUSES: readonly OrderStatus[] = ["new", "baking", "ready", "picked-up"];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "New",
  baking: "In the oven",
  ready: "Ready for pickup",
  "picked-up": "Picked up",
};

export const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  new: "baking",
  baking: "ready",
  ready: "picked-up",
  "picked-up": null,
};

const orders: KitchenOrder[] = [
  {
    id: "CC-1042",
    customer: "Renae P.",
    items: [
      { name: "Chocolate Grace", quantity: 1 },
      { name: "Cinnamon Roll Call", quantity: 6 },
    ],
    total: 90,
    status: "new",
    placedAt: "2026-11-29T08:12:00.000Z",
    pickupDate: "2026-12-05",
  },
  {
    id: "CC-1041",
    customer: "Marcus B.",
    items: [{ name: "Brown Butter Vanilla", quantity: 1 }],
    total: 48,
    status: "baking",
    placedAt: "2026-11-29T07:45:00.000Z",
    pickupDate: "2026-12-04",
  },
  {
    id: "CC-1040",
    customer: "Shanice W.",
    items: [
      { name: "Lemon Hallelujah", quantity: 1 },
      { name: "Key Lime Tart", quantity: 4 },
    ],
    total: 74,
    status: "baking",
    placedAt: "2026-11-29T07:18:00.000Z",
    pickupDate: "2026-12-04",
  },
  {
    id: "CC-1039",
    customer: "The Henry family",
    items: [
      { name: "Strawberry Communion", quantity: 1 },
      { name: "Vanilla Bean Dozen", quantity: 1 },
    ],
    total: 74,
    status: "ready",
    placedAt: "2026-11-28T16:40:00.000Z",
    pickupDate: "2026-12-01",
  },
  {
    id: "CC-1038",
    customer: "Alicia G.",
    items: [{ name: "Coconut Cloud", quantity: 1 }],
    total: 44,
    status: "ready",
    placedAt: "2026-11-28T15:02:00.000Z",
    pickupDate: "2026-12-01",
  },
  {
    id: "CC-1037",
    customer: "David R.",
    items: [{ name: "Red Velvet Psalm", quantity: 1 }],
    total: 52,
    status: "picked-up",
    placedAt: "2026-11-28T11:30:00.000Z",
    pickupDate: "2026-11-29",
  },
];

const activity: KitchenActivity[] = [
  {
    id: "a1",
    at: "08:12",
    message: "New order CC-1042 from Renae P.",
  },
  {
    id: "a2",
    at: "07:51",
    message: "CC-1041 moved to the oven.",
  },
  {
    id: "a3",
    at: "07:22",
    message: "CC-1040 paid and queued.",
  },
  {
    id: "a4",
    at: "16:44",
    message: "CC-1039 boxed and labelled.",
  },
];

const delay = (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, ms);
  return promise;
};

const initialOrders = orders.map((order) => cloneOrder(order));

export function resetKitchenDemo(): void {
  orders.splice(0, orders.length, ...initialOrders.map((order) => cloneOrder(order)));
}

function cloneOrder(order: KitchenOrder): KitchenOrder {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
  };
}

export const getOrders = query(async (): Promise<KitchenOrder[]> => {
  await delay(320);
  return orders.map(cloneOrder);
}, "kitchen-orders");

export const getActivity = query(async (): Promise<KitchenActivity[]> => {
  await delay(480);
  return activity.map((entry) => ({ ...entry }));
}, "kitchen-activity");

export async function advanceOrder(id: string): Promise<KitchenOrder> {
  await delay(650);
  const order = orders.find((entry) => entry.id === id);
  if (!order) throw new Error(`Order ${id} was not found.`);
  const next = NEXT_STATUS[order.status];
  if (!next) throw new Error(`Order ${id} is already complete.`);
  order.status = next;
  return cloneOrder(order);
}
