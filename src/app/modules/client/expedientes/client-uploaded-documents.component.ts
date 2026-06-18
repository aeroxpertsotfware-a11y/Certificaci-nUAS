import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ExpedienteDocumentoTipo } from '../../../core/services/expedientes.service';

interface UploadedDocumentCard {
  key: ExpedienteDocumentoTipo;
  title: string;
  statusLabel: string;
  statusClasses: string;
  uploadedAtLabel: string;
  hasUrl: boolean;
}

@Component({
  selector: 'app-client-uploaded-documents',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-[30px] border border-slate-200 bg-white p-5 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Nuevo modulo</p>
          <h3 class="mt-2 text-2xl font-semibold text-slate-900">Documentos ya cargados</h3>
          <p class="mt-1 text-sm text-slate-500">Aqui se separan los archivos que ya tienen movimiento dentro del expediente.</p>
        </div>
        <span class="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {{ documents.length }} cargado{{ documents.length === 1 ? '' : 's' }}
        </span>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <article class="rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-700">Total visibles</p>
          <p class="mt-2 text-3xl font-semibold text-slate-900">{{ documents.length }}</p>
        </article>
        <article class="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">Con archivo</p>
          <p class="mt-2 text-3xl font-semibold text-slate-900">{{ documentsWithUrl }}</p>
        </article>
        <article class="rounded-2xl border border-amber-100 bg-amber-50 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-700">Sin enlace</p>
          <p class="mt-2 text-3xl font-semibold text-slate-900">{{ documents.length - documentsWithUrl }}</p>
        </article>
      </div>

      <div *ngIf="documents.length; else emptyState" class="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <article *ngFor="let document of documents" class="rounded-[24px] border border-slate-200 bg-slate-50 p-4 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h4 class="text-base font-semibold text-slate-900">{{ document.title }}</h4>
              <p class="mt-1 text-xs text-slate-500">Ultima carga: {{ document.uploadedAtLabel }}</p>
            </div>
            <span class="rounded-full px-3 py-1 text-xs font-semibold" [ngClass]="document.statusClasses">
              {{ document.statusLabel }}
            </span>
          </div>

          <div class="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              (click)="view.emit(document.key)"
              [disabled]="!document.hasUrl"
              class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Ver documento
            </button>
            <button
              type="button"
              (click)="replace.emit(document.key)"
              class="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-blue-700"
            >
              Reemplazar
            </button>
          </div>
        </article>
      </div>

      <ng-template #emptyState>
        <div class="mt-5 rounded-[24px] border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center">
          <p class="text-base font-semibold text-slate-800">Aun no has cargado documentos</p>
          <p class="mt-2 text-sm text-slate-500">Cuando subas tu primer PDF, aparecera aqui para consulta rapida.</p>
        </div>
      </ng-template>
    </section>
  `
})
export class ClientUploadedDocumentsComponent {
  @Input() documents: UploadedDocumentCard[] = [];
  @Output() view = new EventEmitter<ExpedienteDocumentoTipo>();
  @Output() replace = new EventEmitter<ExpedienteDocumentoTipo>();

  get documentsWithUrl(): number {
    return this.documents.filter((item) => item.hasUrl).length;
  }
}
