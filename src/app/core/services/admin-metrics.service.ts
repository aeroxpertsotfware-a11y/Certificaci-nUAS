import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type MetricsRange = '7d' | '30d' | '90d' | '1y';

export interface AdminOverviewTotals {
  clientsRegistered: number;
  clientsActivated: number;
  codesActive: number;
  codesUsed: number;
  codesRevoked: number;
  clientsPendingActivation: number;
  manualsGenerated: number;
  avgActivationTimeHours: number;
}

export interface AdminOverviewActivity {
  type: 'CLIENT_REGISTERED' | 'CLIENT_ACTIVATED' | 'CODE_CREATED' | 'CODE_USED' | 'CODE_REVOKED';
  label: string;
  timestamp: string;
}

export interface AdminOverviewClient {
  userId: string;
  name: string;
  email: string;
  manualsGenerated: number;
  status: 'Activado' | 'Pendiente';
}

export interface AdminOverviewResponse {
  ok: boolean;
  range: MetricsRange;
  totals: AdminOverviewTotals;
  charts: {
    activationsByMonth: Array<{ month: string; count: number }>;
    statusDistribution: {
      activated: number;
      notActivated: number;
      codeAssigned: number;
    };
  };
  topClients: AdminOverviewClient[];
  recentActivity: AdminOverviewActivity[];
  lastUpdates: {
    lastClientCreatedAt: string | null;
    lastCodeCreatedAt: string | null;
    lastCodeUsedAt: string | null;
    lastClient?: { name: string; email: string; createdAt: string } | null;
    lastCodeCreated?: { code: string; clientName: string | null; clientEmail: string | null; createdAt: string } | null;
    lastCodeUsed?: { code: string; clientName: string | null; clientEmail: string | null; usedAt: string } | null;
  };
}

@Injectable({ providedIn: 'root' })
export class AdminMetricsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  getOverview(range: MetricsRange): Observable<AdminOverviewResponse> {
    return this.http.get<AdminOverviewResponse>(`${this.baseUrl}/metrics/overview?range=${range}`);
  }
}
