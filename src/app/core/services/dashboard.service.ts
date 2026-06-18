import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DashboardResumen {
  estadoProceso: 'Pendiente' | 'En revisión' | 'Aprobado' | 'Requiere ajustes';
  progreso: number;
  documentosCargados: number;
  documentosPendientes: number;
  observaciones: number;
  ultimaActualizacion: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/dashboard`;

  getResumen(): Observable<DashboardResumen> {
    return this.http.get<DashboardResumen>(`${this.baseUrl}/resumen`);
  }
}
