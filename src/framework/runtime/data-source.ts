import { batch, cleanup, signal } from "nsh";

export type RowKey = string | number;
export interface DataSort {
  key: string;
  direction: "ascending" | "descending";
}
export interface DataRequest<F> {
  offset: number;
  limit: number;
  filters: F;
  sort: readonly DataSort[];
  cursor?: string;
  signal: AbortSignal;
}
export interface DataPage<T> {
  rows: readonly T[];
  total?: number;
  nextCursor?: string | null;
}

export interface DataSourceOptions<T, F = undefined> {
  key: keyof T | ((row: T) => RowKey);
  filters?: F;
  pageSize?: number;
  /** Maximum number of recent ranges to keep. Zero disables the cache. */
  cacheSize?: number;
  load(request: DataRequest<F>): Promise<DataPage<T>> | DataPage<T>;
}

export interface DataSource<T, F = undefined> {
  readonly pageSize: number;
  rows(): readonly T[];
  offset(): number;
  total(): number;
  loading(): boolean;
  error(): unknown;
  filters(): F;
  sort(): readonly DataSort[];
  hasMore(): boolean;
  keyOf(row: T): RowKey;
  selectedKeys(): readonly RowKey[];
  select(keys: readonly RowKey[]): void;
  loadRange(offset: number, limit?: number): Promise<boolean>;
  loadMore(): Promise<boolean>;
  reload(): Promise<boolean>;
  retry(): Promise<boolean>;
  setFilters(value: F): Promise<boolean>;
  setSort(value: readonly DataSort[]): Promise<boolean>;
  update(key: RowKey, change: (row: T) => T): boolean;
  cancel(): void;
  dispose(): void;
}

interface Range {
  offset: number;
  limit: number;
  append?: boolean;
  cursor?: string;
}

