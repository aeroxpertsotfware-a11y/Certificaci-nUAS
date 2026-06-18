import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ClientTimelineStatus = 'completado' | 'en_proceso' | 'pendiente' | 'observacion';

export interface ClientTimelineStep {
  key: string;
  title: string;
  icon: string;
  status: ClientTimelineStatus;
  description: string;
}

export interface ClientDashboardStats {
  totalDocumentos: number;
  documentosAprobados: number;
  documentosEnRevision: number;
  documentosPendientes: number;
  documentosObservados: number;
  scoreCumplimiento: number;
  tiempoPromedioRevisionDias: number;
  nivelActualProceso: string;
  percentCompletado: number;
  percentEnRevision: number;
  percentPendiente: number;
  timeline: ClientTimelineStep[];
  generatedAt: string;
}

export interface ClientRecentActivityItem {
  type: string;
  icon: string;
  title: string;
  description: string;
  status: 'completado' | 'en_proceso' | 'observacion';
  date: string;
}

export interface ClientRecentActivityResponse {
  items: ClientRecentActivityItem[];
}

export interface ClientTimelineResponse {
  steps: ClientTimelineStep[];
}

@Injectable({ providedIn: 'root' })
export class ClientDashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/client`;

  getDashboardStats(): Observable<ClientDashboardStats> {
    return this.http.get<ClientDashboardStats>(`${this.baseUrl}/dashboard-stats`);
  }

  getRecentActivity(): Observable<ClientRecentActivityResponse> {
    return this.http.get<ClientRecentActivityResponse>(`${this.baseUrl}/recent-activity`);
  }

  getTimelineStatus(): Observable<ClientTimelineResponse> {
    return this.http.get<ClientTimelineResponse>(`${this.baseUrl}/timeline-status`);
  }
}
