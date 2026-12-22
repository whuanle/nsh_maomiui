export type OrderStatus = "draft" | "processing" | "paid" | "shipped" | "cancelled";

export interface OrderRow {
  id: string;
  customer: string;
  status: OrderStatus;
  totalMinor: number;
  currency: string;
  updatedAt: string;
}

export interface OrderFilter {
  query: string;
  status: "all" | OrderStatus;
  page: number;
  pageSize: number;
}

