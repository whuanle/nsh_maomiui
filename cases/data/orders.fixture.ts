import { demoOrders } from "../../src/application/demoOrders";
import type { OrderRow } from "../../src/domain/Order";

/**
 * Deterministic case data only. It must not be imported by domain or
 * application code, and it does not represent a production repository.
 */
export const ordersFixture: readonly OrderRow[] = demoOrders.map((order) => ({ ...order }));
