import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DISManagementPerson {
  cargo: string;
  nombre: string;
  correoElectronico: string;
  telefono: string;
}

export interface DISUASItem {
  marca: string;
  modelo: string;
  cantidad: number | '';
  pbmo: string;
  posesion: '' | 'Propia' | 'Arriendo';
  tipoOperacion: string;
  numeroRegistroRUAS: string;
}

export interface DISETAItem {
  marca: string;
  modelo: string;
  cantidad: number | '';
  posesion: '' | 'Propia' | 'Arriendo';
  tipoOperacion: string;
  numeroRegistroRETA: string;
}

export interface DISPayload {
  sectionA: {
    nombreSolicitanteOrganizacion: string;
    nit: string;
    direccionOficinaAdministrativa: string;
    departamento: string;
    ciudad: string;
    lugarInspeccionOperacional: string;
    departamentoInspeccion: string;
    ciudadInspeccion: string;
  };
  sectionB: {
    personalGestion: DISManagementPerson[];
  };
  sectionC: {
    normativaRAC100: boolean;
    tipoSolicitud: string;
    serviciosComerciales: boolean;
    tiposOperacion: string[];
    otroTipoOperacion: string;
    tipoContactoVisual: string;
    vuelosEspeciales: string[];
    otroVueloEspecial: string;
  };
  sectionD: {
    uas: DISUASItem[];
  };
  sectionE: {
    eta: DISETAItem[];
  };
  sectionF: {
    informacionAdicional: string;
    fechaReunionOrientacion: string | null;
  };
  sectionG: {
    nombreDeclarante: string;
    cargo: string;
    fecha: string | null;
    firma: string;
  };
  estado: 'borrador' | 'enviado';
}

export interface DISRecord extends DISPayload {
  _id: string;
  clientId: string;
  createdAt: string;
  updatedAt: string;
  documentGeneration: {
    status: 'pending' | 'generated';
    lastGeneratedAt: string | null;
    format: string;
    documentKey: string;
    documentUrl: string;
  };
}

interface DISResponse {
  dis: DISRecord;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class DisService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/dis`;
  private readonly collaboratorBaseUrl = `${environment.apiBaseUrl}/colaborador/dis`;

  createDIS(payload: DISPayload): Observable<DISResponse> {
    return this.http.post<DISResponse>(this.baseUrl, payload);
  }

  getDIS(clientId: string): Observable<DISResponse> {
    return this.http.get<DISResponse>(`${this.baseUrl}/${clientId}`);
  }

  updateDIS(disId: string, payload: DISPayload): Observable<DISResponse> {
    return this.http.put<DISResponse>(`${this.baseUrl}/${disId}`, payload);
  }

  generarDis(clienteId: string): Observable<HttpResponse<Blob>> {
    return this.http.post(`${this.collaboratorBaseUrl}/generar`, { clienteId }, {
      observe: 'response',
      responseType: 'blob'
    });
  }

  generateDISDocument(disId: string): Observable<never> {
    return throwError(() => new Error(`Generacion futura pendiente para DIS ${disId}`));
  }
}
