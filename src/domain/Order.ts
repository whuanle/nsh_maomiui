export type OrderStatus = "draft" | "processing" | "paid" | "shipped" | "cancelled";

export interface OrderRow {
  id: string;
  customer: string;
  status: OrderStatus;
  totalMinor: number;
  currency: string;
  updatedAt: string;
}

export type OrderEdit = Pick<OrderRow, "id" | "customer" | "status">;

export interface OrderSort {
  key: "id" | "customer" | "status" | "totalMinor";
  direction: "ascending" | "descending";
}

export interface OrderFilter {
  query: string;
  status: "all" | OrderStatus;
  sort: OrderSort | null;
  page: number;
  pageSize: number;
}

export interface OrderPage {
  rows: readonly OrderRow[];
  total: number;
}
