import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Category,
  Movement,
  MovementKind,
  NewProduct,
  Page,
  Product,
  ProductQuery,
  Summary,
} from './models';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);

  products(query: ProductQuery = {}): Observable<Page<Product>> {
    let params = new HttpParams().set('page', query.page ?? 1);
    if (query.search) params = params.set('search', query.search);
    if (query.category) params = params.set('category', query.category);
    if (query.lowStock) params = params.set('low_stock', 'true');
    return this.http.get<Page<Product>>('/api/products/', { params });
  }

  createProduct(product: NewProduct): Observable<Product> {
    return this.http.post<Product>('/api/products/', product);
  }

  categories(): Observable<Page<Category>> {
    return this.http.get<Page<Category>>('/api/categories/');
  }

  movements(page = 1): Observable<Page<Movement>> {
    return this.http.get<Page<Movement>>('/api/movements/', { params: { page } });
  }

  registerMovement(product: number, kind: MovementKind, quantity: number, reason = ''): Observable<Movement> {
    return this.http.post<Movement>('/api/movements/', { product, kind, quantity, reason });
  }

  summary(): Observable<Summary> {
    return this.http.get<Summary>('/api/reports/summary/');
  }
}

/** Turns a DRF validation error ({field: [messages]}) into one readable line. */
export function apiErrorMessage(error: unknown): string {
  const body = (error as { error?: unknown })?.error;
  if (body && typeof body === 'object') {
    return Object.entries(body as Record<string, unknown>)
      .map(([field, value]) => `${field}: ${Array.isArray(value) ? value.join(' ') : String(value)}`)
      .join(' · ');
  }
  return 'Something went wrong. Try again.';
}
