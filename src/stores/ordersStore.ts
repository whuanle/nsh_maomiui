import { computed, signal } from "nsh";
import type { OrderFilter, OrderRow } from "../domain/Order";

export interface OrdersRepository {
  list(filter: OrderFilter): Promise<readonly OrderRow[]>;
}

export function createOrdersStore(repository: OrdersRepository) {
  const filter = signal<OrderFilter>({ query: "", status: "all", page: 1, pageSize: 25 });
  const rows = signal<readonly OrderRow[]>([]);
  const selectedId = signal<string | null>(null);
  const status = signal<"idle" | "loading" | "ready" | "failed">("idle");
  const error = signal<string | null>(null);
  let requestSequence = 0;

  const selected = computed(() => rows().find((row) => row.id === selectedId()) ?? null);

  const reload = async () => {
    const sequence = ++requestSequence;
    const snapshot = filter();
    status.set("loading");
    error.set(null);
    try {
      const nextRows = await repository.list(snapshot);
      if (sequence !== requestSequence) return;
      rows.set(nextRows);
      status.set("ready");
    } catch (cause) {
      if (sequence !== requestSequence) return;
      status.set("failed");
      error.set(cause instanceof Error ? cause.message : "orders.loadFailed");
    }
  };

  const cancelPending = () => {
    requestSequence += 1;
  };

  const setQuery = (query: string) => {
    filter.update((value) => ({ ...value, query, page: 1 }));
  };

  const setStatus = (nextStatus: OrderFilter["status"]) => {
    filter.update((value) => ({ ...value, status: nextStatus, page: 1 }));
  };

  const setPage = (page: number) => {
    filter.update((value) => ({ ...value, page: Math.max(1, page) }));
  };

  const resetFilters = () => {
    filter.set({ query: "", status: "all", page: 1, pageSize: 25 });
  };

  return {
    filter,
    rows,
    selectedId,
    selected,
    status,
    error,
    reload,
    setQuery,
    setStatus,
    setPage,
    resetFilters,
    cancelPending,
  };
}

