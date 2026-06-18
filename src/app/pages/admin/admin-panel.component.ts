import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import {
  AdminActivationCode,
  AdminActivationCodeOverviewItem,
  AdminCliente,
  AdminService
} from '../../core/services/admin.service';
import {
  AdminOverviewActivity,
  AdminOverviewClient,
  AdminOverviewResponse,
  AdminMetricsService,
  MetricsRange
} from '../../core/services/admin-metrics.service';
import { AdminStatsOverview } from '../../core/models/admin-stats.model';
import { AdminStatsService } from '../../core/services/admin-stats.service';
import { AuthService, AuthUser } from '../../core/services/auth.service';

type AdminSection = 'dashboard' | 'clientes' | 'codigos' | 'estadisticas';
type ClienteFilter = 'all' | 'activated' | 'notActivated' | 'codeActive';
type ClienteSort = 'recent' | 'oldest' | 'activatedFirst';
type CodigoFilter = 'all' | 'active' | 'used' | 'revoked';
type CodigoDateFilter = 'all' | 'today' | '7d' | '30d';
let hasShownAdminBootLoader = false;

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-panel.component.html',
  styleUrl: './admin-panel.component.scss'
})
export class AdminPanelComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly adminService = inject(AdminService);
  private readonly adminMetricsService = inject(AdminMetricsService);
  private readonly adminStatsService = inject(AdminStatsService);
  private readonly router = inject(Router);

  user: AuthUser | null = null;
  sidebarOpen = false;
  section: AdminSection = 'dashboard';
  clientes: AdminCliente[] = [];
  codigos: AdminActivationCode[] = [];
  loadingClientes = false;
  loadingCodigos = false;
  bootLoading = true;
  errorMessage = '';
  showCodeModal = false;
  showClientDetailModal = false;
  generatedCode = '';
  generatedCodeStatus = '';
  selectedCliente: AdminCliente | null = null;
  selectedRange: MetricsRange = '30d';
  loadingOverview = false;
  overview: AdminOverviewResponse | null = null;
  loadingStatsOverview = false;
  statsOverview: AdminStatsOverview | null = null;
  statsError = '';
  codigosOverview: AdminActivationCodeOverviewItem[] = [];
  codigosTotals = { total: 0, active: 0, used: 0, revoked: 0 };
  clientSearch = '';
  clientFilter: ClienteFilter = 'all';
  clientSort: ClienteSort = 'recent';
  clientPage = 1;
  readonly clientPageSize = 10;
  codeSearch = '';
  codeFilter: CodigoFilter = 'all';
  codeDateFilter: CodigoDateFilter = 'all';
  codePage = 1;
  readonly codePageSize = 10;
  showCodeDetailModal = false;
  showDeleteCodeModal = false;
  selectedCodeDetail: AdminActivationCodeOverviewItem | null = null;
  private initialPendingLoads = 0;

  ngOnInit(): void {
    this.user = this.authService.getStoredUser();
    this.syncSection(this.router.url);
    if (hasShownAdminBootLoader) {
      this.bootLoading = false;
    } else {
      this.startInitialLoadForSection(this.section);
    }
    this.loadDataForSection(this.section);

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncSection((event as NavigationEnd).urlAfterRedirects);
        this.loadDataForSection(this.section);
      });
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  goTo(section: AdminSection): void {
    this.section = section;
    const target = section === 'dashboard' ? '/admin' : `/admin/${section}`;
    void this.router.navigateByUrl(target);
    this.closeSidebar();
  }

  logout(): void {
    this.authService.logout();
  }

  crearCodigo(cliente: AdminCliente): void {
    this.errorMessage = '';
    this.adminService.crearCodigo(cliente._id).subscribe({
      next: (response) => {
        this.generatedCode = response.code;
        this.generatedCodeStatus = response.status;
        this.selectedCliente = cliente;
        this.showCodeModal = true;
        this.loadClientes();
        this.loadCodigos();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible generar codigo';
      }
    });
  }

  revocarCodigo(code: string): void {
    this.errorMessage = '';
    this.adminService.revocarCodigo(code).subscribe({
      next: () => {
        this.loadClientes();
        this.loadCodigos();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible revocar codigo';
      }
    });
  }

  copyGeneratedCode(): void {
    if (!this.generatedCode || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(this.generatedCode);
  }

  closeCodeModal(): void {
    this.showCodeModal = false;
    this.generatedCode = '';
    this.generatedCodeStatus = '';
    this.selectedCliente = null;
  }

  abrirDetalleCodigo(code: AdminActivationCodeOverviewItem): void {
    this.selectedCodeDetail = code;
    this.showCodeDetailModal = true;
  }

  cerrarDetalleCodigo(): void {
    this.showCodeDetailModal = false;
    this.selectedCodeDetail = null;
  }

  abrirEliminarCodigo(code: AdminActivationCodeOverviewItem): void {
    this.selectedCodeDetail = code;
    this.showDeleteCodeModal = true;
  }

  cerrarEliminarCodigo(): void {
    this.showDeleteCodeModal = false;
    this.selectedCodeDetail = null;
  }

  abrirDetallesCliente(cliente: AdminCliente): void {
    this.selectedCliente = cliente;
    this.showClientDetailModal = true;
  }

  cerrarDetallesCliente(): void {
    this.showClientDetailModal = false;
    this.selectedCliente = null;
  }

  get totalClientes(): number {
    return this.clientes.length;
  }

  get totalActivados(): number {
    return this.clientes.filter((item) => item.isActivated).length;
  }

  get totalCodigosActivos(): number {
    return this.codigos.filter((item) => item.status === 'active').length;
  }

  get totalCodigosUsados(): number {
    return this.codigos.filter((item) => item.status === 'used').length;
  }

  get filteredCodes(): AdminActivationCodeOverviewItem[] {
    const search = this.codeSearch.trim().toLowerCase();
    const now = Date.now();

    return this.codigosOverview.filter((item) => {
      const matchSearch =
        !search ||
        item.code.toLowerCase().includes(search) ||
        item.client?.email?.toLowerCase().includes(search) ||
        item.client?.name?.toLowerCase().includes(search);

      const matchStatus = this.codeFilter === 'all' || item.status === this.codeFilter;

      let matchDate = true;
      if (this.codeDateFilter !== 'all') {
        const createdAt = new Date(item.createdAt).getTime();
        if (this.codeDateFilter === 'today') {
          const today = new Date();
          const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
          matchDate = createdAt >= start;
        } else if (this.codeDateFilter === '7d') {
          matchDate = createdAt >= now - 7 * 24 * 60 * 60 * 1000;
        } else if (this.codeDateFilter === '30d') {
          matchDate = createdAt >= now - 30 * 24 * 60 * 60 * 1000;
        }
      }

      return matchSearch && matchStatus && matchDate;
    });
  }

  get totalFilteredCodes(): number {
    return this.filteredCodes.length;
  }

  get totalCodePages(): number {
    return Math.max(1, Math.ceil(this.totalFilteredCodes / this.codePageSize));
  }

  get paginatedCodes(): AdminActivationCodeOverviewItem[] {
    const start = (this.codePage - 1) * this.codePageSize;
    return this.filteredCodes.slice(start, start + this.codePageSize);
  }

  get codeRangeLabel(): string {
    if (this.totalFilteredCodes === 0) {
      return 'Mostrando 0 de 0 códigos';
    }
    const start = (this.codePage - 1) * this.codePageSize + 1;
    const end = Math.min(this.codePage * this.codePageSize, this.totalFilteredCodes);
    return `Mostrando ${start}-${end} de ${this.totalFilteredCodes} códigos`;
  }

  get totalNoActivados(): number {
    return this.clientes.filter((item) => !item.isActivated).length;
  }

  get totalConCodigoActivo(): number {
    return this.clientes.filter((item) => this.getClientCodeInfo(item._id)?.status === 'active').length;
  }

  get activationsByMonth() {
    return this.overview?.charts.activationsByMonth ?? [];
  }

  get maxActivationValue(): number {
    return Math.max(...this.activationsByMonth.map((item) => item.count), 1);
  }

  get statusDistribution() {
    return (
      this.overview?.charts.statusDistribution ?? {
        activated: 0,
        notActivated: 0,
        codeAssigned: 0,
      }
    );
  }

  get donutStyle(): string {
    const dist = this.statusDistribution;
    const total = dist.activated + dist.notActivated + dist.codeAssigned;
    if (!total) {
      return 'conic-gradient(#dbeafe 0% 100%)';
    }

    const activatedPct = (dist.activated / total) * 100;
    const codeAssignedPct = (dist.codeAssigned / total) * 100;
    const firstEnd = activatedPct;
    const secondEnd = activatedPct + codeAssignedPct;

    return `conic-gradient(#10b981 0% ${firstEnd}%, #6366f1 ${firstEnd}% ${secondEnd}%, #f59e0b ${secondEnd}% 100%)`;
  }

  get topClients(): AdminOverviewClient[] {
    return this.overview?.topClients ?? [];
  }

  get recentActivity(): AdminOverviewActivity[] {
    return this.overview?.recentActivity ?? [];
  }

  get dashboardActivityFeed(): Array<{ label: string; timestamp: string }> {
    if (this.recentActivity.length > 0) {
      return this.recentActivity;
    }

    const lastUpdates = this.overview?.lastUpdates;
    if (!lastUpdates) {
      return [];
    }

    const fallback = [
      lastUpdates.lastClient
        ? {
            label: `Ultimo cliente registrado: ${lastUpdates.lastClient.name}`,
            timestamp: new Date(lastUpdates.lastClient.createdAt).toISOString(),
          }
        : null,
      lastUpdates.lastCodeCreated
        ? {
            label: `Ultimo codigo creado: ${lastUpdates.lastCodeCreated.code}`,
            timestamp: new Date(lastUpdates.lastCodeCreated.createdAt).toISOString(),
          }
        : null,
      lastUpdates.lastCodeUsed
        ? {
            label: `Ultimo codigo usado: ${lastUpdates.lastCodeUsed.code}`,
            timestamp: new Date(lastUpdates.lastCodeUsed.usedAt).toISOString(),
          }
        : null,
    ].filter((item): item is { label: string; timestamp: string } => Boolean(item));

    return fallback.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  get filteredClientes(): AdminCliente[] {
    const normalizedSearch = this.clientSearch.trim().toLowerCase();

    let result = [...this.clientes].filter((cliente) => {
      if (!normalizedSearch) {
        return true;
      }
      return (
        cliente.nombre.toLowerCase().includes(normalizedSearch) ||
        cliente.email.toLowerCase().includes(normalizedSearch)
      );
    });

    if (this.clientFilter === 'activated') {
      result = result.filter((cliente) => cliente.isActivated);
    } else if (this.clientFilter === 'notActivated') {
      result = result.filter((cliente) => !cliente.isActivated);
    } else if (this.clientFilter === 'codeActive') {
      result = result.filter((cliente) => this.getClientCodeInfo(cliente._id)?.status === 'active');
    }

    if (this.clientSort === 'oldest') {
      result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (this.clientSort === 'activatedFirst') {
      result.sort((a, b) => {
        if (a.isActivated === b.isActivated) {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return a.isActivated ? -1 : 1;
      });
    } else {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return result;
  }

  get totalFilteredClientes(): number {
    return this.filteredClientes.length;
  }

  get totalClientPages(): number {
    return Math.max(1, Math.ceil(this.totalFilteredClientes / this.clientPageSize));
  }

  get paginatedClientes(): AdminCliente[] {
    const start = (this.clientPage - 1) * this.clientPageSize;
    return this.filteredClientes.slice(start, start + this.clientPageSize);
  }

  get clientRangeLabel(): string {
    if (this.totalFilteredClientes === 0) {
      return 'Mostrando 0 de 0 clientes';
    }

    const start = (this.clientPage - 1) * this.clientPageSize + 1;
    const end = Math.min(this.clientPage * this.clientPageSize, this.totalFilteredClientes);
    return `Mostrando ${start}-${end} de ${this.totalFilteredClientes} clientes`;
  }

  get miniMetrics() {
    const totals = this.overview?.totals;
    return [
      {
        title: 'Manuales generados',
        value: totals?.manualsGenerated ?? 0,
        classes: 'border-purple-100 bg-gradient-to-br from-purple-500 to-purple-700 text-white',
        icon: 'fa-robot',
      },
      {
        title: 'Pendientes de activar',
        value: totals?.clientsPendingActivation ?? 0,
        classes: 'border-amber-100 bg-gradient-to-br from-amber-500 to-orange-600 text-white',
        icon: 'fa-hourglass-half',
      },
      {
        title: 'Promedio activación (h)',
        value: totals?.avgActivationTimeHours ?? 0,
        classes: 'border-emerald-100 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white',
        icon: 'fa-clock',
      },
      {
        title: 'Códigos revocados',
        value: totals?.codesRevoked ?? 0,
        classes: 'border-red-100 bg-gradient-to-br from-red-500 to-rose-700 text-white',
        icon: 'fa-ban',
      },
    ];
  }

  get statsKpis() {
    const kpis = this.statsOverview?.kpis;
    return [
      {
        label: 'Total clientes',
        value: kpis?.totalClientes ?? 0,
        icon: 'fa-users',
        tone: 'text-blue-700 bg-blue-50 border-blue-100',
      },
      {
        label: 'Clientes activados',
        value: kpis?.clientesActivados ?? 0,
        icon: 'fa-user-check',
        tone: 'text-emerald-700 bg-emerald-50 border-emerald-100',
      },
      {
        label: 'Códigos totales',
        value: kpis?.totalCodigos ?? 0,
        icon: 'fa-key',
        tone: 'text-indigo-700 bg-indigo-50 border-indigo-100',
      },
      {
        label: 'Códigos usados',
        value: kpis?.codigosUsados ?? 0,
        icon: 'fa-check-double',
        tone: 'text-green-700 bg-green-50 border-green-100',
      },
      {
        label: 'Tasa activación',
        value: `${kpis?.tasaActivacionPct ?? 0}%`,
        icon: 'fa-chart-line',
        tone: 'text-purple-700 bg-purple-50 border-purple-100',
      },
      {
        label: 'Tasa uso códigos',
        value: `${kpis?.tasaUsoCodigoPct ?? 0}%`,
        icon: 'fa-gauge-high',
        tone: 'text-amber-700 bg-amber-50 border-amber-100',
      },
    ];
  }

  get statsDayMax(): number {
    const items = this.statsOverview?.charts.codigosUltimos7Dias ?? [];
    return Math.max(...items.flatMap((item) => [item.created, item.used]), 1);
  }

  get statsMonthMax(): number {
    const items = this.statsOverview?.charts.activacionesUltimos6Meses ?? [];
    return Math.max(...items.map((item) => item.activated), 1);
  }

  statsBarHeight(value: number, max: number): number {
    return Math.max(6, Math.round((value / max) * 100));
  }

  shortDayLabel(dateKey: string): string {
    const [year, month, day] = dateKey.split('-').map(Number);
    return new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short' }).format(
      new Date(year, (month || 1) - 1, day || 1)
    );
  }

  statsMonthLabel(monthKey: string): string {
    const [year, month] = monthKey.split('-').map(Number);
    return new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(
      new Date(year, (month || 1) - 1, 1)
    );
  }

  donutSegments(values: number[], circumference = 339.292): Array<{ dasharray: string; dashoffset: number }> {
    const total = values.reduce((sum, item) => sum + item, 0);
    if (!total) {
      return [];
    }

    let offset = 0;
    return values.map((value) => {
      const arc = (value / total) * circumference;
      const segment = {
        dasharray: `${arc} ${circumference - arc}`,
        dashoffset: -offset,
      };
      offset += arc;
      return segment;
    });
  }

  get codigoDonutSegments() {
    const chart = this.statsOverview?.charts.codigosPorEstado ?? { active: 0, used: 0, revoked: 0 };
    return this.donutSegments([chart.active, chart.used, chart.revoked]);
  }

  get clienteDonutSegments() {
    const chart = this.statsOverview?.charts.clientesPorEstado ?? { activated: 0, notActivated: 0 };
    return this.donutSegments([chart.activated, chart.notActivated]);
  }

  get codigoDonutCenter(): string {
    const chart = this.statsOverview?.charts.codigosPorEstado;
    const total = (chart?.active ?? 0) + (chart?.used ?? 0) + (chart?.revoked ?? 0);
    return total ? `${Math.round(((chart?.used ?? 0) / total) * 100)}%` : '0%';
  }

  get clienteDonutCenter(): string {
    const chart = this.statsOverview?.charts.clientesPorEstado;
    const total = (chart?.activated ?? 0) + (chart?.notActivated ?? 0);
    return total ? `${Math.round(((chart?.activated ?? 0) / total) * 100)}%` : '0%';
  }

  get systemProgress() {
    const kpis = this.statsOverview?.kpis;
    const totalCodes = kpis?.totalCodigos ?? 0;
    return [
      {
        label: 'Activación clientes',
        pct: kpis?.tasaActivacionPct ?? 0,
        classes: 'from-blue-500 to-indigo-600',
      },
      {
        label: 'Uso de códigos',
        pct: kpis?.tasaUsoCodigoPct ?? 0,
        classes: 'from-emerald-500 to-emerald-600',
      },
      {
        label: 'Revocaciones',
        pct: totalCodes ? Number((((kpis?.codigosRevocados ?? 0) / totalCodes) * 100).toFixed(1)) : 0,
        classes: 'from-rose-500 to-red-600',
      },
    ];
  }

  retryStats(): void {
    this.loadStatsOverview();
  }

  setRange(range: MetricsRange): void {
    if (this.selectedRange === range) {
      return;
    }
    this.selectedRange = range;
    this.loadOverview();
  }

  onClientFiltersChange(): void {
    this.clientPage = 1;
  }

  previousClientPage(): void {
    this.clientPage = Math.max(1, this.clientPage - 1);
  }

  nextClientPage(): void {
    this.clientPage = Math.min(this.totalClientPages, this.clientPage + 1);
  }

  clientInitial(nombre: string): string {
    return (nombre || '').trim().charAt(0).toUpperCase() || 'C';
  }

  getClientCodeInfo(userId: string): AdminActivationCode | null {
    const related = this.codigos.filter((code) => code.userId?._id === userId);
    if (related.length === 0) {
      return null;
    }

    const activeCode = related.find((code) => code.status === 'active');
    if (activeCode) {
      return activeCode;
    }

    return related.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }

  getClientCodeHistory(userId: string): AdminActivationCode[] {
    return this.codigos
      .filter((code) => code.userId?._id === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  codigoDisplayLabel(userId: string): string {
    const code = this.getClientCodeInfo(userId);
    if (!code) {
      return '-';
    }
    if (code.status === 'used') {
      return 'Usado';
    }
    return code.code;
  }

  verCodigoCliente(cliente: AdminCliente): void {
    const codeInfo = this.getClientCodeInfo(cliente._id);
    if (!codeInfo) {
      return;
    }
    this.generatedCode = codeInfo.code;
    this.generatedCodeStatus = codeInfo.status;
    this.selectedCliente = cliente;
    this.showCodeModal = true;
  }

  refreshClientes(): void {
    this.loadClientes();
    this.loadCodigos();
  }

  refreshCodigos(): void {
    this.loadCodigos();
    this.loadCodigosOverview();
  }

  onCodeFiltersChange(): void {
    this.codePage = 1;
  }

  previousCodePage(): void {
    this.codePage = Math.max(1, this.codePage - 1);
  }

  nextCodePage(): void {
    this.codePage = Math.min(this.totalCodePages, this.codePage + 1);
  }

  copyCodeValue(code: string): void {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(code);
  }

  confirmarEliminarCodigo(): void {
    if (!this.selectedCodeDetail) {
      return;
    }

    this.errorMessage = '';
    this.adminService.eliminarCodigo(this.selectedCodeDetail.code).subscribe({
      next: () => {
        this.cerrarEliminarCodigo();
        this.refreshCodigos();
        this.loadClientes();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible eliminar codigo';
      }
    });
  }

  isExpired(code: AdminActivationCodeOverviewItem): boolean {
    return Boolean(code.expiresAt && new Date(code.expiresAt).getTime() < Date.now());
  }

  monthLabel(monthKey: string): string {
    const [year, month] = monthKey.split('-').map(Number);
    const date = new Date(year || 2026, (month || 1) - 1, 1);
    return new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date);
  }

  getBarHeight(value: number): number {
    return Math.max(8, Math.round((value / this.maxActivationValue) * 100));
  }

  formatActivityDate(isoDate: string): string {
    const date = new Date(isoDate);
    const diffMs = Date.now() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    if (diffMinutes < 1) {
      return 'hace unos segundos';
    }
    if (diffMinutes < 60) {
      return `hace ${diffMinutes} min`;
    }
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `hace ${diffHours} h`;
    }
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private syncSection(url: string): void {
    if (url.startsWith('/admin/clientes')) {
      this.section = 'clientes';
      return;
    }
    if (url.startsWith('/admin/codigos')) {
      this.section = 'codigos';
      return;
    }
    if (url.startsWith('/admin/estadisticas')) {
      this.section = 'estadisticas';
      return;
    }
    this.section = 'dashboard';
  }

  private loadDataForSection(section: AdminSection): void {
    if (section === 'dashboard' || section === 'estadisticas') {
      this.loadClientes();
      this.loadCodigos();
      this.loadOverview();
      if (section === 'estadisticas') {
        this.loadStatsOverview();
      }
      return;
    }
    if (section === 'clientes') {
      this.loadClientes();
      this.loadCodigos();
      return;
    }
    if (section === 'codigos') {
      this.loadCodigos();
      this.loadCodigosOverview();
    }
  }

  private loadOverview(): void {
    this.loadingOverview = true;
    this.adminMetricsService.getOverview(this.selectedRange).subscribe({
      next: (response) => {
        this.overview = response;
        this.loadingOverview = false;
        this.finishInitialLoad();
      },
      error: () => {
        this.loadingOverview = false;
        this.finishInitialLoad();
      }
    });
  }

  private loadStatsOverview(): void {
    this.loadingStatsOverview = true;
    this.statsError = '';
    this.adminStatsService.getOverview().subscribe({
      next: (response) => {
        this.statsOverview = response;
        this.loadingStatsOverview = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.statsError = error?.error?.message ?? 'No fue posible cargar estadísticas';
        this.loadingStatsOverview = false;
        this.finishInitialLoad();
      }
    });
  }

  private loadClientes(): void {
    this.loadingClientes = true;
    this.adminService.getClientes().subscribe({
      next: (response) => {
        this.clientes = response.clientes;
        this.loadingClientes = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible cargar clientes';
        this.loadingClientes = false;
        this.finishInitialLoad();
      }
    });
  }

  private loadCodigos(): void {
    this.loadingCodigos = true;
    this.adminService.getCodigos().subscribe({
      next: (response) => {
        this.codigos = response.codigos;
        this.loadingCodigos = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible cargar codigos';
        this.loadingCodigos = false;
        this.finishInitialLoad();
      }
    });
  }

  private loadCodigosOverview(): void {
    this.loadingCodigos = true;
    this.adminService.getCodigosOverview().subscribe({
      next: (response) => {
        this.codigosOverview = response.list;
        this.codigosTotals = response.totals;
        this.loadingCodigos = false;
        this.finishInitialLoad();
      },
      error: (error) => {
        this.errorMessage = error?.error?.message ?? 'No fue posible cargar overview de codigos';
        this.loadingCodigos = false;
        this.finishInitialLoad();
      }
    });
  }

  private startInitialLoadForSection(section: AdminSection): void {
    this.bootLoading = true;
    if (section === 'dashboard') {
      this.initialPendingLoads = 3;
      return;
    }
    if (section === 'estadisticas') {
      this.initialPendingLoads = 4;
      return;
    }
    if (section === 'clientes') {
      this.initialPendingLoads = 2;
      return;
    }
    if (section === 'codigos') {
      this.initialPendingLoads = 2;
      return;
    }
    this.initialPendingLoads = 1;
  }

  private finishInitialLoad(): void {
    if (!this.bootLoading) {
      return;
    }
    this.initialPendingLoads -= 1;
    if (this.initialPendingLoads <= 0) {
      this.bootLoading = false;
      hasShownAdminBootLoader = true;
    }
  }
}


