import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, AuthUser } from '../../core/services/auth.service';
import { DashboardResumen, DashboardService } from '../../core/services/dashboard.service';
import { AerobotService } from '../../core/services/aerobot.service';
import {
  ClientDashboardService,
  ClientDashboardStats,
  ClientRecentActivityItem,
  ClientTimelineStep
} from '../../core/services/client-dashboard.service';
import {
  CertificationExpediente,
  ExpedienteCompanyData,
  ExpedienteDocumentoTipo,
  ExpedientesService
} from '../../core/services/expedientes.service';
import { ClientAerobotRecommendationComponent } from '../../modules/client/dashboard/client-aerobot-recommendation.component';
import { ClientDocumentComplianceComponent } from '../../modules/client/dashboard/client-document-compliance.component';
import { ClientKpiCardsComponent } from '../../modules/client/dashboard/client-kpi-cards.component';
import { ClientProcessTimelineComponent } from '../../modules/client/dashboard/client-process-timeline.component';
import { ClientProgressDonutComponent } from '../../modules/client/dashboard/client-progress-donut.component';
import { ClientRecentActivityComponent } from '../../modules/client/dashboard/client-recent-activity.component';
import { ClientDisComponent } from '../../modules/client/expedientes/client-dis.component';
import { ClientUploadedDocumentsComponent } from '../../modules/client/expedientes/client-uploaded-documents.component';
import { AerobotWidgetComponent } from '../../shared/components/aerobot-widget/aerobot-widget.component';
import { AerobotUiService } from '../../shared/services/aerobot-ui.service';
import { ClienteService } from '../../core/services/cliente.service';

type SidebarSection = 'dashboard' | 'expedientes' | 'documentos' | 'estado' | 'configuracion';
type ToastTone = 'success' | 'error';
type NotificationSettingKey = 'approved' | 'rejected' | 'observations' | 'reminders';
type PreferenceStartSection = 'dashboard' | 'documentos' | 'estado';

interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface DocumentoDefinition {
  key: ExpedienteDocumentoTipo;
  title: string;
  icon: string;
  requirements: string[];
}

interface SalesPlanCard {
  badge: string;
  badgeClasses: string;
  title: string;
  description: string;
  icon: string;
  features: string[];
}

