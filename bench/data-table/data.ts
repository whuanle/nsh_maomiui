import type { DataTableColumn, DataTableRange } from "nsh/base";

export type BenchSize = 10_000 | 100_000 | 1_000_000;
export type Variant = "native" | "framework";

export function columns(pinned: boolean): DataTableColumn[] {
  return [
    { key: "id", title: "ID", width: 100, fixed: pinned },
    { key: "name", title: "Name", width: 180 },
    { key: "status", title: "Status", width: 100 },
    { key: "value", title: "Value", width: 1000, sortable: true },
  ];
}

// 137 is coprime to all three sizes, so every value has a unique rank.
export function buildData(count: BenchSize) {
  let ids = new Uint32Array(count);
  for (let i = 0; i < count; i++) ids[i] = i + 1;
  const value = (id: number) => ((id - 1) * 137) % count;
  const windowSize = 256;
  return {
    idAt: (row: number) => ids[row],
    rowOf: (id: number) => ids.indexOf(id),
    sort(ascending: boolean) {
      // The keys are a dense permutation. Scatter by rank in one O(n) pass.
      const sorted = new Uint32Array(count);
      for (let i = 0; i < count; i++) {
        const id = ids[i];
        const rank = value(id);
        sorted[ascending ? rank : count - 1 - rank] = id;
      }
      ids = sorted;
    },
    windowStart(offset: number, range: DataTableRange) {
      if (range.start >= offset + 16 && range.end <= offset + windowSize - 16) return offset;
      return Math.max(0, Math.min(count - windowSize, range.start - 96));
    },
    rows(start: number) {
      return Array.from(ids.subarray(start, start + windowSize), id => [
        id, `Row ${id}`, (id - 1) % 4 === 0 ? "active" : "ready", value(id),
      ]);
    },
  };
}
