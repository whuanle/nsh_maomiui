export interface BusinessDay {
  date: string;
  revenue: number;
  visitors: number;
  orders: number;
  latency: number;
}

// Both dashboards read the same rolling window. UTC keeps the fixtures independent
// of the local clock. The last seven days of the first view are explicitly seeded.
const seedRevenue = [24200, 31900, 28300, 40100, 34900, 41500, 47700];
const seedOrders = [145, 170, 157, 205, 175, 202, 230];

export function sampleDays(offset = 0): BusinessDay[] {
  return Array.from({ length: 90 }, (_, i) => {
    const day = i + offset;
    const date = new Date(Date.UTC(2026, 11, 21 + day - 89)).toISOString().slice(0, 10);
    const visitors = 1500 + (day * 73) % 830 + Math.min(day, 90) * 5;
    const orders = seedOrders[day - 83] ?? Math.floor(visitors * (60 + day % 25) / 1000);
    const revenue = seedRevenue[day - 83] ?? orders * (160 + day * 29 % 60);
    return { date, visitors, orders, revenue, latency: 150 + day * 47 % 74 };
  });
}

export function summarize(days: readonly BusinessDay[]) {
  const sum = (key: Exclude<keyof BusinessDay, "date">) => days.reduce((total, item) => total + item[key], 0);
  const visitors = sum("visitors");
  const orders = sum("orders");
  return {
    revenue: sum("revenue"), visitors, orders,
    conversion: visitors ? 100 * orders / visitors : 0,
    latency: days.length ? Math.round(sum("latency") / days.length) : 0,
  };
}
