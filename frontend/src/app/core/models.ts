export interface Page<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: number;
  category_name: string;
  supplier: number | null;
  supplier_name: string | null;
  unit_price: string;
  stock: number;
  min_stock: number;
  is_low_stock: boolean;
}

export type NewProduct = Pick<Product, 'sku' | 'name' | 'category' | 'unit_price' | 'min_stock'>;

export type MovementKind = 'IN' | 'OUT';

export interface Movement {
  id: number;
  product: number;
  product_sku: string;
  kind: MovementKind;
  quantity: number;
  reason: string;
  created_by: string | null;
  created_at: string;
}

export interface Summary {
  products: number;
  units_in_stock: number;
  inventory_value: string;
  low_stock_products: number;
}

export interface ProductQuery {
  search?: string;
  category?: number | null;
  lowStock?: boolean;
  page?: number;
}
