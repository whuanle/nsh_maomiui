import type { OrderRow } from "../../src/domain/Order";

/**
 * Deterministic case data only. It must not be imported by domain or
 * application code, and it does not represent a production repository.
 */
export const ordersFixture: readonly OrderRow[] = [
  { id: "ORD-2026-1042", customer: "Northwind Studio", status: "processing", totalMinor: 184200, currency: "CNY", updatedAt: "2026-12-21T09:20:00+08:00" },
  { id: "ORD-2026-1041", customer: "Harbor Systems", status: "paid", totalMinor: 92350, currency: "CNY", updatedAt: "2026-12-21T08:45:00+08:00" },
  { id: "ORD-2026-1040", customer: "Keystone Labs", status: "shipped", totalMinor: 455000, currency: "CNY", updatedAt: "2026-12-20T17:10:00+08:00" },
  { id: "ORD-2026-1039", customer: "Atlas Workshop", status: "cancelled", totalMinor: 127500, currency: "CNY", updatedAt: "2026-12-20T15:32:00+08:00" },
];

