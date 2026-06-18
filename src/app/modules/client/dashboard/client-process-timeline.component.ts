import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { ClientTimelineStep } from '../../../core/services/client-dashboard.service';

@Component({
  selector: 'app-client-process-timeline',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <div class="mb-4 flex items-center justify-between">
        <div>
          <h3 class="text-xl font-semibold text-slate-900">Timeline del proceso de certificacion</h3>
          <p class="mt-1 text-sm text-slate-500">Estado actual de cada etapa del proceso.</p>
        </div>
      </div>

      <div class="hidden gap-0 lg:flex">
        <div *ngFor="let step of steps; let last = last" class="flex min-w-0 flex-1 items-start">
          <div class="flex min-w-0 flex-1 items-start gap-3">
            <div class="flex flex-col items-center">
              <div class="flex h-12 w-12 items-center justify-center rounded-full border-4 text-base" [ngClass]="circleClass(step.status)">
                <i class="fas" [ngClass]="step.icon"></i>
              </div>
              <div *ngIf="!last" class="mt-3 h-1 w-24 rounded-full" [ngClass]="lineClass(step.status)"></div>
            </div>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900">{{ step.title }}</p>
              <p class="mt-1 text-xs leading-5 text-slate-500">{{ step.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-4 lg:hidden">
        <article *ngFor="let step of steps" class="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-4 text-base" [ngClass]="circleClass(step.status)">
            <i class="fas" [ngClass]="step.icon"></i>
          </div>
          <div>
            <p class="text-sm font-semibold text-slate-900">{{ step.title }}</p>
            <p class="mt-1 text-xs leading-5 text-slate-500">{{ step.description }}</p>
          </div>
        </article>
      </div>
    </section>
  `
})
export class ClientProcessTimelineComponent {
  @Input({ required: true }) steps: ClientTimelineStep[] = [];

  circleClass(status: ClientTimelineStep['status']): string {
    if (status === 'completado') {
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    }
    if (status === 'en_proceso') {
      return 'border-blue-200 bg-blue-50 text-blue-700';
    }
    if (status === 'observacion') {
      return 'border-amber-200 bg-amber-50 text-amber-700';
    }
    return 'border-slate-200 bg-slate-50 text-slate-500';
  }

  lineClass(status: ClientTimelineStep['status']): string {
    if (status === 'completado') {
      return 'bg-emerald-400';
    }
    if (status === 'en_proceso') {
      return 'bg-blue-400';
    }
    if (status === 'observacion') {
      return 'bg-amber-400';
    }
    return 'bg-slate-200';
  }
}
