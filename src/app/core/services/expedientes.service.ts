import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ExpedienteEstadoProceso = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado';
export type ExpedienteDocumentoStatus = 'pendiente' | 'cargado' | 'aprobado' | 'rechazado';
export type ExpedienteDocumentoTipo =
  | 'camaraComercio'
  | 'ruas'
  | 'reta'
  | 'hojaVidaJefePilotos'
  | 'hojaVidaGerenteSeguridad';

export interface ExpedienteDocumento {
  url: string;
  status: ExpedienteDocumentoStatus;
  uploadedAt: string | null;
}

export interface ExpedienteCompanyData {
  razonSocial: string;
  nit: string;
  direccion: string;
  telefono: string;
  emailEmpresa: string;
  tipoOperacion: string[];
  actividadCIIU: string[];
  fechaRegistro: string | null;
}

export interface ExpedienteMetrics {
  uploadedCount: number;
  totalDocuments: number;
  progress: number;
  pendingCount: number;
}

export interface CertificationExpediente {
  _id: string;
  userId: string;
  companyData: ExpedienteCompanyData;
  documentos: Record<ExpedienteDocumentoTipo, ExpedienteDocumento>;
  estadoProceso: ExpedienteEstadoProceso;
  estadoProcesoLabel: string;
  metrics: ExpedienteMetrics;
  createdAt: string;
  updatedAt: string;
}

interface ExpedienteResponse {
  expediente: CertificationExpediente;
}

interface SaveCompanyDataResponse extends ExpedienteResponse {
  message: string;
}

interface UploadDocumentoResponse extends ExpedienteResponse {
  message: string;
  tipoDocumento: ExpedienteDocumentoTipo;
  url: string;
}

@Injectable({ providedIn: 'root' })
export class ExpedientesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/cliente`;

  getExpediente(): Observable<ExpedienteResponse> {
    return this.http.get<ExpedienteResponse>(`${this.baseUrl}/expediente`);
  }

  saveCompanyData(payload: ExpedienteCompanyData): Observable<SaveCompanyDataResponse> {
    return this.http.put<SaveCompanyDataResponse>(`${this.baseUrl}/expediente/company-data`, payload);
  }

  uploadDocumento(
    tipoDocumento: ExpedienteDocumentoTipo,
    archivo: File
  ): Observable<UploadDocumentoResponse> {
    const formData = new FormData();
    formData.append('tipoDocumento', tipoDocumento);
    formData.append('archivo', archivo);
    return this.http.post<UploadDocumentoResponse>(`${this.baseUrl}/documentos/upload`, formData);
  }
}
