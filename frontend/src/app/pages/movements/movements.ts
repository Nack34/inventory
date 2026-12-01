import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { InventoryService } from '../../core/inventory.service';

@Component({
  selector: 'app-movements',
  imports: [DatePipe],
  template: `
    <h2>Stock movements</h2>
    <p class="muted">Audit log: movements can't be edited or deleted.</p>
    <table>
      <thead>
        <tr><th>Date</th><th>SKU</th><th>Type</th><th class="num">Quantity</th><th>Reason</th><th>User</th></tr>
      </thead>
      <tbody>
        @for (m of movements(); track m.id) {
          <tr>
            <td>{{ m.created_at | date: 'short' }}</td>
            <td>{{ m.product_sku }}</td>
            <td><span class="kind" [class.out]="m.kind === 'OUT'">{{ m.kind === 'IN' ? 'In' : 'Out' }}</span></td>
            <td class="num">{{ m.quantity }}</td>
            <td>{{ m.reason || '—' }}</td>
            <td>{{ m.created_by ?? '—' }}</td>
          </tr>
        } @empty {
          <tr><td colspan="6">No movements yet.</td></tr>
        }
      </tbody>
    </table>
    <footer class="pager">
      <button type="button" class="small secondary" [disabled]="!result()?.previous" (click)="page.set(page() - 1)">Newer</button>
      <button type="button" class="small secondary" [disabled]="!result()?.next" (click)="page.set(page() + 1)">Older</button>
    </footer>
  `,
  styles: `
    .muted { color: var(--muted); }
    .kind { font-size: 12px; padding: 2px 8px; border-radius: 10px; background: var(--ok-bg); color: var(--ok); }
    .kind.out { background: var(--danger-bg); color: var(--danger); }
    .pager { display: flex; gap: 8px; justify-content: flex-end; margin-top: 12px; }
  `,
})
export class MovementsPage {
  private readonly api = inject(InventoryService);
  readonly page = signal(1);
  readonly result = toSignal(toObservable(this.page).pipe(switchMap((p) => this.api.movements(p))));
  readonly movements = computed(() => this.result()?.results ?? []);
}
