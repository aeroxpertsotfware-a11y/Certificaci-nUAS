import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, inject } from '@angular/core';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DisService } from '../../../../core/services/dis.service';
import {
  CollaboratorProcessDetail,
  CollaboratorProcessDocument,
  ColaboradorService
} from '../../../../core/services/colaborador.service';

@Component({
  selector: 'app-proceso-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './proceso-detalle.component.html'
})
export class ProcesoDetalleComponent implements OnChanges {
  private readonly colaboradorService = inject(ColaboradorService);
  private readonly disService = inject(DisService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  @Input({ required: true }) clientId = '';

  detail: CollaboratorProcessDetail | null = null;
  loading = false;
  error = '';
  documentModalOpen = false;
  observationModalOpen = false;
  disModalOpen = false;
  selectedDocument: CollaboratorProcessDocument | null = null;
  documentEstado = 'pendiente';
  documentObservacion = '';
  observationMessage = '';
  updatingDocument = false;
  savingObservation = false;
  savingDis = false;
  savingStatus = false;
  generatingDis = false;
  disGenerationError = '';
  selectedProcessStatus = 'Activado';

  readonly processStatuses = ['Activado', 'En proceso', 'Con observaciones', 'Finalizado'];
  readonly operationOptions = [
    'Simple captura de imagenes o datos',
    'Vigilancia y seguridad privada',
    'Medios de comunicacion masiva',
    'Aspersion',
    'Dispersion',
    'Enjambre',
    'Transporte de carga',
    'Transporte mercancias peligrosas',
    'Instruccion',
    'Otra'
  ];
  readonly flightOptions = [
    'Vuelo nocturno',
    'Zona urbana',
    'Vuelo automatico',
    'Demostraciones comerciales',
    'Competencias',
    'UA cautiva',
    'Otro'
  ];

  readonly disForm = this.formBuilder.nonNullable.group({
    sectionA: this.formBuilder.nonNullable.group({
      nombreSolicitanteOrganizacion: [''],
      nit: [''],
      direccionOficinaAdministrativa: [''],
      departamento: [''],
      ciudad: [''],
      lugarInspeccionOperacional: [''],
      departamentoInspeccion: [''],
      ciudadInspeccion: ['']
    }),
    sectionB: this.formBuilder.nonNullable.group({
      personalGestion: this.formBuilder.array([])
    }),
    sectionC: this.formBuilder.nonNullable.group({
      normativaRAC100: [true],
      tipoSolicitud: ['Certificacion inicial'],
      serviciosComerciales: [false],
      tiposOperacion: this.formBuilder.nonNullable.control<string[]>([]),
      otroTipoOperacion: [''],
      tipoContactoVisual: [''],
      vuelosEspeciales: this.formBuilder.nonNullable.control<string[]>([]),
      otroVueloEspecial: ['']
    }),
    sectionD: this.formBuilder.nonNullable.group({
      uas: this.formBuilder.array([])
    }),
    sectionE: this.formBuilder.nonNullable.group({
      eta: this.formBuilder.array([])
    }),
    sectionF: this.formBuilder.nonNullable.group({
      informacionAdicional: [''],
      fechaReunionOrientacion: ['']
    }),
    sectionG: this.formBuilder.nonNullable.group({
      nombreDeclarante: [''],
      cargo: [''],
      fecha: [''],
      firma: ['']
    }),
    estado: ['borrador']
  });

  constructor() {
    this.resetManagementTeam();
    this.resetUas();
    this.resetEta();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['clientId']?.currentValue && changes['clientId'].currentValue !== changes['clientId'].previousValue) {
      this.loadDetail();
    }
  }

  get managementTeam(): FormArray {
    return this.disForm.controls.sectionB.controls.personalGestion as FormArray;
  }

  get uasArray(): FormArray {
    return this.disForm.controls.sectionD.controls.uas as FormArray;
  }

  get etaArray(): FormArray {
    return this.disForm.controls.sectionE.controls.eta as FormArray;
  }

  loadDetail(): void {
    if (!this.clientId) {
      return;
    }

    this.loading = true;
    this.error = '';

    this.colaboradorService.getProcessDetail(this.clientId).subscribe({
      next: ({ data }) => {
        this.detail = data;
        this.selectedProcessStatus = data.process.estadoGeneral;
        this.loading = false;
      },
      error: (error) => {
        this.error = error?.error?.message ?? 'No fue posible cargar el detalle del proceso.';
        this.loading = false;
      }
    });
  }

