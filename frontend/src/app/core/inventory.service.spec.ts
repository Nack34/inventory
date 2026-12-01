import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiErrorMessage, InventoryService } from './inventory.service';

describe('InventoryService', () => {
  let api: InventoryService;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(InventoryService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('only sends the filters that are set', () => {
    api.products({ search: 'kb', lowStock: true, page: 2 }).subscribe();
    const req = backend.expectOne((r) => r.url === '/api/products/');
    expect(req.request.params.get('search')).toBe('kb');
    expect(req.request.params.get('low_stock')).toBe('true');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.has('category')).toBe(false);
    req.flush({ count: 0, next: null, previous: null, results: [] });
  });

  it('posts a stock movement', () => {
    api.registerMovement(7, 'OUT', 3, 'Sale').subscribe();
    const req = backend.expectOne('/api/movements/');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ product: 7, kind: 'OUT', quantity: 3, reason: 'Sale' });
    req.flush({});
  });
});

describe('apiErrorMessage', () => {
  it('flattens DRF field errors', () => {
    const error = { error: { quantity: ['Only 3 units available, 5 requested'] } };
    expect(apiErrorMessage(error)).toBe('quantity: Only 3 units available, 5 requested');
  });

  it('falls back to a generic message', () => {
    expect(apiErrorMessage(new Error('network'))).toBe('Something went wrong. Try again.');
  });
});
