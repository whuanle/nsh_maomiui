import { demoOrders } from "../../src/workbench/application/demoOrders";
import type { OrderRow } from "../../src/workbench/domain/Order";

/**
 * Deterministic case data only. It must not be imported by domain or
 * application code, and it does not represent a production repository.
 */
export const ordersFixture: readonly OrderRow[] = demoOrders.map((order) => ({ ...order }));
