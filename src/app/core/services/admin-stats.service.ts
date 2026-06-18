import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AdminStatsOverview } from '../models/admin-stats.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AdminStatsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/admin`;

  getOverview(): Observable<AdminStatsOverview> {
    return this.http.get<AdminStatsOverview>(`${this.baseUrl}/estadisticas/overview`);
  }
}
