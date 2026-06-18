import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-client-progress-donut',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl">
      <h3 class="text-xl font-semibold text-slate-900">Progreso documental</h3>
      <div class="mt-5 flex flex-col items-center gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div class="relative flex items-center justify-center">
          <svg viewBox="0 0 160 160" class="h-44 w-44 -rotate-90">
            <circle cx="80" cy="80" r="56" class="fill-none stroke-slate-100" stroke-width="18"></circle>
            <circle
              *ngFor="let segment of segments"
              cx="80"
              cy="80"
              r="56"
              class="fill-none transition-all duration-500"
              [attr.stroke]="segment.color"
              stroke-width="18"
              stroke-linecap="round"
              [attr.stroke-dasharray]="segment.dasharray"
              [attr.stroke-dashoffset]="segment.dashoffset"
            ></circle>
          </svg>
          <div class="absolute text-center">
            <p class="text-3xl font-bold text-slate-900">{{ overallProgress }}%</p>
            <p class="text-xs uppercase tracking-wide text-slate-500">Avance</p>
          </div>
        </div>

        <div class="grid w-full gap-3">
          <div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" *ngFor="let item of legend">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <span class="h-3 w-3 rounded-full" [style.background]="item.color"></span>
                <span class="text-sm font-medium text-slate-700">{{ item.label }}</span>
              </div>
              <span class="text-sm font-semibold text-slate-900">{{ item.value }}%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  `
})
export class ClientProgressDonutComponent {
  @Input() completed = 0;
  @Input() inReview = 0;
  @Input() pending = 0;

  get overallProgress(): number {
    return Math.min(this.completed + this.inReview, 100);
  }

  get legend() {
    return [
      { label: 'Completado', value: this.completed, color: '#16a34a' },
      { label: 'En revision', value: this.inReview, color: '#2563eb' },
      { label: 'Pendiente', value: this.pending, color: '#f97316' }
    ];
  }

  get segments() {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const values = this.legend.map((item) => item.value);
    const total = values.reduce((sum, value) => sum + value, 0) || 100;
    let offset = 0;

    return this.legend.map((item) => {
      const arc = (item.value / total) * circumference;
      const segment = {
        color: item.color,
        dasharray: `${arc} ${circumference - arc}`,
        dashoffset: -offset,
      };
      offset += arc;
      return segment;
    });
  }
}
