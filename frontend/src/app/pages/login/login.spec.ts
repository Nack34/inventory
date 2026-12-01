import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginPage } from './login';

describe('LoginPage', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  function fill(el: HTMLElement, username: string, password: string) {
    const [user, pass] = Array.from(el.querySelectorAll('input'));
    user.value = username;
    user.dispatchEvent(new Event('input'));
    pass.value = password;
    pass.dispatchEvent(new Event('input'));
  }

  it('disables the button until the form is filled', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const button = el.querySelector('button')!;
    expect(button.disabled).toBe(true);

    fill(el, 'demo', 'pw');
    fixture.detectChanges();
    expect(button.disabled).toBe(false);
  });

  it('navigates home on success', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    fill(fixture.nativeElement, 'demo', 'pw');
    fixture.componentInstance.submit();

    TestBed.inject(HttpTestingController).expectOne('/api/auth/token/').flush({ access: 'a', refresh: 'r' });
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('shows an error on wrong credentials', async () => {
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    fill(fixture.nativeElement, 'demo', 'bad');
    fixture.componentInstance.submit();

    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/token/')
      .flush({ detail: 'No active account' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Wrong username or password');
  });
});
