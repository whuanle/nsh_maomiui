import { computed, signal } from "nsh";
import type { OrderRow } from "../domain/Order";
import { sampleDays, summarize } from "./businessSample";

export interface OverviewKpi {
  id: "revenue" | "orders" | "conversion" | "latency";
  value: number;
  trend: number;
}

export interface OverviewActivity {
  id: string;
  orderId: string;
  description: string;
  occurredAt: string;
}

export interface OverviewPoint {
  label: string;
  revenue: number;
  orders: number;
}

export function createOverviewStore(orders: readonly OrderRow[] = []) {
  const offset = signal(0);
  const days = computed(() => sampleDays(offset()));
  const week = computed(() => days().slice(-7));
  const asOf = () => week()[6].date;
  const kpis = computed(() => {
    const current = summarize(week());
    const previous = summarize(days().slice(-14, -7));
    return (["revenue", "orders", "conversion", "latency"] as const).map((id): OverviewKpi => ({
      id, value: current[id], trend: (current[id] / previous[id] - 1) * 100,
    }));
  });
  const chart = computed(() => week().map(({ date, revenue, orders }): OverviewPoint => ({
    label: date.slice(5), revenue, orders,
  })));
  // Rotate a window over the same sample orders the user can find in Orders.
  const activity = computed(() => {
    const visible = 3;
    const start = offset() % Math.max(1, orders.length - visible + 1);
    return orders.slice(start, start + visible).map((order): OverviewActivity => ({
      id: order.id, orderId: order.id, description: `orders.status.${order.status}`, occurredAt: order.updatedAt,
    }));
  });
  const status = signal<"idle" | "loading" | "ready">("ready");
  const refresh = async () => {
    if (status() === "loading") return;
    status.set("loading");
    await Promise.resolve();
    offset.update((day) => day + 1);
    status.set("ready");
  };

  return { days, asOf, kpis, chart, activity, status, refresh };
}
