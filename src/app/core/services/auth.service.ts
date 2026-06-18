import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

export type AuthRole = 'admin' | 'colaborador' | 'cliente' | 'revisor';

export interface AuthUser {
  id: string;
  nombre: string;
  email: string;
  rol: AuthRole;
  isActivated: boolean;
  activatedAt: string | null;
  activationCodeId: string | null;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface MeResponse {
  user: AuthUser;
}

interface ChangePasswordResponse {
  message: string;
  token: string;
  user: AuthUser;
}

interface CloseOtherSessionsResponse {
  message: string;
  activeSessions: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;
  private readonly tokenKey = 'auth_token';
  private readonly userKey = 'auth_user';

  register(nombre: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/register`, { nombre, email, password })
      .pipe(tap((response) => this.saveSession(response.token, this.normalizeUser(response.user))));
  }

  login(payload: { email: string; password: string }): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.baseUrl}/login`, payload)
      .pipe(tap((response) => this.saveSession(response.token, this.normalizeUser(response.user))));
  }

  me(): Observable<MeResponse> {
    return this.http.get<MeResponse>(`${this.baseUrl}/me`);
  }

  changePassword(payload: { currentPassword: string; newPassword: string }): Observable<ChangePasswordResponse> {
    return this.http
      .post<ChangePasswordResponse>(`${this.baseUrl}/change-password`, payload)
      .pipe(tap((response) => this.saveSession(response.token, this.normalizeUser(response.user))));
  }

  closeOtherSessions(): Observable<CloseOtherSessionsResponse> {
    return this.http.post<CloseOtherSessionsResponse>(`${this.baseUrl}/sessions/close-others`, {});
  }

  logout(): void {
    this.clearSession();
    void this.router.navigateByUrl('/');
  }

  clearSession(): void {
    this.getStorage()?.removeItem(this.tokenKey);
    this.getStorage()?.removeItem(this.userKey);
  }

  getToken(): string | null {
    return this.getStorage()?.getItem(this.tokenKey) ?? null;
  }

  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  getStoredUser(): AuthUser | null {
    const raw = this.getStorage()?.getItem(this.userKey);
    if (!raw) {
      return null;
    }

    try {
      const user = JSON.parse(raw) as Partial<AuthUser>;
      if (!user.id || !user.nombre || !user.email || !user.rol) {
        return null;
      }

      return this.normalizeUser({
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol as AuthRole,
        isActivated: Boolean(user.isActivated),
        activatedAt: user.activatedAt ?? null,
        activationCodeId: user.activationCodeId ?? null,
      });
    } catch {
      return null;
    }
  }

  updateStoredUser(user: AuthUser): void {
    this.getStorage()?.setItem(this.userKey, JSON.stringify(this.normalizeUser(user)));
  }

  getHomeRouteForRole(role: AuthRole | string | undefined | null): string {
    const normalizedRole = String(role ?? '').trim().toLowerCase();

    if (normalizedRole === 'admin') {
      return '/admin';
    }

    if (normalizedRole === 'colaborador') {
      return '/colaborador';
    }

    if (normalizedRole === 'cliente') {
      return '/dashboard';
    }

    return '/';
  }

  private saveSession(token: string, user: AuthUser): void {
    this.setToken(token);
    this.getStorage()?.setItem(this.userKey, JSON.stringify(this.normalizeUser(user)));
  }

  private setToken(token: string): void {
    this.getStorage()?.setItem(this.tokenKey, token);
  }

  private getStorage(): Storage | null {
    return typeof window !== 'undefined' ? window.localStorage : null;
  }

  private normalizeUser(user: AuthUser): AuthUser {
    return {
      ...user,
      nombre: String(user.nombre ?? '').trim(),
      email: String(user.email ?? '').trim().toLowerCase(),
      rol: String(user.rol ?? '').trim().toLowerCase() as AuthRole,
      activatedAt: user.activatedAt ?? null,
      activationCodeId: user.activationCodeId ?? null,
      isActivated: Boolean(user.isActivated)
    };
  }
}
