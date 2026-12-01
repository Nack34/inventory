import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { InventoryService } from '../../core/inventory.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DecimalPipe, RouterLink],
  template: `
    <h2>Overview</h2>
    @if (summary(); as s) {
      <section class="tiles">
        <div class="tile"><span>Products</span><strong>{{ s.products }}</strong></div>
        <div class="tile"><span>Units in stock</span><strong>{{ s.units_in_stock | number }}</strong></div>
        <div class="tile">
          <span>Inventory value</span>
          <strong>{{ +s.inventory_value | currency: 'ARS' : 'symbol-narrow' : '1.0-0' }}</strong>
        </div>
        <div class="tile" [class.warn]="s.low_stock_products > 0">
          <span>Low stock</span><strong>{{ s.low_stock_products }}</strong>
        </div>
      </section>
    } @else {
      <p>Loading…</p>
    }

    <h3>Products to restock</h3>
    @if (lowStock(); as items) {
      @if (items.length) {
        <table>
          <thead><tr><th>SKU</th><th>Name</th><th class="num">Stock</th><th class="num">Minimum</th></tr></thead>
          <tbody>
            @for (p of items; track p.id) {
              <tr><td>{{ p.sku }}</td><td>{{ p.name }}</td><td class="num">{{ p.stock }}</td><td class="num">{{ p.min_stock }}</td></tr>
            }
          </tbody>
        </table>
      } @else {
        <p>Everything is above its minimum.</p>
      }
    }
    <p><a routerLink="/products">Go to products →</a></p>
  `,
  styles: `
    .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .tile { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 14px; display: grid; gap: 4px; }
    .tile span { color: var(--muted); font-size: 13px; }
    .tile strong { font-size: 24px; }
    .tile.warn strong { color: var(--danger); }
  `,
})
export class DashboardPage {
  private readonly api = inject(InventoryService);
  readonly summary = toSignal(this.api.summary());
  readonly lowStock = toSignal(this.api.products({ lowStock: true }).pipe(map((page) => page.results)));
}
