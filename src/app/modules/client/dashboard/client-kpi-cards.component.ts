import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-client-kpi-cards',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="grid grid-cols-1 gap-6 md:grid-cols-3">
      <article class="flex min-h-[128px] flex-col justify-between rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 p-5 text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
        <p class="text-sm text-blue-100">Score de cumplimiento</p>
        <div class="mt-4">
          <p class="text-4xl font-bold">{{ score }}</p>
          <p class="mt-1 text-xs uppercase tracking-wide text-blue-100">sobre 100</p>
        </div>
      </article>

      <article class="flex min-h-[128px] flex-col justify-between rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 p-5 text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
        <p class="text-sm text-slate-200">Tiempo promedio de revision</p>
        <div class="mt-4">
          <p class="text-4xl font-bold">{{ reviewDays }}</p>
          <p class="mt-1 text-xs uppercase tracking-wide text-slate-300">dias</p>
        </div>
      </article>

      <article class="flex min-h-[128px] flex-col justify-between rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 p-5 text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
        <p class="text-sm text-emerald-100">Nivel actual del proceso</p>
        <div class="mt-4">
          <p class="text-3xl font-bold leading-tight">{{ currentLevel }}</p>
        </div>
      </article>
    </section>
  `
})
export class ClientKpiCardsComponent {
  @Input() score = 0;
  @Input() reviewDays = 0;
  @Input() currentLevel = '';
}
