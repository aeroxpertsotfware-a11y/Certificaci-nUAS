import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ExpedienteDocumentoTipo =
  | 'DIS'
  | 'MANUAL_SMS'
  | 'MANUAL_OPERACIONES'
  | 'MCM'
  | 'MMP'
  | 'OTRO';

export type ExpedienteDocumentoEstado = 'CARGADO' | 'GENERADO' | 'APROBADO' | 'RECHAZADO';

export interface ExpedienteDocumento {
  _id: string;
  clienteId: string;
  expedienteId: string | null;
  tipo: ExpedienteDocumentoTipo;
  nombreOriginal: string;
  nombreAlmacenado: string;
  r2Key: string;
  mimeType: string;
  size: number;
  estado: ExpedienteDocumentoEstado;
  observacion: string;
  creadoPor: string;
  creadoPorNombre: string;
  creadoEn: string;
  actualizadoEn: string;
}

interface ListResponse {
  documentos: ExpedienteDocumento[];
}

interface ItemResponse {
  documento: ExpedienteDocumento;
}

interface DeleteResponse {
  message: string;
  documento: {
    _id: string;
    nombreOriginal: string;
  };
}

interface DownloadResponse {
  url: string;
  filename: string;
  mimeType: string;
}

@Injectable({ providedIn: 'root' })
export class ExpedienteDocumentosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/colaborador/expedientes`;

  listar(clienteId: string): Observable<ListResponse> {
    return this.http.get<ListResponse>(`${this.baseUrl}/${clienteId}/documentos`);
  }

  subir(
    clienteId: string,
    file: File,
    tipo: ExpedienteDocumentoTipo,
    estado?: ExpedienteDocumentoEstado,
    observacion?: string
  ): Observable<ItemResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('tipo', tipo);
    if (estado?.trim()) {
      formData.append('estado', estado);
    }
    if (observacion?.trim()) {
      formData.append('observacion', observacion.trim());
    }

    return this.http.post<ItemResponse>(`${this.baseUrl}/${clienteId}/documentos`, formData);
  }

  descargar(docId: string): Observable<DownloadResponse> {
    return this.http.get<DownloadResponse>(`${this.baseUrl}/documentos/${docId}/download`);
  }

  actualizar(
    docId: string,
    payload: { estado?: ExpedienteDocumentoEstado; observacion?: string }
  ): Observable<ItemResponse> {
    return this.http.patch<ItemResponse>(`${this.baseUrl}/documentos/${docId}`, payload);
  }

  eliminar(docId: string): Observable<DeleteResponse> {
    return this.http.delete<DeleteResponse>(`${this.baseUrl}/documentos/${docId}`);
  }
}
