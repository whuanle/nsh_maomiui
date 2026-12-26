import type { OrderRow } from "../domain/Order";

export const demoOrders: readonly OrderRow[] = [
  { id: "ORD-2026-1042", customer: "Northwind Studio", status: "processing", totalMinor: 184200, currency: "CNY", updatedAt: "2026-12-21T09:20:00+08:00" },
  { id: "ORD-2026-1041", customer: "Harbor Systems", status: "paid", totalMinor: 92350, currency: "CNY", updatedAt: "2026-12-21T08:45:00+08:00" },
  { id: "ORD-2026-1040", customer: "Keystone Labs", status: "shipped", totalMinor: 455000, currency: "CNY", updatedAt: "2026-12-20T17:10:00+08:00" },
  { id: "ORD-2026-1039", customer: "Atlas Workshop", status: "cancelled", totalMinor: 127500, currency: "CNY", updatedAt: "2026-12-20T15:32:00+08:00" },
  ...Array.from({ length: 49 }, (_, index): OrderRow => ({
    id: `ORD-2026-${String(1038 - index).padStart(4, "0")}`,
    customer: `Studio ${index + 1}`,
    status: (["draft", "processing", "paid", "shipped", "cancelled"] as const)[index % 5],
    totalMinor: 2500 + index * 3000,
    currency: "CNY",
    updatedAt: new Date(Date.UTC(2026, 11, 19 - index)).toISOString(),
  })),
];
