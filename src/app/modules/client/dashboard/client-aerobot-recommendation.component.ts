import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-client-aerobot-recommendation',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-blue-700">
          <i class="fas fa-robot"></i>
        </div>
        <div>
          <h3 class="text-xl font-semibold text-slate-900">AeroBot recomienda</h3>
          <p class="text-sm text-slate-500">Siguiente accion sugerida para tu proceso.</p>
        </div>
      </div>

      <div class="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <p class="text-sm leading-6 text-slate-700">{{ recommendation }}</p>
      </div>

      <div class="mt-4 flex flex-wrap gap-3">
        <button type="button" class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" (click)="goToDocument.emit()">
          Ir a documento
        </button>
        <button type="button" class="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700" (click)="uploadNow.emit()">
          Subir ahora
        </button>
        <button type="button" class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" (click)="refreshRecommendation.emit()">
          Actualizar sugerencia
        </button>
        <button type="button" class="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800" (click)="openChat.emit()">
          Consultar en chat
        </button>
      </div>
    </section>
  `
})
export class ClientAerobotRecommendationComponent {
  @Input() recommendation = '';
  @Output() goToDocument = new EventEmitter<void>();
  @Output() uploadNow = new EventEmitter<void>();
  @Output() refreshRecommendation = new EventEmitter<void>();
  @Output() openChat = new EventEmitter<void>();
}
