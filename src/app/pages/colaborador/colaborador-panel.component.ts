import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService, AuthUser } from '../../core/services/auth.service';
import {
  ColaboradorService,
  ColaboradorStats,
  ColaboradorUser
} from '../../core/services/colaborador.service';
import {
  ManualIaJobResponse,
  ManualesIaService
} from '../../core/services/manuales-ia.service';
import { ProcesosComponent } from './procesos/procesos.component';
import { ProcesoDetalleComponent } from './procesos/proceso-detalle/proceso-detalle.component';

type ColaboradorSection = 'inicio' | 'procesos' | 'proceso-detalle' | 'manuales' | 'usuarios' | 'configuracion';
type ManualKey = 'mo' | 'sms' | 'mcm' | 'mp';
let hasShownColaboradorBootLoader = false;

interface ManualOption {
  key: ManualKey;
  label: string;
}

@Component({
  selector: 'app-colaborador-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProcesosComponent, ProcesoDetalleComponent],
  templateUrl: './colaborador-panel.component.html',
  styleUrl: './colaborador-panel.component.scss'
})
export class ColaboradorPanelComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly colaboradorService = inject(ColaboradorService);
  private readonly manualesIaService = inject(ManualesIaService);
  private readonly router = inject(Router);

  user: AuthUser | null = null;
  sidebarOpen = false;
  manualesOpen = true;
  section: ColaboradorSection = 'inicio';
  selectedManual: ManualKey = 'mo';
  usuarios: ColaboradorUser[] = [];
  loadingUsuarios = false;
  usersError = '';
  estadisticas: ColaboradorStats | null = null;
  loadingStats = false;
  bootLoading = true;
  statsError = '';
  selectedProcessClientId = '';
  private initialPendingLoads = 0;
  manualIaModalOpen = false;
  manualIaStarting = false;
  manualIaJobId = '';
  manualIaJob: ManualIaJobResponse | null = null;
  manualIaError = '';
  manualIaCompanies: Array<{ clientId: string; empresa: string; nit: string; tipoOperacion: string[] }> = [];
  loadingManualIaCompanies = false;
  manualIaCompaniesError = '';
  selectedManualIaClientId = '';
  private manualIaPollingTimer: ReturnType<typeof setInterval> | null = null;

  readonly manuales: ManualOption[] = [
    { key: 'mo', label: 'Manual de Operaciones' },
    { key: 'sms', label: 'Manual SMS' },
    { key: 'mcm', label: 'Manual de Control de Mantenimiento' },
    { key: 'mp', label: 'Manual de Mercancias Peligrosas' }
  ];

  readonly manualTitle: Record<ManualKey, string> = {
    mo: 'Manual de Operaciones',
    sms: 'Manual SMS',
    mcm: 'Manual de Control de Mantenimiento',
    mp: 'Manual de Mercancias Peligrosas'
  };

  ngOnInit(): void {
    this.user = this.authService.getStoredUser();
    this.syncSection(this.router.url);
    if (hasShownColaboradorBootLoader) {
      this.bootLoading = false;
    } else {
      this.startInitialLoadForSection(this.section);
    }
    this.loadEstadisticas();
    if (this.section === 'usuarios') {
      this.loadUsuarios();
    }

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncSection((event as NavigationEnd).urlAfterRedirects);
        if (this.section === 'usuarios') {
          this.loadUsuarios();
        }
      });
  }

  ngOnDestroy(): void {
    this.stopManualIaPolling();
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  toggleManuales(): void {
    this.manualesOpen = !this.manualesOpen;
  }

  goInicio(): void {
    this.section = 'inicio';
    void this.router.navigateByUrl('/colaborador');
    this.closeSidebar();
  }

  goProcesos(): void {
    this.section = 'procesos';
    this.selectedProcessClientId = '';
    void this.router.navigateByUrl('/colaborador/procesos');
    this.closeSidebar();
  }

  openManual(manual: ManualKey): void {
    this.section = 'manuales';
    this.selectedManual = manual;
    if (manual === 'sms') {
      this.loadManualIaCompanies();
    }
    void this.router.navigateByUrl('/colaborador');
    this.closeSidebar();
  }

  iniciarGeneracionManualIa(): void {
    if (this.selectedManual !== 'sms' || this.manualIaStarting) {
      return;
    }
    if (!this.selectedManualIaClientId) {
      this.manualIaError = 'Debes seleccionar una empresa activa antes de generar el manual SMS.';
      return;
    }

    this.manualIaModalOpen = true;
    this.manualIaStarting = true;
    this.manualIaError = '';
    this.manualIaJob = null;
    this.manualIaJobId = '';
    this.stopManualIaPolling();

    this.manualesIaService.iniciarGeneracion('sms', this.selectedManualIaClientId).subscribe({
      next: (response) => {
        this.manualIaJobId = response.jobId;
        this.manualIaStarting = false;
        this.loadManualIaJob(response.jobId);
        this.startManualIaPolling(response.jobId);
      },
      error: (error) => {
        this.manualIaStarting = false;
        this.manualIaError = error?.error?.message ?? 'No fue posible iniciar la generación del manual SMS.';
      }
    });
  }

  openManualIaModal(): void {
    if (!this.manualIaJobId && !this.manualIaJob) {
      return;
    }

    this.manualIaModalOpen = true;
  }

  closeManualIaModal(): void {
    this.manualIaModalOpen = false;
  }

  descargarManualIa(): void {
    const jobId = this.manualIaJob?.jobId || this.manualIaJobId;
    const url = this.manualIaJob?.downloadUrl || (jobId ? this.manualesIaService.getDownloadUrl(jobId) : '');

    if (!url || typeof window === 'undefined') {
      return;
    }

    window.open(url, '_blank', 'noopener');
  }

  get manualIaBadgeClasses(): string {
    switch (this.manualIaJob?.status) {
      case 'done':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'error':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'running':
      case 'pending':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  }

  get manualIaStatusLabel(): string {
    switch (this.manualIaJob?.status) {
      case 'done':
        return 'Completado';
      case 'error':
        return 'Error';
      case 'running':
        return 'Generando';
      case 'pending':
        return 'Pendiente';
      default:
        return 'Listo para iniciar';
    }
  }

  get isManualIaBusy(): boolean {
    return this.manualIaStarting || this.manualIaJob?.status === 'pending' || this.manualIaJob?.status === 'running';
  }

  get canDownloadManualIa(): boolean {
    return this.manualIaJob?.status === 'done' && Boolean(this.manualIaJob?.downloadUrl || this.manualIaJobId);
  }

  get selectedManualIaCompany() {
    return this.manualIaCompanies.find((item) => item.clientId === this.selectedManualIaClientId) || null;
  }

  get manualIaProgressLabel(): string {
    if (!this.manualIaJob?.totalChapters) {
      return 'Sin capítulos cargados';
    }

    return `${this.manualIaJob.completedChapters || 0} de ${this.manualIaJob.totalChapters} capítulos`;
  }

  goUsuarios(): void {
    this.section = 'usuarios';
    void this.router.navigateByUrl('/colaborador/usuarios');
    this.closeSidebar();
  }

  goConfiguracion(): void {
    this.section = 'configuracion';
    void this.router.navigateByUrl('/colaborador');
    this.closeSidebar();
  }

  logout(): void {
    this.authService.logout();
  }

  private syncSection(url: string): void {
    if (url.startsWith('/colaborador/procesos/')) {
      this.section = 'proceso-detalle';
      this.selectedProcessClientId = url.replace('/colaborador/procesos/', '').split('?')[0];
      return;
    }

    if (url.startsWith('/colaborador/procesos')) {
      this.section = 'procesos';
      this.selectedProcessClientId = '';
      return;
    }

    if (url.startsWith('/colaborador/usuarios')) {
      this.section = 'usuarios';
      return;
    }

    if (this.section === 'usuarios' || this.section === 'procesos' || this.section === 'proceso-detalle') {
      this.section = 'inicio';
      this.selectedProcessClientId = '';
    }
  }

  private loadUsuarios(): void {
    this.loadingUsuarios = true;
    this.usersError = '';

    this.colaboradorService.getUsuarios().subscribe({
      next: (response) => {
        this.usuarios = response.users;
        this.loadingUsuarios = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.usersError = error?.error?.message ?? 'No fue posible cargar usuarios';
        this.loadingUsuarios = false;
        this.finishInitialLoad();
      }
    });
  }

  private loadEstadisticas(): void {
    this.loadingStats = true;
    this.statsError = '';

    this.colaboradorService.getEstadisticas().subscribe({
      next: (stats) => {
        this.estadisticas = stats;
        this.loadingStats = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.statsError = error?.error?.message ?? 'No fue posible cargar estadisticas';
        this.loadingStats = false;
        this.finishInitialLoad();
      }
    });
  }

  private startInitialLoadForSection(section: ColaboradorSection): void {
    this.bootLoading = true;
    this.initialPendingLoads = section === 'usuarios' ? 2 : 1;
  }

  private finishInitialLoad(): void {
    if (!this.bootLoading) {
      return;
    }
    this.initialPendingLoads -= 1;
    if (this.initialPendingLoads <= 0) {
      this.bootLoading = false;
      hasShownColaboradorBootLoader = true;
    }
  }

  private loadManualIaJob(jobId: string): void {
    this.manualesIaService.getJob(jobId).subscribe({
      next: (job) => {
        this.manualIaJob = job;
        this.manualIaJobId = job.jobId;
        this.manualIaError = '';

        if (job.status === 'done' || job.status === 'error') {
          this.manualIaStarting = false;
          this.stopManualIaPolling();
        }
      },
      error: (error) => {
        this.manualIaStarting = false;
        this.manualIaError = error?.error?.message ?? 'No fue posible consultar el progreso del manual.';
        this.stopManualIaPolling();
      }
    });
  }

  private startManualIaPolling(jobId: string): void {
    this.stopManualIaPolling();
    this.manualIaPollingTimer = setInterval(() => {
      this.loadManualIaJob(jobId);
    }, 1500);
  }

  private stopManualIaPolling(): void {
    if (this.manualIaPollingTimer) {
      clearInterval(this.manualIaPollingTimer);
      this.manualIaPollingTimer = null;
    }
  }

  private loadManualIaCompanies(): void {
    if (this.loadingManualIaCompanies || this.manualIaCompanies.length) {
      return;
    }

    this.loadingManualIaCompanies = true;
    this.manualIaCompaniesError = '';

    this.colaboradorService.getActiveProcesses().subscribe({
      next: (response) => {
        this.manualIaCompanies = (response.data || []).map((item) => ({
          clientId: item.clientId,
          empresa: item.empresa,
          nit: item.nit,
          tipoOperacion: [],
        }));
        this.selectedManualIaClientId = this.manualIaCompanies[0]?.clientId || '';
        this.loadingManualIaCompanies = false;
      },
      error: (error) => {
        this.loadingManualIaCompanies = false;
        this.manualIaCompaniesError = error?.error?.message ?? 'No fue posible cargar las empresas activas.';
      }
    });
  }
}
