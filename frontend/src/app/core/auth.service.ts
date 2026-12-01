import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

const TOKEN_KEY = 'inventory.access';

interface TokenPair {
  access: string;
  refresh: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly token = signal<string | null>(readToken());
  readonly isLoggedIn = computed(() => this.token() !== null);

  accessToken(): string | null {
    return this.token();
  }

  login(username: string, password: string): Observable<TokenPair> {
    return this.http.post<TokenPair>('/api/auth/token/', { username, password }).pipe(
      tap(({ access }) => {
        this.token.set(access);
        try {
          localStorage.setItem(TOKEN_KEY, access);
        } catch {
          // Storage can be unavailable (private mode); the session still works in memory.
        }
      }),
    );
  }

  logout(): void {
    this.token.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore
    }
    void this.router.navigate(['/login']);
  }
}

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
