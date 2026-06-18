import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ActivateResponse {
  ok: boolean;
  isActivated: boolean;
}

@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/cliente`;

  activarCodigo(code: string): Observable<ActivateResponse> {
    return this.http.post<ActivateResponse>(`${this.baseUrl}/activar`, { code });
  }
}
