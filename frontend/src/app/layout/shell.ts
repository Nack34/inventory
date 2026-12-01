import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav>
      <strong class="brand">Inventory</strong>
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Overview</a>
      <a routerLink="/products" routerLinkActive="active">Products</a>
      <a routerLink="/movements" routerLinkActive="active">Movements</a>
      <button type="button" class="small secondary logout" (click)="auth.logout()">Log out</button>
    </nav>
    <main class="content"><router-outlet /></main>
  `,
  styles: `
    nav { display: flex; gap: 18px; align-items: center; padding: 12px 24px; border-bottom: 1px solid var(--border); background: var(--surface); }
    .brand { margin-right: 12px; }
    a { color: var(--muted); text-decoration: none; }
    a.active { color: var(--text); font-weight: 600; }
    .logout { margin-left: auto; }
    .content { max-width: 1100px; margin: 0 auto; padding: 24px; }
  `,
})
export class Shell {
  readonly auth = inject(AuthService);
}
