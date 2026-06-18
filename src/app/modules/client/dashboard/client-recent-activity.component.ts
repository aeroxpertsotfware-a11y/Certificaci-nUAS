import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ClientRecentActivityItem } from '../../../core/services/client-dashboard.service';

@Component({
  selector: 'app-client-recent-activity',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <h3 class="text-xl font-semibold text-slate-900">Actividad reciente</h3>
      <div class="mt-5 space-y-4">
        <article *ngFor="let item of items" class="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" [ngClass]="statusClass(item.status)">
            <i class="fas" [ngClass]="item.icon"></i>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p class="text-sm font-semibold text-slate-900">{{ item.title }}</p>
              <span class="text-xs text-slate-500">{{ item.date | date:'short' }}</span>
            </div>
            <p class="mt-1 text-sm text-slate-600">{{ item.description }}</p>
          </div>
        </article>

        <div *ngIf="!items.length" class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-5 text-sm text-slate-500">
          No hay actividad reciente registrada.
        </div>
      </div>
    </section>
  `
})
export class ClientRecentActivityComponent {
  @Input({ required: true }) items: ClientRecentActivityItem[] = [];

  statusClass(status: ClientRecentActivityItem['status']): string {
    if (status === 'completado') {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (status === 'observacion') {
      return 'bg-amber-100 text-amber-700';
    }
    return 'bg-blue-100 text-blue-700';
  }
}
