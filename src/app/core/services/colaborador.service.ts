import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ColaboradorUser {
  _id: string;
  nombre: string;
  email: string;
  rol: 'admin' | 'colaborador' | 'cliente' | 'revisor';
  createdAt: string;
}

interface UsuariosResponse {
  users: ColaboradorUser[];
}

export interface ColaboradorStats {
  totalUsuarios: number;
  totalManuales: number;
  totalManualesGenerados: number;
  totalColaboradores: number;
  ultimaActualizacion: string;
}

export interface CollaboratorProcessListItem {
  clientId: string;
  empresa: string;
  nit: string;
  estado: 'Activado' | 'En proceso' | 'Con observaciones' | 'Finalizado';
  porcentajeAvance: number;
  fechaRegistro: string;
}

export interface CollaboratorProcessDocument {
  key: string;
  nombre: string;
  estado: 'pendiente' | 'cargado' | 'aprobado' | 'rechazado';
  archivoKey: string;
  archivoUrl: string;
  observacion: string;
  updatedAt: string | null;
}

export interface CollaboratorProcessObservation {
  mensaje: string;
  createdAt: string;
  createdBy: string;
  createdByName: string;
  tipo: string;
}

export interface CollaboratorProcessTimelineItem {
  key: string;
  title: string;
  status: 'completado' | 'en_proceso' | 'pendiente' | 'observacion';
}

export interface CollaboratorProcessDetail {
  client: {
    _id: string;
    nombre: string;
    email: string;
    isActivated: boolean;
    activatedAt: string | null;
  };
  company: {
    razonSocial: string;
    tipoOperacion: string[];
    nit: string;
  };
  process: {
    _id: string;
    clientId: string;
    estadoGeneral: 'Activado' | 'En proceso' | 'Con observaciones' | 'Finalizado';
    porcentajeAvance: number;
    documentos: CollaboratorProcessDocument[];
    dis: any;
    observaciones: CollaboratorProcessObservation[];
    updatedAt: string;
  };
  kpis: {
    documentosCargados: number;
    documentosPendientes: number;
    observacionesActivas: number;
    porcentajeAvance: number;
    disCompletado: boolean;
    documentosAprobados: number;
  };
  timeline: CollaboratorProcessTimelineItem[];
}

interface ProcessesListResponse {
  ok: boolean;
  data: CollaboratorProcessListItem[];
}

interface ProcessDetailResponse {
  ok: boolean;
  data: CollaboratorProcessDetail;
}

@Injectable({ providedIn: 'root' })
export class ColaboradorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/colaborador`;
  private readonly processBaseUrl = `${environment.apiBaseUrl}/collaborator/processes`;

  getUsuarios(): Observable<UsuariosResponse> {
    return this.http.get<UsuariosResponse>(`${this.baseUrl}/usuarios`);
  }

  getEstadisticas(): Observable<ColaboradorStats> {
    return this.http.get<ColaboradorStats>(`${this.baseUrl}/estadisticas`);
  }

  getActiveProcesses(): Observable<ProcessesListResponse> {
    return this.http.get<ProcessesListResponse>(`${this.processBaseUrl}/active`);
  }

  getProcessDetail(clientId: string): Observable<ProcessDetailResponse> {
    return this.http.get<ProcessDetailResponse>(`${this.processBaseUrl}/${clientId}`);
  }

  updateProcessStatus(
    clientId: string,
    payload: { estadoGeneral: string; porcentajeAvance?: number }
  ): Observable<ProcessDetailResponse> {
    return this.http.put<ProcessDetailResponse>(`${this.processBaseUrl}/${clientId}/status`, payload);
  }

  updateProcessDocument(
    clientId: string,
    payload: { key: string; estado: string; observacion?: string }
  ): Observable<ProcessDetailResponse> {
    return this.http.put<ProcessDetailResponse>(`${this.processBaseUrl}/${clientId}/document`, payload);
  }

  updateProcessDIS(clientId: string, payload: any): Observable<ProcessDetailResponse> {
    return this.http.put<ProcessDetailResponse>(`${this.processBaseUrl}/${clientId}/dis`, payload);
  }

  createProcessObservation(
    clientId: string,
    payload: { mensaje: string; tipo?: string }
  ): Observable<ProcessDetailResponse> {
    return this.http.post<ProcessDetailResponse>(`${this.processBaseUrl}/${clientId}/observation`, payload);
  }
}