export function createDataSource<T, F = undefined>(options: DataSourceOptions<T, F>): DataSource<T, F> {
  const pageSize = options.pageSize ?? 50;
  const capacity = options.cacheSize ?? 4;
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || !Number.isSafeInteger(capacity) || capacity < 0) {
    throw new RangeError("Invalid pageSize or cacheSize");
  }
  const rows = signal<readonly T[]>([]);
  const offset = signal(0);
  const total = signal(0);
  const loading = signal(false);
  const error = signal<unknown>(null);
  const sort = signal<readonly DataSort[]>([]);
  const filters = signal(options.filters as F);
  const selectedKeys = signal<readonly RowKey[]>([]);
  const hasMore = signal(false);
  const cache = new Map<string, DataPage<T>>();
  let last: Range = { offset: 0, limit: pageSize };
  let cursor: string | undefined;
  let pending: { key: string; controller: AbortController; result: Promise<boolean> } | undefined;
  let disposed = false;

  function keyOf(row: T) {
    const key = typeof options.key === "function" ? options.key(row) : row[options.key];
    if (typeof key !== "number" && typeof key !== "string") throw new TypeError("Invalid row key");
    return key;
  }

  function cancel() {
    const request = pending;
    pending = undefined;
    loading.set(false);
    request?.controller.abort();
  }

  function apply(range: Range, page: DataPage<T>) {
    const end = range.offset + page.rows.length;
    const more = page.nextCursor !== undefined ? page.nextCursor !== null
      : page.total !== undefined ? end < page.total : page.rows.length === range.limit;
    if (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total < 0 ||
        (page.rows.length && end > page.total))) throw new RangeError("Invalid total");
    if (more && !page.rows.length) throw new Error("A non-final page must contain rows");
    const next = range.append ? [...rows(), ...page.rows] : page.rows;
    const keys = new Set<RowKey>();
    for (const row of next) {
      const key = keyOf(row);
      if (keys.has(key)) throw new Error("Duplicate row key: " + key);
      keys.add(key);
    }
    cursor = page.nextCursor ?? undefined;
    batch(() => {
      if (!range.append) offset.set(range.offset);
      rows.set(next);
      total.set(page.total ?? end);
      hasMore.set(more);
      error.set(null);
    });
  }

  function request(range: Range): Promise<boolean> {
    if (disposed) return Promise.resolve(false);
    if (!Number.isSafeInteger(range.offset) || range.offset < 0 || !Number.isSafeInteger(range.limit) || range.limit < 1) {
      throw new RangeError("Invalid data range");
    }
    const key = JSON.stringify([range.offset, range.limit, range.cursor, !!range.append]);
    if (pending?.key === key) return pending.result;
    const previous = pending;
    const controller = new AbortController();
    const query = { filters: filters(), sort: sort(), offset: range.offset, limit: range.limit,
      cursor: range.cursor, signal: controller.signal };
    last = range;
    const result = Promise.resolve().then(async () => {
      try {
        if (controller.signal.aborted) return false;
        const page = cache.get(key) ?? await options.load(query);
        if (pending?.controller !== controller) return false;
        apply(range, page);
        if (capacity && pending?.controller === controller) {
          cache.delete(key);
          cache.set(key, page);
          if (cache.size > capacity) cache.delete(cache.keys().next().value!);
        }
        return true;
      } catch (reason) {
        if (pending?.controller === controller) error.set(reason ?? new Error("Load failed"));
        return false;
      } finally {
        if (pending?.controller === controller) {
          pending = undefined;
          loading.set(false);
        }
      }
    });
    pending = { key, controller, result };
    previous?.controller.abort();
    batch(() => {
      loading.set(true);
      error.set(null);
    });
    return result;
  }

  function reset() {
    cache.clear();
    cursor = undefined;
    return batch(() => {
      rows.set([]);
      total.set(0);
      offset.set(0);
      hasMore.set(false);
      return request({ offset: 0, limit: pageSize });
    });
  }

  return {
    pageSize, rows, offset, total, sort, filters, loading, error, hasMore, keyOf, selectedKeys,
    select: keys => selectedKeys.set([...new Set(keys)]),
    loadRange: (offset, limit = pageSize) => request({ offset, limit }),
    loadMore() {
      if (pending) return pending.result;
      if (!hasMore()) return Promise.resolve(false);
      return request({ offset: offset() + rows().length, limit: pageSize, append: true, cursor });
    },
    reload() {
      cancel();
      return reset();
    },
    retry: () => request(last),
    setFilters(value) {
      cancel();
      filters.set(value);
      return reset();
    },
    setSort(value) {
      cancel();
      sort.set([...value]);
      return reset();
    },
    update(key, change) {
      const index = rows().findIndex(row => keyOf(row) === key);
      if (index < 0 || disposed) return false;
      const next = [...rows()];
      const row = change(next[index]);
      if (keyOf(row) !== key) throw new Error("An update cannot change the row key");
      cancel();
      cache.clear();
      next[index] = row;
      rows.set(next);
      return true;
    },
    cancel,
    dispose() {
      disposed = true;
      cancel();
      cache.clear();
    },
  };
}

export function useDataSource<T, F = undefined>(options: DataSourceOptions<T, F>) {
  const source = createDataSource(options);
  cleanup(source.dispose);
  void source.reload();
  return source;
}

export interface LocalDataOptions<T, F> extends Omit<DataSourceOptions<T, F>, "load"> {
  rows: readonly T[] | (() => readonly T[]);
  filter?: (row: T, filters: F) => boolean;
  compare?: (left: T, right: T, key: string) => number;
}

export function createLocalDataSource<T extends object, F = undefined>(options: LocalDataOptions<T, F>) {
  return createDataSource<T, F>({
    ...options,
    load({ offset, limit, sort, filters }) {
      const data = typeof options.rows === "function" ? options.rows() : options.rows;
      let rows = options.filter ? data.filter(row => options.filter!(row, filters)) : data;
      if (sort.length) rows = [...rows].sort((left, right) => {
        for (const { key, direction } of sort) {
          const a = left[key as keyof T];
          const b = right[key as keyof T];
          const result = options.compare ? options.compare(left, right, key)
            : typeof a === "number" && typeof b === "number" ? a - b : String(a ?? "").localeCompare(String(b ?? ""));
          if (result) return direction === "ascending" ? result : -result;
        }
        return 0;
      });
      return { rows: rows.slice(offset, offset + limit), total: rows.length };
    },
  });
}
