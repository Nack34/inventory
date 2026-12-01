import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { Shell } from './layout/shell';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage) },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardPage) },
      { path: 'products', loadComponent: () => import('./pages/products/products').then((m) => m.ProductsPage) },
      { path: 'movements', loadComponent: () => import('./pages/movements/movements').then((m) => m.MovementsPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