interface NotificationSettingItem {
  key: NotificationSettingKey;
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    AerobotWidgetComponent,
    ClientProcessTimelineComponent,
    ClientProgressDonutComponent,
    ClientRecentActivityComponent,
    ClientDocumentComplianceComponent,
    ClientAerobotRecommendationComponent,
    ClientKpiCardsComponent,
    ClientDisComponent,
    ClientUploadedDocumentsComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly clienteService = inject(ClienteService);
  private readonly expedientesService = inject(ExpedientesService);
  private readonly clientDashboardService = inject(ClientDashboardService);
  private readonly aerobotService = inject(AerobotService);
  private readonly aerobotUiService = inject(AerobotUiService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  user: AuthUser | null = null;
  sidebarOpen = false;
  resumen: DashboardResumen | null = null;
  expediente: CertificationExpediente | null = null;
  loading = true;
  loadingExpediente = false;
  loadingEnhancements = false;
  savingCompanyData = false;
  showEstado = false;
  isCodigoModalOpen = false;
  activationCode = '';
  activationError = '';
  activationSuccess = '';
  activatingCode = false;
  isChangePasswordModalOpen = false;
  isChangingPassword = false;
  isClosingOtherSessions = false;
  changePasswordError = '';
  activeSection: SidebarSection = 'dashboard';
  showUploadModal = false;
  uploadDragging = false;
  uploadingDocument = false;
  selectedUploadType: ExpedienteDocumentoTipo | null = null;
  selectedUploadFile: File | null = null;
  companyOperationsExpanded = false;
  uploadError = '';
  toasts: ToastMessage[] = [];
  dashboardStats: ClientDashboardStats | null = null;
  recentActivity: ClientRecentActivityItem[] = [];
  timelineSteps: ClientTimelineStep[] = [];
  aerobotRecommendation = '';
  notificationSettings: Record<NotificationSettingKey, boolean> = {
    approved: true,
    rejected: true,
    observations: true,
    reminders: false
  };
  showTutorial = true;
  preferredStartSection: PreferenceStartSection = 'dashboard';
  preferredDateFormat: 'short' | 'long' = 'short';
  private toastId = 0;

  readonly menu: Array<{ key: SidebarSection; label: string; icon: string }> = [
    { key: 'dashboard', label: 'Dashboard', icon: 'fa-house' },
    { key: 'expedientes', label: 'Mis Expedientes', icon: 'fa-folder-open' },
    { key: 'documentos', label: 'Documentos', icon: 'fa-file-arrow-up' },
    { key: 'estado', label: 'Estado del Proceso', icon: 'fa-chart-line' },
    { key: 'configuracion', label: 'Configuracion', icon: 'fa-gear' }
  ];

  readonly salesPlanCards: SalesPlanCard[] = [
    {
      badge: 'Inicio',
      badgeClasses: 'bg-blue-50 text-blue-700',
      title: '1 a 2 operaciones',
      description: 'Ideal para explotadores con alcance limitado y operacion controlada.',
      icon: 'fa-paper-plane',
      features: ['Orientacion documental', 'Checklist de requisitos', 'Acompanamiento de radicacion']
    },
    {
      badge: 'Recomendado',
      badgeClasses: 'bg-emerald-50 text-emerald-700',
      title: '2 a 4 operaciones',
      description: 'Para empresas en expansion con mayor complejidad operativa.',
      icon: 'fa-diagram-project',
      features: ['Revision de manuales MO, SMS y MCM', 'Matriz de cumplimiento', 'Soporte en ajustes y observaciones']
    },
    {
      badge: 'Avanzado',
      badgeClasses: 'bg-violet-50 text-violet-700',
      title: 'Mas de 4 operaciones',
      description: 'Operacion avanzada con multiples escenarios y gestion robusta.',
      icon: 'fa-layer-group',
      features: ['Estandarizacion documental integral', 'Gestion de evidencias por operacion', 'Seguimiento por etapas de certificacion']
    }
  ];

  readonly notificationSettingItems: NotificationSettingItem[] = [
    {
      key: 'approved',
      title: 'Documentos aprobados',
      description: 'Aviso cuando un documento sea validado por el equipo.',
      icon: 'fa-circle-check'
    },
    {
      key: 'rejected',
      title: 'Documentos rechazados',
      description: 'Alerta inmediata cuando exista un rechazo o ajuste requerido.',
      icon: 'fa-file-circle-xmark'
    },
    {
      key: 'observations',
      title: 'Observaciones nuevas',
      description: 'Notificacion cuando aparezca una observacion activa en el expediente.',
      icon: 'fa-circle-exclamation'
    },
    {
      key: 'reminders',
      title: 'Recordatorios de pendientes',
      description: 'Seguimiento a documentos pendientes dentro del panel.',
      icon: 'fa-bell'
    }
  ];

  readonly operationOptions = [
    'Simple captura de imagenes o datos',
    'Captura vigilancia y seguridad privada',
    'Captura medios comunicacion masiva',
    'Transporte de carga (Drone Delivery)',
    'Aspersion',
    'Dispersion',
    'Enjambre',
    'Instruccion (solo CIAC)'
  ];

  readonly ciiuOptionsByOperation: Record<string, string[]> = {
    'Simple captura de imagenes o datos': ['7420 Fotografia', '7110 Ingenieria y consultoria tecnica'],
    'Captura vigilancia y seguridad privada': ['8010 Actividades de seguridad privada', '8020 Servicios de sistemas de seguridad'],
    'Captura medios comunicacion masiva': ['6020 Programacion y transmision', '5911 Produccion audiovisual'],
    'Transporte de carga (Drone Delivery)': ['5229 Otras actividades complementarias al transporte', '5320 Mensajeria'],
    Aspersion: ['0161 Actividades de apoyo a la agricultura', '2021 Fabricacion de plaguicidas'],
    Dispersion: ['0161 Actividades de apoyo a la agricultura', '3900 Actividades de saneamiento'],
    Enjambre: ['6201 Desarrollo de sistemas informaticos', '3030 Fabricacion de aeronaves'],
    'Instruccion (solo CIAC)': ['8553 Ensenanza cultural', '8549 Otros tipos de educacion']
  };

  readonly documentDefinitions: DocumentoDefinition[] = [
    {
      key: 'camaraComercio',
      title: 'Certificado Camara de Comercio',
      icon: 'fa-building',
      requirements: [
        'Vigencia no mayor a 30 dias.',
        'Debe incluir codigo CIIU.',
        'Entidad publica: resolucion o decreto equivalente.'
      ]
    },
    {
      key: 'ruas',
      title: 'Registro UAS (RUAS)',
      icon: 'fa-helicopter',
      requirements: ['Copia del registro o carta de intencion.', 'Si esta en tramite: solicitud SGDEA.']
    },
    {
      key: 'reta',
      title: 'Registro ETA (RETA)',
      icon: 'fa-id-card',
      requirements: ['Copia del registro ETA o la solicitud SGDEA correspondiente.']
    },
    {
      key: 'hojaVidaJefePilotos',
      title: 'Hoja de Vida Jefe de Pilotos',
      icon: 'fa-user-tie',
      requirements: ['PDF unico con soportes RAC 100.520(d).']
    },
    {
      key: 'hojaVidaGerenteSeguridad',
      title: 'Hoja de Vida Gerente Seguridad Operacional',
      icon: 'fa-shield-halved',
      requirements: ['PDF unico con soportes RAC 100.520(e).']
    }
  ];

  readonly companyForm = this.formBuilder.nonNullable.group({
    razonSocial: [''],
    nit: [''],
    direccion: [''],
    telefono: [''],
    emailEmpresa: ['', [Validators.email]],
    tipoOperacion: this.formBuilder.nonNullable.control<string[]>([], Validators.required),
    actividadCIIU: this.formBuilder.nonNullable.control<string[]>([]),
    fechaRegistro: ['']
  });

  readonly changePasswordForm = this.formBuilder.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  });

  ngOnInit(): void {
    if (!this.authService.getToken()) {
      this.authService.logout();
      return;
    }

    this.user = this.authService.getStoredUser();
    this.loadLocalSettings();
    this.syncSection(this.router.url);
    this.listenToOperationChanges();

    this.authService.me().subscribe({
      next: (response) => {
        this.user = response.user;
        this.authService.updateStoredUser(response.user);
        this.showEstado = Boolean(response.user.isActivated);
        this.loading = false;

        if (!this.showEstado) {
          this.activeSection = 'dashboard';
          return;
        }

        this.loadResumen();
        this.loadExpediente();
        this.loadDashboardEnhancements();
      },
      error: () => this.authService.logout()
    });
  }

  navigate(section: SidebarSection): void {
    this.activeSection = section;
    this.closeSidebar();
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  closeSidebar(): void {
    this.sidebarOpen = false;
  }

  logout(): void {
    this.authService.logout();
  }

  openCodigoModal(): void {
    this.activationError = '';
    this.activationSuccess = '';
    this.isCodigoModalOpen = true;
  }

  closeCodigoModal(): void {
    this.isCodigoModalOpen = false;
    this.activationCode = '';
    this.activationError = '';
  }

  activarCodigo(): void {
    const code = this.activationCode.trim();
    if (!code) {
      this.activationError = 'Ingresa un codigo valido.';
      return;
    }

    this.activatingCode = true;
    this.activationError = '';
    this.activationSuccess = '';

    this.clienteService.activarCodigo(code).subscribe({
      next: (response) => {
        this.activatingCode = false;
        if (!response.ok) {
          this.activationError = 'Codigo invalido o no asignado a este usuario.';
          return;
        }

        if (this.user) {
          this.user = {
            ...this.user,
            isActivated: true,
            activatedAt: new Date().toISOString()
          };
          this.authService.updateStoredUser(this.user);
        }

        this.showEstado = true;
        this.activationSuccess = 'Bienvenido. Tu acceso completo ya esta habilitado y puedes continuar con todo el proceso de certificacion.';
        this.pushToast('Bienvenido a tu panel activo. Ya puedes continuar con tu proceso.', 'success');
        this.isCodigoModalOpen = false;
        this.activationCode = '';
        this.loadResumen();
        this.loadExpediente();
      },
      error: (error) => {
        this.activatingCode = false;
        this.activationError = error?.error?.message ?? 'Codigo invalido o no asignado a este usuario.';
      }
    });
  }

  canDownloadCertificate(): boolean {
    return this.resumen?.estadoProceso === 'Aprobado';
  }

  get availableCiiuOptions(): string[] {
    const selected = this.companyForm.controls.tipoOperacion.value;
    return [...new Set(selected.flatMap((item) => this.ciiuOptionsByOperation[item] ?? []))];
  }

  get visibleMenu(): Array<{ key: SidebarSection; label: string; icon: string }> {
    return this.showEstado ? this.menu : this.menu.filter((item) => item.key === 'dashboard');
  }

  get companyFormInvalid(): boolean {
    return this.companyForm.invalid || this.savingCompanyData;
  }

  get hasSavedCompanyData(): boolean {
    const data = this.expediente?.companyData;
    if (!data) {
      return false;
    }

    return Boolean(
      data.razonSocial ||
        data.nit ||
        data.direccion ||
        data.telefono ||
        data.emailEmpresa ||
        data.tipoOperacion.length ||
        data.actividadCIIU.length ||
        data.fechaRegistro
    );
  }

  get progressClasses(): string {
    const progress = this.expediente?.metrics.progress ?? 0;
    if (progress < 50) {
      return 'bg-red-500';
    }
    if (progress < 80) {
      return 'bg-yellow-500';
    }
    return 'bg-green-500';
  }

  get progressTrackClasses(): string {
    const progress = this.expediente?.metrics.progress ?? 0;
    if (progress < 50) {
      return 'text-red-700 bg-red-50 border-red-100';
    }
    if (progress < 80) {
      return 'text-yellow-700 bg-yellow-50 border-yellow-100';
    }
    return 'text-green-700 bg-green-50 border-green-100';
  }

  get expedienteStatusClasses(): string {
    const status = this.expediente?.estadoProceso ?? 'pendiente';
    if (status === 'aprobado') {
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    }
    if (status === 'en_revision') {
      return 'border-blue-200 bg-blue-50 text-blue-700';
    }
    if (status === 'rechazado') {
      return 'border-rose-200 bg-rose-50 text-rose-700';
    }
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  get activeUploadDefinition(): DocumentoDefinition | undefined {
    return this.documentDefinitions.find((item) => item.key === this.selectedUploadType);
  }

  get uploadedDocumentLabels(): string[] {
    return this.documentDefinitions
      .filter((item) => {
        const status = this.expediente?.documentos[item.key]?.status ?? 'pendiente';
        return status === 'aprobado' || status === 'cargado';
      })
      .map((item) => item.title);
  }

  get pendingDocumentLabels(): string[] {
    return this.documentDefinitions
      .filter((item) => {
        const status = this.expediente?.documentos[item.key]?.status ?? 'pendiente';
        return status === 'pendiente' || status === 'rechazado';
      })
      .map((item) => item.title);
  }

  get uploadedDocumentsSummary(): Array<{
    key: ExpedienteDocumentoTipo;
    title: string;
    statusLabel: string;
    statusClasses: string;
    uploadedAtLabel: string;
    hasUrl: boolean;
  }> {
    return this.documentDefinitions
      .filter((item) => {
        const status = this.expediente?.documentos?.[item.key]?.status ?? 'pendiente';
        return status !== 'pendiente';
      })
      .map((item) => ({
        key: item.key,
        title: item.title,
        statusLabel: this.documentStatusLabel(item.key),
        statusClasses: this.documentStatusClasses(item.key),
        uploadedAtLabel: this.formatUploadedAt(item.key),
        hasUrl: Boolean(this.expediente?.documentos?.[item.key]?.url)
      }));
  }

  get isExpedientesSection(): boolean {
    return this.activeSection === 'expedientes';
  }

  get isDocumentosSection(): boolean {
    return this.activeSection === 'documentos';
  }

  get isEstadoSection(): boolean {
    return this.activeSection === 'dashboard' || this.activeSection === 'estado';
  }

  get isDashboardSection(): boolean {
    return this.activeSection === 'dashboard';
  }

  get accountDisplayRole(): string {
    if (this.user?.rol?.trim()) {
      return this.user.rol.trim();
    }
    return 'cliente';
  }

  get accountStatusLabel(): string {
    return this.showEstado ? 'Activa y habilitada' : 'Pendiente de activacion';
  }

  get accountStatusClasses(): string {
    return this.showEstado ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700';
  }

  get accountCreatedAtLabel(): string {
    if (!this.expediente?.createdAt) {
      return 'Sin registro';
    }
    return this.formatDateLabel(this.expediente.createdAt);
  }

  get accountActivatedAtLabel(): string {
    if (!this.user?.activatedAt) {
      return 'Pendiente';
    }
    return this.formatDateLabel(this.user.activatedAt);
  }

  get preferredStartSectionLabel(): string {
    if (this.preferredStartSection === 'documentos') {
      return 'Documentos';
    }
    if (this.preferredStartSection === 'estado') {
      return 'Estado del proceso';
    }
    return 'Tablero operativo';
  }

  get processStatusBadgeClasses(): string {
    if (this.resumen?.estadoProceso === 'Aprobado') {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (this.resumen?.estadoProceso === 'En revisión') {
      return 'bg-blue-50 text-blue-700';
    }
    if (this.resumen?.estadoProceso === 'Requiere ajustes') {
      return 'bg-rose-50 text-rose-700';
    }
    return 'bg-amber-50 text-amber-700';
  }

  get processPriorityLabel(): string {
    if ((this.resumen?.observaciones ?? 0) > 0) {
      return 'Accion requerida';
    }
    if ((this.resumen?.progreso ?? 0) >= 100) {
      return 'Proceso completo';
    }
    if ((this.resumen?.documentosCargados ?? 0) > 0) {
      return 'En seguimiento';
    }
    return 'Sin iniciar';
  }

  get processPriorityClasses(): string {
    if ((this.resumen?.observaciones ?? 0) > 0) {
      return 'bg-rose-50 text-rose-700';
    }
    if ((this.resumen?.progreso ?? 0) >= 100) {
      return 'bg-emerald-50 text-emerald-700';
    }
    if ((this.resumen?.documentosCargados ?? 0) > 0) {
      return 'bg-blue-50 text-blue-700';
    }
    return 'bg-amber-50 text-amber-700';
  }

  get nextActionTitle(): string {
    if ((this.resumen?.observaciones ?? 0) > 0) {
      return 'Atender observaciones activas';
    }
    if ((this.resumen?.documentosPendientes ?? 0) > 0) {
      return 'Cargar siguiente documento';
    }
    if ((this.resumen?.progreso ?? 0) >= 100) {
      return 'Expediente listo para seguimiento final';
    }
    return 'Completar informacion inicial';
  }

  get nextActionDescription(): string {
    if ((this.resumen?.observaciones ?? 0) > 0) {
      return 'Tu expediente tiene ajustes pendientes. Revisa el documento observado y sube una nueva version.';
    }
    if ((this.resumen?.documentosPendientes ?? 0) > 0) {
      const nextPending = this.pendingDocumentLabels[0];
      return nextPending
        ? `El siguiente requisito recomendado para avanzar es ${nextPending}.`
        : 'Aun faltan documentos por cargar para avanzar en el proceso.';
    }
    if ((this.resumen?.progreso ?? 0) >= 100) {
      return 'Todos los documentos ya tienen movimiento. Mantente atento a las validaciones del equipo revisor.';
    }
    return 'Empieza completando la informacion basica y la primera carga documental.';
  }

  get latestUploadedDocumentTitle(): string {
    return this.uploadedDocumentsSummary[0]?.title ?? 'Sin documento reciente';
  }

  get processCompletedPercent(): number {
    return this.dashboardStats?.percentCompletado ?? 0;
  }

  get processInReviewPercent(): number {
    return this.dashboardStats?.percentEnRevision ?? 0;
  }

  get processPendingPercent(): number {
    return this.dashboardStats?.percentPendiente ?? 0;
  }

  get criticalPendingDocuments(): string[] {
    return this.pendingDocumentLabels.slice(0, 3);
  }

  get processHealthCards(): Array<{ label: string; value: string | number; hint: string; tone: string; icon: string }> {
    return [
      {
        label: 'Score de cumplimiento',
        value: this.dashboardStats?.scoreCumplimiento ?? 0,
        hint: 'Avance consolidado del expediente',
        tone: 'bg-blue-50 text-blue-700',
        icon: 'fa-chart-simple',
      },
      {
        label: 'Tiempo promedio de revision',
        value: this.dashboardStats?.tiempoPromedioRevisionDias ?? 0,
        hint: 'Dias sobre documentos cargados',
        tone: 'bg-slate-100 text-slate-700',
        icon: 'fa-hourglass-half',
      },
      {
        label: 'Nivel actual',
        value: this.dashboardStats?.nivelActualProceso ?? 'Sin definir',
        hint: 'Etapa operativa actual',
        tone: 'bg-emerald-50 text-emerald-700',
        icon: 'fa-layer-group',
      }
    ];
  }

  openLatestUploadedDocument(): void {
    const latest = this.uploadedDocumentsSummary[0];
    if (!latest?.hasUrl) {
      return;
    }
    this.openDocument(latest.key);
  }

  get toastBaseClasses(): Record<ToastTone, string> {
    return {
      success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      error: 'border-rose-200 bg-rose-50 text-rose-800'
    };
  }

  toggleNotificationSetting(key: NotificationSettingKey): void {
    this.notificationSettings = {
      ...this.notificationSettings,
      [key]: !this.notificationSettings[key]
    };
    this.persistLocalSettings();
    this.pushToast('Preferencia de notificaciones actualizada.', 'success');
  }

  setPreferredStartSection(section: PreferenceStartSection): void {
    this.preferredStartSection = section;
    this.persistLocalSettings();
    this.pushToast('Inicio preferido del panel actualizado.', 'success');
  }

  toggleTutorialPreference(): void {
    this.showTutorial = !this.showTutorial;
    this.persistLocalSettings();
    this.pushToast('Preferencia de tutorial actualizada.', 'success');
  }

  setPreferredDateFormat(format: 'short' | 'long'): void {
    this.preferredDateFormat = format;
    this.persistLocalSettings();
    this.pushToast('Formato de fecha actualizado.', 'success');
  }

  openSupportWhatsApp(): void {
    this.openExternalUrl('https://wa.me/573024065488?text=Hola%2C%20necesito%20soporte%20sobre%20mi%20proceso%20de%20certificacion%20UAS.');
  }

  openAerobotChat(): void {
    this.aerobotUiService.open();
  }

  openChangePasswordModal(): void {
    this.changePasswordError = '';
    this.changePasswordForm.reset({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
    this.isChangePasswordModalOpen = true;
  }

  closeChangePasswordModal(): void {
    this.isChangePasswordModalOpen = false;
    this.changePasswordError = '';
  }

  submitPasswordChange(): void {
    if (this.changePasswordForm.invalid) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.changePasswordForm.getRawValue();

    if (newPassword !== confirmPassword) {
      this.changePasswordError = 'La confirmacion no coincide con la nueva contrasena.';
      return;
    }

    this.isChangingPassword = true;
    this.changePasswordError = '';

    this.authService.changePassword({ currentPassword, newPassword }).subscribe({
      next: (response) => {
        this.isChangingPassword = false;
        this.closeChangePasswordModal();
        this.pushToast(response.message, 'success');
      },
      error: (error) => {
        this.isChangingPassword = false;
        this.changePasswordError = error?.error?.message ?? 'No fue posible actualizar la contrasena.';
      }
    });
  }

  closeOtherSessions(): void {
    this.isClosingOtherSessions = true;
    this.authService.closeOtherSessions().subscribe({
      next: (response) => {
        this.isClosingOtherSessions = false;
        this.pushToast(response.message, 'success');
      },
      error: (error) => {
        this.isClosingOtherSessions = false;
        this.pushToast(error?.error?.message ?? 'No fue posible cerrar las otras sesiones.', 'error');
      }
    });
  }

  isCiiuSelected(option: string): boolean {
    return this.companyForm.controls.actividadCIIU.value.includes(option);
  }

  isOperationSelected(option: string): boolean {
    return this.companyForm.controls.tipoOperacion.value.includes(option);
  }

  onToggleOperation(option: string, checked: boolean): void {
    const current = this.companyForm.controls.tipoOperacion.value;
    const next = checked ? [...current, option] : current.filter((item) => item !== option);
    this.companyForm.controls.tipoOperacion.setValue(next);
    this.companyForm.controls.tipoOperacion.markAsTouched();
  }

  onToggleCiiu(option: string, checked: boolean): void {
    const current = this.companyForm.controls.actividadCIIU.value;
    const next = checked ? [...current, option] : current.filter((item) => item !== option);
    this.companyForm.controls.actividadCIIU.setValue(next);
  }

  saveCompanyData(): void {
    if (this.companyForm.invalid) {
      this.companyForm.markAllAsTouched();
      return;
    }

    const formValue = this.companyForm.getRawValue();
    const payload: ExpedienteCompanyData = {
      razonSocial: formValue.razonSocial.trim(),
      nit: formValue.nit.trim(),
      direccion: formValue.direccion.trim(),
      telefono: formValue.telefono.trim(),
      emailEmpresa: formValue.emailEmpresa.trim(),
      tipoOperacion: formValue.tipoOperacion,
      actividadCIIU: formValue.actividadCIIU,
      fechaRegistro: formValue.fechaRegistro ? `${formValue.fechaRegistro}T00:00:00.000Z` : null
    };

    this.savingCompanyData = true;
    this.expedientesService.saveCompanyData(payload).subscribe({
      next: (response) => {
        this.savingCompanyData = false;
        this.applyExpediente(response.expediente);
        this.pushToast(response.message, 'success');
      },
      error: (error) => {
        this.savingCompanyData = false;
        this.pushToast(error?.error?.message ?? 'No fue posible guardar los datos de empresa.', 'error');
      }
    });
  }

  openUploadModal(documentKey: ExpedienteDocumentoTipo): void {
    this.selectedUploadType = documentKey;
    this.selectedUploadFile = null;
    this.uploadDragging = false;
    this.uploadError = '';
    this.showUploadModal = true;
  }

  closeUploadModal(): void {
    this.showUploadModal = false;
    this.uploadDragging = false;
    this.selectedUploadType = null;
    this.selectedUploadFile = null;
    this.uploadError = '';
  }

  onFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.assignSelectedFile(input.files?.[0] ?? null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.uploadDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.uploadDragging = false;
  }

  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.uploadDragging = false;
    this.assignSelectedFile(event.dataTransfer?.files?.[0] ?? null);
  }

  uploadSelectedDocument(): void {
    if (!this.selectedUploadType || !this.selectedUploadFile) {
      this.uploadError = 'Selecciona un archivo PDF antes de continuar.';
      return;
    }

    this.uploadingDocument = true;
    this.uploadError = '';

    this.expedientesService.uploadDocumento(this.selectedUploadType, this.selectedUploadFile).subscribe({
      next: (response) => {
        this.uploadingDocument = false;
        this.applyExpediente(response.expediente);
        this.pushToast(response.message, 'success');
        this.closeUploadModal();
      },
      error: (error) => {
        this.uploadingDocument = false;
        this.uploadError = error?.error?.message ?? 'No fue posible cargar el documento.';
        this.pushToast(this.uploadError, 'error');
      }
    });
  }

  openDocument(documentKey: ExpedienteDocumentoTipo): void {
    const url = this.expediente?.documentos?.[documentKey]?.url;
    if (!url || typeof window === 'undefined') {
      return;
    }

    window.open(url, '_blank', 'noopener');
  }

  navigateToRecommendedDocument(): void {
    this.activeSection = 'documentos';
  }

  uploadRecommendedDocument(): void {
    const target = this.documentDefinitions.find(
      (item) => this.expediente?.documentos[item.key]?.status !== 'aprobado'
    );
    if (!target) {
      return;
    }
    this.activeSection = 'documentos';
    this.openUploadModal(target.key);
  }

  refreshAerobotRecommendation(): void {
    this.loadAerobotRecommendation();
  }

  openAerobotChatFromRecommendation(): void {
    this.aerobotUiService.openWithPrompt(this.buildAerobotPrompt());
  }

  documentStatusLabel(documentKey: ExpedienteDocumentoTipo): string {
    const status = this.expediente?.documentos?.[documentKey]?.status ?? 'pendiente';
    if (status === 'cargado') {
      return 'Cargado';
    }
    if (status === 'aprobado') {
      return 'Aprobado';
    }
    if (status === 'rechazado') {
      return 'Rechazado';
    }
    return 'Pendiente';
  }

  documentStatusClasses(documentKey: ExpedienteDocumentoTipo): string {
    const status = this.expediente?.documentos?.[documentKey]?.status ?? 'pendiente';
    if (status === 'cargado') {
      return 'bg-blue-100 text-blue-700';
    }
    if (status === 'aprobado') {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (status === 'rechazado') {
      return 'bg-rose-100 text-rose-700';
    }
    return 'bg-slate-100 text-slate-600';
  }

  formatUploadedAt(documentKey: ExpedienteDocumentoTipo): string {
    const value = this.expediente?.documentos?.[documentKey]?.uploadedAt;
    if (!value) {
      return 'Sin cargar';
    }

    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(value));
  }

  private loadResumen(): void {
    this.dashboardService.getResumen().subscribe({
      next: (resumen) => {
        this.resumen = resumen;
      },
      error: () => {
        this.resumen = null;
      }
    });
  }

  private loadExpediente(): void {
    this.loadingExpediente = true;
    this.expedientesService.getExpediente().subscribe({
      next: (response) => {
        this.loadingExpediente = false;
        this.applyExpediente(response.expediente);
        this.loadAerobotRecommendation();
      },
      error: (error) => {
        this.loadingExpediente = false;
        this.pushToast(error?.error?.message ?? 'No fue posible cargar el expediente.', 'error');
      }
    });
  }

  private applyExpediente(expediente: CertificationExpediente): void {
    this.expediente = expediente;
    this.syncResumenWithExpediente(expediente);
    this.syncDashboardStatsWithExpediente(expediente);
    this.companyForm.patchValue({
      razonSocial: expediente.companyData.razonSocial ?? '',
      nit: expediente.companyData.nit ?? '',
      direccion: expediente.companyData.direccion ?? '',
      telefono: expediente.companyData.telefono ?? '',
      emailEmpresa: expediente.companyData.emailEmpresa ?? '',
      tipoOperacion: expediente.companyData.tipoOperacion ?? [],
      actividadCIIU: expediente.companyData.actividadCIIU ?? [],
      fechaRegistro: expediente.companyData.fechaRegistro
        ? new Date(expediente.companyData.fechaRegistro).toISOString().slice(0, 10)
        : ''
    });
  }

  private syncResumenWithExpediente(expediente: CertificationExpediente): void {
    const documentos = expediente.documentos ?? {};
    const documentosCargados = this.documentDefinitions.filter((item) => {
      const status = documentos[item.key]?.status ?? 'pendiente';
      return status !== 'pendiente';
    }).length;
    const documentosPendientes = this.documentDefinitions.length - documentosCargados;
    const observaciones = this.documentDefinitions.filter(
      (item) => (documentos[item.key]?.status ?? 'pendiente') === 'rechazado'
    ).length;
    const progreso = this.documentDefinitions.length
      ? Math.round((documentosCargados / this.documentDefinitions.length) * 100)
      : 0;

    this.resumen = {
      estadoProceso: this.mapProcessStatus(expediente.estadoProceso),
      progreso,
      documentosCargados,
      documentosPendientes,
      observaciones,
      ultimaActualizacion: expediente.updatedAt || expediente.createdAt || new Date().toISOString()
    };
  }

  private syncDashboardStatsWithExpediente(expediente: CertificationExpediente): void {
    if (!this.dashboardStats) {
      return;
    }

    const documentos = expediente.documentos ?? {};
    const totalDocumentos = this.documentDefinitions.length;
    const documentosAprobados = this.documentDefinitions.filter(
      (item) => (documentos[item.key]?.status ?? 'pendiente') === 'aprobado'
    ).length;
    const documentosEnRevision = this.documentDefinitions.filter(
      (item) => (documentos[item.key]?.status ?? 'pendiente') === 'cargado'
    ).length;
    const documentosObservados = this.documentDefinitions.filter(
      (item) => (documentos[item.key]?.status ?? 'pendiente') === 'rechazado'
    ).length;
    const documentosPendientes = Math.max(
      totalDocumentos - documentosAprobados - documentosEnRevision - documentosObservados,
      0
    );
    const percentCompletado = totalDocumentos ? Math.round((documentosAprobados / totalDocumentos) * 100) : 0;
    const percentEnRevision = totalDocumentos ? Math.round((documentosEnRevision / totalDocumentos) * 100) : 0;
    const percentPendiente = totalDocumentos
      ? Math.max(0, 100 - percentCompletado - percentEnRevision)
      : 0;
    const uploadedDates = this.documentDefinitions
      .map((item) => documentos[item.key]?.uploadedAt)
      .filter((value): value is string => Boolean(value))
      .map((value) => new Date(value))
      .filter((value) => !Number.isNaN(value.getTime()));
    const tiempoPromedioRevisionDias = uploadedDates.length
      ? Number(
          (
            uploadedDates.reduce((sum, date) => {
              const diffDays = Math.max(0, (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
              return sum + diffDays;
            }, 0) / uploadedDates.length
          ).toFixed(1)
        )
      : 0;
    const nivelActualProceso =
      expediente.estadoProceso === 'aprobado'
        ? 'Certificacion otorgada'
        : documentosAprobados > 0 || documentosEnRevision > 0
          ? 'Evaluacion'
          : 'Pre-certificacion';

    this.dashboardStats = {
      ...this.dashboardStats,
      totalDocumentos,
      documentosAprobados,
      documentosEnRevision,
      documentosPendientes,
      documentosObservados,
      scoreCumplimiento: Math.min(percentCompletado + percentEnRevision, 100),
      tiempoPromedioRevisionDias,
      nivelActualProceso,
      percentCompletado,
      percentEnRevision,
      percentPendiente,
      generatedAt: new Date().toISOString()
    };
  }

  private mapProcessStatus(status?: string | null): DashboardResumen['estadoProceso'] {
    if (status === 'aprobado') {
      return 'Aprobado';
    }
    if (status === 'en_revision') {
      return 'En revisión';
    }
    if (status === 'rechazado') {
      return 'Requiere ajustes';
    }
    return 'Pendiente';
  }

  private loadDashboardEnhancements(): void {
    this.loadingEnhancements = true;

    this.clientDashboardService.getDashboardStats().subscribe({
      next: (stats) => {
        this.dashboardStats = stats;
        this.timelineSteps = stats.timeline;
        this.loadingEnhancements = false;
      },
      error: () => {
        this.dashboardStats = null;
        this.timelineSteps = [];
        this.loadingEnhancements = false;
      }
    });

    this.clientDashboardService.getRecentActivity().subscribe({
      next: (response) => {
        this.recentActivity = response.items;
      },
      error: () => {
        this.recentActivity = [];
      }
    });
  }

  private loadAerobotRecommendation(): void {
    if (!this.expediente) {
      this.aerobotRecommendation = '';
      return;
    }

    const prompt = this.buildAerobotPrompt();

    this.aerobotService.sendMessage(prompt).subscribe({
      next: (response) => {
        this.aerobotRecommendation = response.reply;
      },
      error: () => {
        this.aerobotRecommendation = 'Revisa el avance de tus documentos y continua con el siguiente requisito pendiente.';
      }
    });
  }

  private buildAerobotPrompt(): string {
    if (!this.expediente) {
      return 'Necesito una recomendacion sobre el siguiente paso del proceso';
    }

    const pendingDocument = this.documentDefinitions.find(
      (item) => this.expediente?.documentos[item.key]?.status === 'pendiente'
    );
    const observedDocument = this.documentDefinitions.find(
      (item) => this.expediente?.documentos[item.key]?.status === 'rechazado'
    );

    const prompt = observedDocument
      ? `Necesito una recomendacion para una observacion pendiente del documento ${observedDocument.title}`
      : pendingDocument
        ? `Necesito una recomendacion sobre el siguiente documento faltante ${pendingDocument.title}`
        : `Necesito una recomendacion sobre el siguiente paso del proceso. Estado actual: ${this.resumen?.estadoProceso ?? 'Pendiente'}. Progreso: ${this.resumen?.progreso ?? 0}%.`;

    return prompt;
  }

  private assignSelectedFile(file: File | null): void {
    if (!file) {
      this.selectedUploadFile = null;
      return;
    }

    if (file.type !== 'application/pdf') {
      this.uploadError = 'Solo se permiten archivos PDF.';
      this.selectedUploadFile = null;
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      this.uploadError = 'El archivo supera el maximo permitido de 10MB.';
      this.selectedUploadFile = null;
      return;
    }

    this.selectedUploadFile = file;
    this.uploadError = '';
  }

  private listenToOperationChanges(): void {
    this.companyForm.controls.tipoOperacion.valueChanges.subscribe((tipoOperacion) => {
      const available = [...new Set(tipoOperacion.flatMap((item) => this.ciiuOptionsByOperation[item] ?? []))];
      const current = this.companyForm.controls.actividadCIIU.value;
      const next = current.filter((item) => available.includes(item));
      if (next.length !== current.length) {
        this.companyForm.controls.actividadCIIU.setValue(next);
      }
    });
  }

  private syncSection(url: string): void {
    if (url.startsWith('/mis-expedientes')) {
      if (this.activeSection !== 'documentos') {
        this.activeSection = 'expedientes';
      }
      return;
    }

    this.activeSection = this.preferredStartSection;
  }

  private pushToast(message: string, tone: ToastTone): void {
    const id = ++this.toastId;
    this.toasts = [...this.toasts, { id, message, tone }];
    setTimeout(() => {
      this.toasts = this.toasts.filter((item) => item.id !== id);
    }, 3200);
  }

  private loadLocalSettings(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      const raw = localStorage.getItem('uas_client_dashboard_settings');
      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw) as {
        notificationSettings?: Partial<Record<NotificationSettingKey, boolean>>;
        showTutorial?: boolean;
        preferredStartSection?: PreferenceStartSection;
        preferredDateFormat?: 'short' | 'long';
      };

      if (parsed.notificationSettings) {
        this.notificationSettings = {
          ...this.notificationSettings,
          ...parsed.notificationSettings
        };
      }

      if (typeof parsed.showTutorial === 'boolean') {
        this.showTutorial = parsed.showTutorial;
      }

      if (parsed.preferredStartSection) {
        this.preferredStartSection = parsed.preferredStartSection;
      }

      if (parsed.preferredDateFormat) {
        this.preferredDateFormat = parsed.preferredDateFormat;
      }
    } catch {
      return;
    }
  }

  private persistLocalSettings(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(
      'uas_client_dashboard_settings',
      JSON.stringify({
        notificationSettings: this.notificationSettings,
        showTutorial: this.showTutorial,
        preferredStartSection: this.preferredStartSection,
        preferredDateFormat: this.preferredDateFormat
      })
    );
  }

  private formatDateLabel(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: this.preferredDateFormat === 'long' ? 'long' : 'medium'
    }).format(new Date(value));
  }

  private openExternalUrl(url: string): void {
    if (typeof window === 'undefined') {
      return;
    }
    window.open(url, '_blank', 'noopener');
  }
}
