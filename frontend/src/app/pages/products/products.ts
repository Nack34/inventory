import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, map, of, switchMap } from 'rxjs';
import { apiErrorMessage, InventoryService } from '../../core/inventory.service';
import { MovementKind, Product, ProductQuery } from '../../core/models';

@Component({
  selector: 'app-products',
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class ProductsPage {
  private readonly api = inject(InventoryService);
  private readonly fb = inject(FormBuilder).nonNullable;

  // --- Filters ---------------------------------------------------------
  readonly search = signal('');
  readonly category = signal<number | null>(null);
  readonly lowStock = signal(false);
  readonly page = signal(1);
  private readonly reload = signal(0);

  private readonly query = computed<ProductQuery & { reload: number }>(() => ({
    search: this.search(),
    category: this.category(),
    lowStock: this.lowStock(),
    page: this.page(),
    reload: this.reload(),
  }));

  readonly result = toSignal(
    toObservable(this.query).pipe(
      debounceTime(250), // don't hit the API on every keystroke
      switchMap((q) => this.api.products(q).pipe(catchError(() => of(null)))),
    ),
  );
  readonly products = computed(() => this.result()?.results ?? []);
  readonly total = computed(() => this.result()?.count ?? 0);
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / 20)));

  readonly categories = toSignal(this.api.categories().pipe(map((p) => p.results)), { initialValue: [] });

  setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  setCategory(value: string): void {
    this.category.set(value ? Number(value) : null);
    this.page.set(1);
  }

  setLowStock(value: boolean): void {
    this.lowStock.set(value);
    this.page.set(1);
  }

  // --- New product -----------------------------------------------------
  readonly showForm = signal(false);
  readonly formError = signal<string | null>(null);
  readonly form = this.fb.group({
    sku: ['', [Validators.required, Validators.maxLength(40)]],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    category: [0, Validators.min(1)],
    unit_price: ['', [Validators.required, Validators.min(0)]],
    min_stock: [0, Validators.min(0)],
  });

  createProduct(): void {
    if (this.form.invalid) return;
    this.formError.set(null);
    this.api.createProduct(this.form.getRawValue()).subscribe({
      next: () => {
        this.form.reset();
        this.showForm.set(false);
        this.reload.update((n) => n + 1);
      },
      error: (err) => this.formError.set(apiErrorMessage(err)),
    });
  }

  // --- Stock movements -------------------------------------------------
  readonly moving = signal<{ product: Product; kind: MovementKind } | null>(null);
  readonly moveError = signal<string | null>(null);
  readonly moveForm = this.fb.group({
    quantity: [1, [Validators.required, Validators.min(1)]],
    reason: [''],
  });

  startMove(product: Product, kind: MovementKind): void {
    this.moveForm.reset({ quantity: 1, reason: '' });
    this.moveError.set(null);
    this.moving.set({ product, kind });
  }

  confirmMove(): void {
    const current = this.moving();
    if (!current || this.moveForm.invalid) return;
    const { quantity, reason } = this.moveForm.getRawValue();
    this.api.registerMovement(current.product.id, current.kind, quantity, reason).subscribe({
      next: () => {
        this.moving.set(null);
        this.reload.update((n) => n + 1);
      },
      error: (err) => this.moveError.set(apiErrorMessage(err)),
    });
  }
}
