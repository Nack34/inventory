import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('AuthService + authInterceptor', () => {
  let auth: AuthService;
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => backend.verify());

  it('stores the access token after login', () => {
    expect(auth.isLoggedIn()).toBe(false);

    auth.login('demo', 'pw').subscribe();
    const req = backend.expectOne('/api/auth/token/');
    expect(req.request.body).toEqual({ username: 'demo', password: 'pw' });
    req.flush({ access: 'abc', refresh: 'def' });

    expect(auth.isLoggedIn()).toBe(true);
    expect(localStorage.getItem('inventory.access')).toBe('abc');
  });

  it('adds the bearer token to API requests', () => {
    auth.login('demo', 'pw').subscribe();
    backend.expectOne('/api/auth/token/').flush({ access: 'abc', refresh: 'def' });

    http.get('/api/products/').subscribe();
    const req = backend.expectOne('/api/products/');
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    req.flush({});
  });

  it('does not send a token without logging in', () => {
    http.get('/api/products/').subscribe({ error: () => undefined });
    const req = backend.expectOne('/api/products/');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({}, { status: 401, statusText: 'Unauthorized' });
  });

  it('logs out and redirects to /login on a 401', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    auth.login('demo', 'pw').subscribe();
    backend.expectOne('/api/auth/token/').flush({ access: 'expired', refresh: 'x' });

    http.get('/api/products/').subscribe({ error: () => undefined });
    backend.expectOne('/api/products/').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('inventory.access')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
