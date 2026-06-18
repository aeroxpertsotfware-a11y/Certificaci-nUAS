import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-client-document-compliance',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-xl font-semibold text-slate-900">Cumplimiento documental</h3>
          <p class="mt-1 text-sm text-slate-500">{{ completed }}/{{ total }} documentos obligatorios cargados o aprobados</p>
        </div>
      </div>

      <div class="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
        <div class="h-full bg-emerald-500" [style.width.%]="progress"></div>
      </div>

      <div class="mt-5 grid gap-4 xl:grid-cols-2">
        <div class="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p class="text-sm font-semibold text-emerald-800">Documentos cargados y aprobados</p>
          <ul class="mt-3 space-y-2 text-sm text-emerald-700">
            <li *ngFor="let item of approved">{{ item }}</li>
            <li *ngIf="!approved.length" class="text-emerald-600">Aun no hay documentos cargados.</li>
          </ul>
        </div>

        <div class="rounded-xl border border-rose-100 bg-rose-50 p-4">
          <p class="text-sm font-semibold text-rose-800">Documentos pendientes</p>
          <ul class="mt-3 space-y-2 text-sm text-rose-700">
            <li *ngFor="let item of pending">{{ item }}</li>
            <li *ngIf="!pending.length" class="text-rose-600">No hay pendientes activos.</li>
          </ul>
        </div>
      </div>
    </section>
  `
})
export class ClientDocumentComplianceComponent {
  @Input() total = 0;
  @Input() completed = 0;
  @Input() approved: string[] = [];
  @Input() pending: string[] = [];

  get progress(): number {
    return this.total ? Math.round((this.completed / this.total) * 100) : 0;
  }
}
