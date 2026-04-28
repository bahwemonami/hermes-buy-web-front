import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

const KEY = 'hb_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _token = signal<string | null>(localStorage.getItem(KEY));
  readonly token = this._token.asReadonly();
  readonly isLoggedIn = computed(() => environment.publicDemo || !!this._token());

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router
  ) {}

  login(username: string, password: string) {
    return this.http.post<{ access_token: string }>(`${environment.apiBase}/auth/login`, {
      username,
      password,
    });
  }

  setToken(t: string) {
    localStorage.setItem(KEY, t);
    this._token.set(t);
  }

  logout() {
    if (environment.publicDemo) {
      return;
    }
    localStorage.removeItem(KEY);
    this._token.set(null);
    this.router.navigate(['/login']);
  }
}
