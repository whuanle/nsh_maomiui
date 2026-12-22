import { signal } from "nsh";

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

export function createOverviewStore() {
  const kpis = signal<readonly OverviewKpi[]>([
    { id: "revenue", value: 248600, trend: 8.4 },
    { id: "orders", value: 1284, trend: 5.2 },
    { id: "conversion", value: 7.8, trend: 1.1 },
    { id: "latency", value: 184, trend: -6.3 },
  ]);
  const chart = signal<readonly OverviewPoint[]>([
    { label: "Mon", revenue: 28, orders: 142 },
    { label: "Tue", revenue: 34, orders: 158 },
    { label: "Wed", revenue: 31, orders: 151 },
    { label: "Thu", revenue: 43, orders: 176 },
    { label: "Fri", revenue: 39, orders: 169 },
    { label: "Sat", revenue: 47, orders: 194 },
    { label: "Sun", revenue: 52, orders: 209 },
  ]);
  const activity = signal<readonly OverviewActivity[]>([
    { id: "act-1", orderId: "ORD-2026-1042", description: "overview.activityStatus", occurredAt: "2026-12-21T09:20:00+08:00" },
    { id: "act-2", orderId: "ORD-2026-1041", description: "overview.activityPayment", occurredAt: "2026-12-21T08:45:00+08:00" },
    { id: "act-3", orderId: "ORD-2026-1040", description: "overview.activityShipment", occurredAt: "2026-12-20T17:10:00+08:00" },
  ]);
  const status = signal<"idle" | "loading" | "ready">("ready");

  const refresh = async () => {
    status.set("loading");
    await Promise.resolve();
    status.set("ready");
  };

  return { kpis, chart, activity, status, refresh };
}