  processStatusClasses(status: string): string {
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

  goBack(): void {
    void this.router.navigateByUrl('/colaborador/procesos');
  }

  saveProcessStatus(): void {
    if (!this.detail) {
      return;
    }

    this.savingStatus = true;
    this.colaboradorService
      .updateProcessStatus(this.detail.client._id, {
        estadoGeneral: this.selectedProcessStatus,
        porcentajeAvance: this.detail.process.porcentajeAvance
      })
      .subscribe({
        next: ({ data }) => {
          this.detail = data;
          this.selectedProcessStatus = data.process.estadoGeneral;
          this.savingStatus = false;
        },
        error: () => {
          this.savingStatus = false;
        }
      });
  }

  documentStatusClasses(status: string): string {
    if (status === 'aprobado') {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'cargado') {
      return 'bg-blue-50 text-blue-700';
    }
    if (status === 'rechazado') {
      return 'bg-amber-50 text-amber-700';
    }
    return 'bg-slate-100 text-slate-600';
  }

  timelineClasses(status: string): string {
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

  openDocumentModal(document: CollaboratorProcessDocument): void {
    this.selectedDocument = document;
    this.documentEstado = document.estado;
    this.documentObservacion = document.observacion;
    this.documentModalOpen = true;
  }

  closeDocumentModal(): void {
    this.documentModalOpen = false;
    this.selectedDocument = null;
    this.documentObservacion = '';
  }

  saveDocumentUpdate(): void {
    if (!this.detail || !this.selectedDocument) {
      return;
    }

    this.updatingDocument = true;
    this.colaboradorService
      .updateProcessDocument(this.detail.client._id, {
        key: this.selectedDocument.key,
        estado: this.documentEstado,
        observacion: this.documentObservacion
      })
      .subscribe({
        next: ({ data }) => {
          this.detail = data;
          this.updatingDocument = false;
          this.closeDocumentModal();
        },
        error: () => {
          this.updatingDocument = false;
        }
      });
  }

  openObservationModal(): void {
    this.observationMessage = '';
    this.observationModalOpen = true;
  }

  closeObservationModal(): void {
    this.observationModalOpen = false;
    this.observationMessage = '';
  }

  saveObservation(): void {
    if (!this.detail || !this.observationMessage.trim()) {
      return;
    }

    this.savingObservation = true;
    this.colaboradorService
      .createProcessObservation(this.detail.client._id, {
        mensaje: this.observationMessage.trim(),
        tipo: 'observacion'
      })
      .subscribe({
        next: ({ data }) => {
          this.detail = data;
          this.savingObservation = false;
          this.closeObservationModal();
        },
        error: () => {
          this.savingObservation = false;
        }
      });
  }

  openDisModal(): void {
    if (!this.detail) {
      return;
    }

    this.patchDisForm(this.detail.process.dis);
    this.disModalOpen = true;
  }

  closeDisModal(): void {
    this.disModalOpen = false;
  }

  addUas(): void {
    this.uasArray.push(this.buildUasGroup());
  }

  removeUas(index: number): void {
    this.uasArray.removeAt(index);
  }

  addEta(): void {
    this.etaArray.push(this.buildEtaGroup());
  }

  removeEta(index: number): void {
    this.etaArray.removeAt(index);
  }

  isDisOperationSelected(option: string): boolean {
    return this.disForm.controls.sectionC.controls.tiposOperacion.value.includes(option);
  }

  isDisFlightSelected(option: string): boolean {
    return this.disForm.controls.sectionC.controls.vuelosEspeciales.value.includes(option);
  }

  toggleDisOperation(option: string, checked: boolean): void {
    const control = this.disForm.controls.sectionC.controls.tiposOperacion;
    const next = checked ? [...control.value, option] : control.value.filter((item) => item !== option);
    control.setValue(next);
  }

  toggleDisFlight(option: string, checked: boolean): void {
    const control = this.disForm.controls.sectionC.controls.vuelosEspeciales;
    const next = checked ? [...control.value, option] : control.value.filter((item) => item !== option);
    control.setValue(next);
  }

  saveDis(): void {
    if (!this.detail) {
      return;
    }

    this.savingDis = true;
    this.colaboradorService.updateProcessDIS(this.detail.client._id, this.buildDisPayload()).subscribe({
      next: ({ data }) => {
        this.detail = data;
        this.savingDis = false;
        this.closeDisModal();
      },
      error: () => {
        this.savingDis = false;
      }
    });
  }

  get canGenerateDis(): boolean {
    return Boolean(
      this.detail?.client.isActivated &&
        this.detail?.process.dis?.sectionA?.nombreSolicitanteOrganizacion &&
        this.detail?.process.dis?.sectionC?.tipoSolicitud &&
        this.detail?.process.dis?.sectionC?.tiposOperacion?.length &&
        this.detail?.process.dis?.sectionD?.uas?.length &&
        this.detail?.process.dis?.sectionE?.eta?.length &&
        this.detail?.process.dis?.sectionG?.nombreDeclarante &&
        this.detail?.process.dis?.sectionG?.cargo &&
        this.detail?.process.dis?.sectionG?.fecha
    );
  }

  generateDisDocument(): void {
    if (!this.detail || this.generatingDis || !this.canGenerateDis) {
      return;
    }

    this.generatingDis = true;
    this.disGenerationError = '';

    this.disService.generarDis(this.detail.client._id).subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) {
          this.disGenerationError = 'No se recibio el documento generado.';
          this.generatingDis = false;
          return;
        }

        const contentDisposition = response.headers.get('content-disposition');
        const fileName = this.extractFileName(contentDisposition);
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(objectUrl);
        this.generatingDis = false;
      },
      error: (error) => {
        const status = error?.status;
        if (status === 403) {
          this.disGenerationError = 'Cliente no activado. No se puede generar DIS.';
        } else if (status === 400) {
          const missingFields = error?.error?.missingFields;
          this.disGenerationError = Array.isArray(missingFields) && missingFields.length
            ? `Faltan datos: ${missingFields.join(', ')}.`
            : error?.error?.message ?? 'Faltan datos para generar la DIS.';
        } else {
          this.disGenerationError = error?.error?.message ?? 'Error generando DIS.';
        }
        this.generatingDis = false;
      }
    });
  }

  private patchDisForm(dis: any): void {
    this.disForm.patchValue({
      sectionA: dis?.sectionA || {},
      sectionC: dis?.sectionC || {},
      sectionF: {
        informacionAdicional: dis?.sectionF?.informacionAdicional || '',
        fechaReunionOrientacion: dis?.sectionF?.fechaReunionOrientacion
          ? new Date(dis.sectionF.fechaReunionOrientacion).toISOString().slice(0, 10)
          : ''
      },
      sectionG: {
        nombreDeclarante: dis?.sectionG?.nombreDeclarante || '',
        cargo: dis?.sectionG?.cargo || '',
        fecha: dis?.sectionG?.fecha ? new Date(dis.sectionG.fecha).toISOString().slice(0, 10) : '',
        firma: dis?.sectionG?.firma || ''
      },
      estado: dis?.estado || 'borrador'
    });
    this.resetManagementTeam(dis?.sectionB?.personalGestion || []);
    this.resetUas(dis?.sectionD?.uas || []);
    this.resetEta(dis?.sectionE?.eta || []);
  }

  private buildDisPayload() {
    const raw = this.disForm.getRawValue();
    return {
      sectionA: raw.sectionA,
      sectionB: { personalGestion: raw.sectionB.personalGestion as any[] },
      sectionC: raw.sectionC,
      sectionD: { uas: raw.sectionD.uas as any[] },
      sectionE: { eta: raw.sectionE.eta as any[] },
      sectionF: {
        informacionAdicional: raw.sectionF.informacionAdicional,
        fechaReunionOrientacion: raw.sectionF.fechaReunionOrientacion || null
      },
      sectionG: {
        nombreDeclarante: raw.sectionG.nombreDeclarante,
        cargo: raw.sectionG.cargo,
        fecha: raw.sectionG.fecha || null,
        firma: raw.sectionG.firma
      },
      estado: raw.estado || 'borrador'
    };
  }

  private resetManagementTeam(items: any[] = []): void {
    this.managementTeam.clear();
    const source = items.length
      ? items
      : [
          'Ejecutivo responsable',
          'Jefe de pilotos',
          'Gerente Seguridad Operacional - SMS',
          'Responsable gestion mantenimiento'
        ].map((cargo) => ({
          cargo,
          nombre: '',
          correoElectronico: '',
          telefono: ''
        }));

    for (const item of source) {
      this.managementTeam.push(
        this.formBuilder.nonNullable.group({
          cargo: [item.cargo, Validators.required],
          nombre: [item.nombre || ''],
          correoElectronico: [item.correoElectronico || ''],
          telefono: [item.telefono || '']
        })
      );
    }
  }

  private resetUas(items: any[] = []): void {
    this.uasArray.clear();
    const source = items.length ? items : [{}];
    for (const item of source) {
      this.uasArray.push(this.buildUasGroup(item));
    }
  }

  private resetEta(items: any[] = []): void {
    this.etaArray.clear();
    const source = items.length ? items : [{}];
    for (const item of source) {
      this.etaArray.push(this.buildEtaGroup(item));
    }
  }

  private buildUasGroup(value: any = {}) {
    return this.formBuilder.nonNullable.group({
      marca: [value.marca || ''],
      modelo: [value.modelo || ''],
      cantidad: [value.cantidad || 1],
      pbmo: [value.pbmo || ''],
      posesion: [value.posesion || 'Propia'],
      tipoOperacion: [value.tipoOperacion || ''],
      numeroRegistroRUAS: [value.numeroRegistroRUAS || '']
    });
  }

  private buildEtaGroup(value: any = {}) {
    return this.formBuilder.nonNullable.group({
      marca: [value.marca || ''],
      modelo: [value.modelo || ''],
      cantidad: [value.cantidad || 1],
      posesion: [value.posesion || 'Propia'],
      tipoOperacion: [value.tipoOperacion || ''],
      numeroRegistroRETA: [value.numeroRegistroRETA || '']
    });
  }

  private extractFileName(contentDisposition: string | null): string {
    const match = contentDisposition?.match(/filename="?([^"]+)"?/i);
    if (match?.[1]) {
      return match[1];
    }

    return `DIS_${new Date().toISOString().slice(0, 10)}.docx`;
  }
}
