import { computed, signal } from "nsh";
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

export function createOverviewStore() {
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
  const activity = computed(() => ["overview.activityStatus", "overview.activityPayment", "overview.activityShipment"]
    .map((description, i): OverviewActivity => ({
      id: `act-${i}`, orderId: `ORD-${asOf().slice(0, 4)}-${1042 + offset() * 3 - i}`, description,
      occurredAt: `${asOf()}T${["09:20", "08:45", "08:10"][i]}:00+08:00`,
    })));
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
