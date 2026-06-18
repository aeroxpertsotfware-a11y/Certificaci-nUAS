import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AdminCliente {
  _id: string;
  nombre: string;
  email: string;
  rol: 'cliente';
  isActivated: boolean;
  activatedAt: string | null;
  createdAt: string;
  activationCodeId: string | null;
}

export interface AdminActivationCode {
  _id: string;
  code: string;
  userId: { _id: string; nombre: string; email: string } | null;
  createdBy: { _id: string; nombre: string; email: string } | null;
  status: 'active' | 'used' | 'revoked';
  createdAt: string;
  usedAt: string | null;
  expiresAt: string | null;
  note: string;
}

export interface AdminActivationCodeOverviewItem {
  _id: string;
  code: string;
  status: 'active' | 'used' | 'revoked';
  createdAt: string;
  usedAt: string | null;
  expiresAt: string | null;
  client: { name: string; email: string } | null;
  createdBy: { name: string; email: string } | null;
}

interface ClientesResponse {
  ok: boolean;
  clientes: AdminCliente[];
}

interface CodigosResponse {
  ok: boolean;
  codigos: AdminActivationCode[];
}

interface CodigosOverviewResponse {
  ok: boolean;
  totals: {
    total: number;
    active: number;
    used: number;
    revoked: number;
  };
  list: AdminActivationCodeOverviewItem[];
}

interface CreateCodeResponse {
  ok: boolean;
  code: string;
  status: 'active' | 'used' | 'revoked';
  activationCodeId: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  getClientes(): Observable<ClientesResponse> {
    return this.http.get<ClientesResponse>(`${this.baseUrl}/clientes`);
  }

  getCodigos(): Observable<CodigosResponse> {
    return this.http.get<CodigosResponse>(`${this.baseUrl}/codigos`);
  }

  getCodigosOverview(): Observable<CodigosOverviewResponse> {
    return this.http.get<CodigosOverviewResponse>(`${this.baseUrl}/codigos/overview`);
  }

  crearCodigo(userId: string): Observable<CreateCodeResponse> {
    return this.http.post<CreateCodeResponse>(`${this.baseUrl}/clientes/${userId}/crear-codigo`, {});
  }

  revocarCodigo(code: string): Observable<{ ok: boolean }> {
    return this.http.post<{ ok: boolean }>(`${this.baseUrl}/codigos/${encodeURIComponent(code)}/revocar`, {});
  }

  eliminarCodigo(code: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.baseUrl}/codigos/${encodeURIComponent(code)}`);
  }
}
