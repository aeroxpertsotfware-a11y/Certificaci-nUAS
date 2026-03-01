import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  CollaboratorProcessListItem,
  ColaboradorService
} from '../../../core/services/colaborador.service';

@Component({
  selector: 'app-colaborador-procesos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './procesos.component.html'
})
export class ProcesosComponent implements OnInit {
  private readonly colaboradorService = inject(ColaboradorService);
  private readonly router = inject(Router);

  items: CollaboratorProcessListItem[] = [];
  loading = false;
  error = '';
  searchTerm = '';
  statusFilter = 'todos';
  page = 1;
  readonly pageSize = 8;

  readonly statusOptions = ['todos', 'Activado', 'En proceso', 'Con observaciones', 'Finalizado'];

  ngOnInit(): void {
    this.loadProcesses();
  }

  get filteredItems(): CollaboratorProcessListItem[] {
    const query = this.searchTerm.trim().toLowerCase();
    return this.items.filter((item) => {
      const matchesQuery =
        !query ||
        item.empresa.toLowerCase().includes(query) ||
        item.nit.toLowerCase().includes(query);
      const matchesStatus = this.statusFilter === 'todos' || item.estado === this.statusFilter;
      return matchesQuery && matchesStatus;
    });
  }

  get paginatedItems(): CollaboratorProcessListItem[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredItems.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
  }

  loadProcesses(): void {
    this.loading = true;
    this.error = '';

    this.colaboradorService.getActiveProcesses().subscribe({
      next: ({ data }) => {
        this.items = data;
        this.loading = false;
        this.page = 1;
      },
      error: (error) => {
        this.error = error?.error?.message ?? 'No fue posible cargar los procesos activos.';
        this.loading = false;
      }
    });
  }

  goToDetail(clientId: string): void {
    void this.router.navigateByUrl(`/colaborador/procesos/${clientId}`);
  }

  goToPage(page: number): void {
    this.page = Math.min(this.totalPages, Math.max(1, page));
  }

  statusBadgeClasses(status: CollaboratorProcessListItem['estado']): string {
    if (status === 'Activado') {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'En proceso') {
      return 'bg-blue-50 text-blue-700';
    }
    if (status === 'Con observaciones') {
      return 'bg-amber-50 text-amber-700';
    }
    return 'bg-slate-100 text-slate-600';
  }
}
