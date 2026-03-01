import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type ManualIaJobStatus = 'pending' | 'running' | 'done' | 'error';

export interface ManualIaJobLog {
  at: string;
  message: string;
}

export interface ManualIaJobResult {
  r2Key: string;
  filename: string;
  mimeType: string;
  createdAt: string;
}

export interface ManualIaJobResponse {
  jobId: string;
  manualKey: string;
  status: ManualIaJobStatus;
  progress: number;
  currentStep: string;
  logs: ManualIaJobLog[];
  result: ManualIaJobResult | null;
  errorMessage: string;
  downloadUrl: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: 'root' })
export class ManualesIaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:3000/api/manuales';

  iniciarGeneracion(manualKey: string): Observable<{ jobId: string }> {
    return this.http.post<{ jobId: string }>(`${this.baseUrl}/${manualKey}/generar-ia`, {});
  }

  getJob(jobId: string): Observable<ManualIaJobResponse> {
    return this.http.get<ManualIaJobResponse>(`${this.baseUrl}/jobs/${jobId}`);
  }

  getDownloadUrl(jobId: string): string {
    return `${this.baseUrl}/jobs/${jobId}/descargar`;
  }
}
