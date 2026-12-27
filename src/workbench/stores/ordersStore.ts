import { computed, effect, resource, signal, type Signal } from "nsh";
import type { OrderEdit, OrderFilter, OrderPage, OrderRow, OrderSort } from "../domain/Order";

export interface OrdersRepository {
  list(filter: OrderFilter, abort: AbortSignal): Promise<OrderPage>;
  save(change: OrderEdit): void;
}

export function createMemoryOrdersRepository(seed: readonly OrderRow[]): OrdersRepository {
  const orders = [...seed];
  return {
    async list(filter, abort) {
      abort.throwIfAborted();
      const query = filter.query.trim().toLowerCase();
      const matches = orders.filter((row) =>
        (filter.status === "all" || row.status === filter.status)
        && (!query || row.id.toLowerCase().includes(query) || row.customer.toLowerCase().includes(query))
      );
      if (filter.sort) {
        const { key, direction } = filter.sort;
        const sign = direction === "ascending" ? 1 : -1;
        matches.sort((a, b) => a[key] < b[key] ? -sign : a[key] > b[key] ? sign : 0);
      }
      const start = (filter.page - 1) * filter.pageSize;
      return { total: matches.length, rows: matches.slice(start, start + filter.pageSize) };
    },
    save(change) {
      const index = orders.findIndex((order) => order.id === change.id);
      if (index < 0) throw new Error("Unknown order");
      orders[index] = { ...orders[index], ...change };
    },
  };
}

const defaults: OrderFilter = { query: "", status: "all", sort: null, page: 1, pageSize: 25 };

export function createOrdersStore(repository: OrdersRepository) {
  const filter = signal(defaults);
  const selectedId = signal<string | null>(null);
  return { openPage: () => openOrdersPage(repository, filter, selectedId) };
}

// The filter survives navigation. Each page owns its resource and pending requests.
function openOrdersPage(repository: OrdersRepository, filter: Signal<OrderFilter>, selectedId: Signal<string | null>) {
  const results = resource(filter, (snapshot, { signal }) => repository.list(snapshot, signal));
  const ready = () => results.state() === "ready";
  const rows = computed(() => ready() ? results()?.rows ?? [] : []);
  const total = computed(() => results()?.total ?? 0);
  const pageCount = computed(() => Math.max(1, Math.ceil(total() / filter().pageSize)));
  const selectedIndex = computed(() => rows().findIndex((row) => row.id === selectedId()));
  const selected = computed(() => rows()[selectedIndex()] ?? null);
  const change = (patch: Partial<OrderFilter>) => filter.update((current) => ({ ...current, page: 1, ...patch }));

  effect(() => {
    if (!ready()) return;
    // Saving may remove the last match on the last page.
    if (filter().page > pageCount()) change({ page: pageCount() });
    else if (selectedId() !== null && selectedIndex() < 0) selectedId.set(null);
  });

  return {
    filter: () => filter(),
    rows,
    total,
    pageCount,
    selectedIndex,
    selected,
    loading: results.loading,
    failed: () => results.state() === "errored",
    reload: () => results.refetch(),
    setQuery: (query: string) => change({ query }),
    setStatus: (status: OrderFilter["status"]) => change({ status }),
    setSort: (sort: OrderSort | null) => change({ sort }),
    setPage: (page: number) => change({ page: Math.min(pageCount(), Math.max(1, Math.floor(page))) }),
    setPageSize: (pageSize: number) => {
      if (Number.isSafeInteger(pageSize) && pageSize > 0) change({ pageSize });
    },
    resetFilters: () => filter.set({ ...defaults, pageSize: filter().pageSize }),
    select: (index: number | null) => selectedId.set(index === null ? null : rows()[index]?.id ?? null),
    save: (edit: OrderEdit) => {
      repository.save(edit);
      results.refetch();
    },
  };
}
