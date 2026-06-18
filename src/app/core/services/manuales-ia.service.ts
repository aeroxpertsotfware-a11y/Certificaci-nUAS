import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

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

export interface ManualIaJobChapter {
  id: string;
  title: string;
  placeholder: string;
  status: ManualIaJobStatus;
  preview: string;
}

export interface ManualIaTargetClient {
  clientId: string;
  nombre: string;
  empresa: string;
  nit: string;
  tipoOperacion: string[];
}

export interface ManualIaJobResponse {
  jobId: string;
  manualKey: string;
  status: ManualIaJobStatus;
  progress: number;
  currentStep: string;
  targetClient: ManualIaTargetClient | null;
  currentChapter: string;
  currentChapterTitle: string;
  completedChapters: number;
  totalChapters: number;
  latestChapterPreview: string;
  documentPreview: string;
  chapters: ManualIaJobChapter[];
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
  private readonly baseUrl = `${environment.apiBaseUrl}/manuales`;

  iniciarGeneracion(manualKey: string, clientId: string): Observable<{ jobId: string }> {
    return this.http.post<{ jobId: string }>(`${this.baseUrl}/${manualKey}/generar-ia`, { clientId });
  }

  getJob(jobId: string): Observable<ManualIaJobResponse> {
    return this.http.get<ManualIaJobResponse>(`${this.baseUrl}/jobs/${jobId}`);
  }

  getDownloadUrl(jobId: string): string {
    return `${this.baseUrl}/jobs/${jobId}/descargar`;
  }
}
