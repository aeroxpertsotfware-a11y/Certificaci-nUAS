import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, OnDestroy, SimpleChanges, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  DISETAItem,
  DISManagementPerson,
  DISPayload,
  DISRecord,
  DISUASItem,
  DisService
} from '../../../core/services/dis.service';
import { ExpedienteCompanyData } from '../../../core/services/expedientes.service';

type SectionKey = 'sectionA' | 'sectionB' | 'sectionC' | 'sectionD' | 'sectionE' | 'sectionF' | 'sectionG';
type ToastTone = 'success' | 'error';

interface LocalToast {
  message: string;
  tone: ToastTone;
}

type UasFormValue = Partial<DISRecord['sectionD']['uas'][number]> & { cantidad?: number | '' };
type EtaFormValue = Partial<DISRecord['sectionE']['eta'][number]> & { cantidad?: number | '' };

@Component({
  selector: 'app-client-dis',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './client-dis.component.html'
})
export class ClientDisComponent implements OnChanges, OnDestroy {
  private readonly formBuilder = inject(FormBuilder);
  private readonly disService = inject(DisService);

  @Input({ required: true }) clientId = '';
  @Input() companyData: ExpedienteCompanyData | null = null;

  dis: DISRecord | null = null;
  loading = false;
  savingDraft = false;
  sending = false;
  toast: LocalToast | null = null;
  private autoSaveSubscription?: Subscription;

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

  readonly contactVisualOptions = ['VLOS', 'EVLOS', 'BVLOS'];
  readonly specialFlightOptions = [
    'Vuelo nocturno',
    'Zona urbana',
    'Vuelo automatico',
    'Demostraciones comerciales',
    'Competencias',
    'UA cautiva',
    'Otro'
  ];

  readonly requestTypeOptions = [
    'Certificacion inicial',
    'Modificacion permiso',
    'Adicion permiso'
  ];

  private readonly possessionOptions = ['Propia', 'Arriendo'];

  readonly sectionMeta: Array<{ key: SectionKey; title: string; subtitle: string }> = [
    { key: 'sectionA', title: 'Seccion A - Detalles del solicitante', subtitle: 'Identificacion general del solicitante y lugares asociados.' },
    { key: 'sectionB', title: 'Seccion B - Personal de gestion', subtitle: 'Equipo responsable para la gestion del proceso.' },
    { key: 'sectionC', title: 'Seccion C - Informacion sobre las operaciones', subtitle: 'Alcance operativo y caracteristicas regulatorias.' },
    { key: 'sectionD', title: 'Seccion D - Sistemas UAS', subtitle: 'Relacion dinamica de aeronaves y su trazabilidad.' },
    { key: 'sectionE', title: 'Seccion E - Equipos tecnologicos asociados', subtitle: 'Relacion dinamica de ETA vinculados a la operacion.' },
    { key: 'sectionF', title: 'Seccion F - Informacion adicional', subtitle: 'Observaciones y reunion de orientacion.' },
    { key: 'sectionG', title: 'Seccion G - Declaracion de veracidad', subtitle: 'Datos del declarante y cierre de la declaracion.' }
  ];

  readonly sectionState: Record<SectionKey, boolean> = {
    sectionA: false,
    sectionB: false,
    sectionC: false,
    sectionD: false,
    sectionE: false,
    sectionF: false,
    sectionG: false
  };

  readonly disForm = this.formBuilder.nonNullable.group({
    sectionA: this.formBuilder.nonNullable.group({
      nombreSolicitanteOrganizacion: ['', Validators.required],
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
      tipoSolicitud: ['Certificacion inicial', Validators.required],
      serviciosComerciales: [false],
      tiposOperacion: this.formBuilder.nonNullable.control<string[]>([]),
      otroTipoOperacion: [''],
      tipoContactoVisual: ['', Validators.required],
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
    })
  });

  constructor() {
    this.resetManagementTeam();
    this.resetUas();
    this.resetEta();
    this.setupLocalDraftPersistence();
  }

  ngOnDestroy(): void {
    this.autoSaveSubscription?.unsubscribe();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['clientId']?.currentValue && changes['clientId'].currentValue !== changes['clientId'].previousValue) {
      this.loadDis();
      return;
    }

    if (changes['companyData']?.currentValue && !this.loading && !this.dis) {
      this.prefillSectionAFromCompanyData();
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

  get statusClasses(): string {
    if (this.dis?.estado === 'enviado') {
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    }

    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  get sectionCompletion(): Record<SectionKey, boolean> {
    const sectionA = this.disForm.controls.sectionA.getRawValue();
    const sectionB = this.disForm.controls.sectionB.getRawValue();
    const sectionC = this.disForm.controls.sectionC.getRawValue();
    const sectionD = this.disForm.controls.sectionD.getRawValue();
    const sectionE = this.disForm.controls.sectionE.getRawValue();
    const sectionF = this.disForm.controls.sectionF.getRawValue();
    const sectionG = this.disForm.controls.sectionG.getRawValue();

    const hasValue = (value: string | null | undefined) => Boolean(String(value ?? '').trim());
    const isMeaningfulRow = (item: Record<string, unknown>, keys: string[]) =>
      keys.some((key) => {
        const value = item[key];
        if (typeof value === 'number') {
          return value > 0;
        }
        return hasValue(String(value ?? ''));
      });

    const hasFilledCollection = (items: Array<Record<string, unknown>>, requiredKeys: string[]) => {
      const meaningfulItems = items.filter((item) => isMeaningfulRow(item, requiredKeys));
      return (
        meaningfulItems.length > 0 &&
        meaningfulItems.every((item) =>
          requiredKeys.every((key) => {
            const value = item[key];
            if (typeof value === 'number') {
              return value > 0;
            }
            return hasValue(String(value ?? ''));
          })
        )
      );
    };

    return {
      sectionA: [
        sectionA.nombreSolicitanteOrganizacion,
        sectionA.nit,
        sectionA.direccionOficinaAdministrativa,
        sectionA.departamento,
        sectionA.ciudad,
        sectionA.lugarInspeccionOperacional,
        sectionA.departamentoInspeccion,
        sectionA.ciudadInspeccion
      ].every((value) => hasValue(value)),
      sectionB:
        sectionB.personalGestion.length > 0 &&
        (sectionB.personalGestion as DISManagementPerson[]).every(
          (person) =>
            hasValue(person.cargo) &&
            hasValue(person.nombre) &&
            hasValue(person.correoElectronico) &&
            hasValue(person.telefono)
        ),
      sectionC:
        sectionC.normativaRAC100 &&
        hasValue(sectionC.tipoSolicitud) &&
        sectionC.tiposOperacion.length > 0 &&
        (!sectionC.tiposOperacion.includes('Otra') || hasValue(sectionC.otroTipoOperacion)) &&
        hasValue(sectionC.tipoContactoVisual) &&
        sectionC.vuelosEspeciales.length > 0 &&
        (!sectionC.vuelosEspeciales.includes('Otro') || hasValue(sectionC.otroVueloEspecial)),
      sectionD: hasFilledCollection(sectionD.uas as Array<Record<string, unknown>>, [
        'marca',
        'modelo',
        'cantidad',
        'pbmo',
        'posesion',
        'tipoOperacion',
        'numeroRegistroRUAS'
      ]),
      sectionE: hasFilledCollection(sectionE.eta as Array<Record<string, unknown>>, [
        'marca',
        'modelo',
        'cantidad',
        'posesion',
        'tipoOperacion',
        'numeroRegistroRETA'
      ]),
      sectionF: hasValue(sectionF.informacionAdicional) && hasValue(sectionF.fechaReunionOrientacion),
      sectionG: [
        sectionG.nombreDeclarante,
        sectionG.cargo,
        sectionG.fecha,
        sectionG.firma
      ].every((value) => hasValue(value))
    };
  }

  toggleSection(section: SectionKey): void {
    this.sectionState[section] = !this.sectionState[section];
  }

  isOperationSelected(option: string): boolean {
    return this.disForm.controls.sectionC.controls.tiposOperacion.value.includes(option);
  }

  isSpecialFlightSelected(option: string): boolean {
    return this.disForm.controls.sectionC.controls.vuelosEspeciales.value.includes(option);
  }

  onToggleOperation(option: string, checked: boolean): void {
    const control = this.disForm.controls.sectionC.controls.tiposOperacion;
    const current = control.value;
    const next = checked ? [...current, option] : current.filter((item) => item !== option);
    control.setValue(next);
  }

  onToggleSpecialFlight(option: string, checked: boolean): void {
    const control = this.disForm.controls.sectionC.controls.vuelosEspeciales;
    const current = control.value;
    const next = checked ? [...current, option] : current.filter((item) => item !== option);
    control.setValue(next);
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

  saveDraft(): void {
    this.persist('borrador');
  }

  submitDis(): void {
    this.persist('enviado');
  }

  private loadDis(): void {
    if (!this.clientId) {
      return;
    }

    this.loading = true;
    this.toast = null;

    this.disService.getDIS(this.clientId).subscribe({
      next: ({ dis }) => {
        this.loading = false;
        this.dis = dis;
        this.patchForm(dis);
        this.restoreLocalDraft();
      },
      error: (error) => {
        this.loading = false;
        this.dis = null;
        this.prefillSectionAFromCompanyData();
        this.restoreLocalDraft();
        this.showToast(error?.error?.message ?? 'No fue posible cargar la DIS.', 'error');
      }
    });
  }

  private persist(status: 'borrador' | 'enviado'): void {
    if (status === 'enviado' && this.disForm.invalid) {
      this.disForm.markAllAsTouched();
      this.showToast('Completa los campos requeridos antes de enviar la DIS.', 'error');
      return;
    }

    if (status === 'borrador') {
      this.savingDraft = true;
    } else {
      this.sending = true;
    }

    const payload = this.buildPayload(status);
    const request$ = this.dis
      ? this.disService.updateDIS(this.dis._id, payload)
      : this.disService.createDIS(payload);

    request$.subscribe({
      next: ({ dis, message }) => {
        this.dis = dis;
        this.patchForm(dis);
        this.clearLocalDraft();
        this.savingDraft = false;
        this.sending = false;
        this.showToast(message ?? 'DIS guardada correctamente.', 'success');
      },
      error: (error) => {
        this.savingDraft = false;
        this.sending = false;
        this.showToast(error?.error?.message ?? 'No fue posible guardar la DIS.', 'error');
      }
    });
  }

  private buildPayload(estado: 'borrador' | 'enviado'): DISPayload {
    const rawValue = this.disForm.getRawValue();
    const filterMeaningfulRows = <T extends Record<string, unknown>>(items: T[], keys: string[]) =>
      items.filter((item) =>
        keys.some((key) => {
          const value = item[key];
          if (typeof value === 'number') {
            return value > 0;
          }
          return Boolean(String(value ?? '').trim());
        })
      );

    return {
      sectionA: rawValue.sectionA,
      sectionB: {
        personalGestion: rawValue.sectionB.personalGestion as DISManagementPerson[]
      },
      sectionC: rawValue.sectionC,
      sectionD: {
        uas: filterMeaningfulRows(rawValue.sectionD.uas as unknown as Record<string, unknown>[], [
          'marca',
          'modelo',
          'cantidad',
          'pbmo',
          'tipoOperacion',
          'numeroRegistroRUAS'
        ]) as unknown as DISUASItem[]
      },
      sectionE: {
        eta: filterMeaningfulRows(rawValue.sectionE.eta as unknown as Record<string, unknown>[], [
          'marca',
          'modelo',
          'cantidad',
          'tipoOperacion',
          'numeroRegistroRETA'
        ]) as unknown as DISETAItem[]
      },
      sectionF: {
        informacionAdicional: rawValue.sectionF.informacionAdicional,
        fechaReunionOrientacion: rawValue.sectionF.fechaReunionOrientacion || null
      },
      sectionG: {
        nombreDeclarante: rawValue.sectionG.nombreDeclarante,
        cargo: rawValue.sectionG.cargo,
        fecha: rawValue.sectionG.fecha || null,
        firma: rawValue.sectionG.firma
      },
      estado
    };
  }

  private patchForm(dis: DISRecord): void {
    this.disForm.patchValue({
      sectionA: {
        ...dis.sectionA
      },
      sectionC: {
        ...dis.sectionC
      },
      sectionF: {
        informacionAdicional: dis.sectionF.informacionAdicional,
        fechaReunionOrientacion: dis.sectionF.fechaReunionOrientacion
          ? new Date(dis.sectionF.fechaReunionOrientacion).toISOString().slice(0, 10)
          : ''
      },
      sectionG: {
        nombreDeclarante: dis.sectionG.nombreDeclarante,
        cargo: dis.sectionG.cargo,
        fecha: dis.sectionG.fecha ? new Date(dis.sectionG.fecha).toISOString().slice(0, 10) : '',
        firma: dis.sectionG.firma
      }
    });

    this.resetManagementTeam(dis.sectionB.personalGestion);
    this.resetUas(dis.sectionD.uas);
    this.resetEta(dis.sectionE.eta);
    this.prefillSectionAFromCompanyData();
  }

  private setupLocalDraftPersistence(): void {
    this.autoSaveSubscription = this.disForm.valueChanges.subscribe(() => {
      this.persistLocalDraft();
    });
  }

  private persistLocalDraft(): void {
    const storageKey = this.getDraftStorageKey();
    if (!storageKey || typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(storageKey, JSON.stringify(this.disForm.getRawValue()));
  }

  private restoreLocalDraft(): void {
    const storageKey = this.getDraftStorageKey();
    if (!storageKey || typeof window === 'undefined') {
      return;
    }

    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return;
    }

    try {
      const draft = JSON.parse(raw) as {
        sectionA?: DISPayload['sectionA'];
        sectionB?: { personalGestion?: DISManagementPerson[] };
        sectionC?: DISPayload['sectionC'];
        sectionD?: { uas?: DISUASItem[] };
        sectionE?: { eta?: DISETAItem[] };
        sectionF?: { informacionAdicional?: string; fechaReunionOrientacion?: string };
        sectionG?: { nombreDeclarante?: string; cargo?: string; fecha?: string; firma?: string };
      };

      this.disForm.patchValue({
        sectionA: draft.sectionA,
        sectionC: draft.sectionC,
        sectionF: draft.sectionF,
        sectionG: draft.sectionG
      });
      this.resetManagementTeam(draft.sectionB?.personalGestion);
      this.resetUas(draft.sectionD?.uas);
      this.resetEta(draft.sectionE?.eta);
      this.prefillSectionAFromCompanyData();
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }

  private clearLocalDraft(): void {
    const storageKey = this.getDraftStorageKey();
    if (!storageKey || typeof window === 'undefined') {
      return;
    }

    window.localStorage.removeItem(storageKey);
  }

  private getDraftStorageKey(): string {
    return this.clientId ? `client-dis-draft-${this.clientId}` : '';
  }

  private resetManagementTeam(items?: DISRecord['sectionB']['personalGestion']): void {
    this.managementTeam.clear();
    const team = items?.length ? items : this.buildDefaultManagementTeam();
    for (const item of team) {
      this.managementTeam.push(
        this.formBuilder.nonNullable.group({
          cargo: [item.cargo, Validators.required],
          nombre: [item.nombre],
          correoElectronico: [item.correoElectronico, Validators.email],
          telefono: [item.telefono]
        })
      );
    }
  }

  private resetUas(items: DISRecord['sectionD']['uas'] = []): void {
    this.uasArray.clear();
    if (!items.length) {
      this.uasArray.push(this.buildUasGroup());
      return;
    }

    for (const item of items) {
      this.uasArray.push(this.buildUasGroup(this.sanitizeUasItem(item)));
    }
  }

  private resetEta(items: DISRecord['sectionE']['eta'] = []): void {
    this.etaArray.clear();
    if (!items.length) {
      this.etaArray.push(this.buildEtaGroup());
      return;
    }

    for (const item of items) {
      this.etaArray.push(this.buildEtaGroup(this.sanitizeEtaItem(item)));
    }
  }

  private buildUasGroup(value?: UasFormValue) {
    return this.formBuilder.nonNullable.group({
      marca: [value?.marca ?? ''],
      modelo: [value?.modelo ?? ''],
      cantidad: [typeof value?.cantidad === 'number' && value.cantidad > 0 ? value.cantidad : ''],
      pbmo: [value?.pbmo ?? ''],
      posesion: [this.possessionOptions.includes(value?.posesion ?? '') ? (value?.posesion ?? '') : ''],
      tipoOperacion: [value?.tipoOperacion ?? ''],
      numeroRegistroRUAS: [value?.numeroRegistroRUAS ?? '']
    });
  }

  private buildEtaGroup(value?: EtaFormValue) {
    return this.formBuilder.nonNullable.group({
      marca: [value?.marca ?? ''],
      modelo: [value?.modelo ?? ''],
      cantidad: [typeof value?.cantidad === 'number' && value.cantidad > 0 ? value.cantidad : ''],
      posesion: [this.possessionOptions.includes(value?.posesion ?? '') ? (value?.posesion ?? '') : ''],
      tipoOperacion: [value?.tipoOperacion ?? ''],
      numeroRegistroRETA: [value?.numeroRegistroRETA ?? '']
    });
  }

  private sanitizeUasItem(item?: Partial<DISRecord['sectionD']['uas'][number]>): UasFormValue {
    return {
      marca: item?.marca ?? '',
      modelo: item?.modelo ?? '',
      cantidad: typeof item?.cantidad === 'number' && item.cantidad > 0 ? item.cantidad : '',
      pbmo: item?.pbmo ?? '',
      posesion: this.possessionOptions.includes(item?.posesion ?? '') ? (item?.posesion ?? '') : '',
      tipoOperacion: item?.tipoOperacion ?? '',
      numeroRegistroRUAS: item?.numeroRegistroRUAS ?? ''
    };
  }

  private sanitizeEtaItem(item?: Partial<DISRecord['sectionE']['eta'][number]>): EtaFormValue {
    return {
      marca: item?.marca ?? '',
      modelo: item?.modelo ?? '',
      cantidad: typeof item?.cantidad === 'number' && item.cantidad > 0 ? item.cantidad : '',
      posesion: this.possessionOptions.includes(item?.posesion ?? '') ? (item?.posesion ?? '') : '',
      tipoOperacion: item?.tipoOperacion ?? '',
      numeroRegistroRETA: item?.numeroRegistroRETA ?? ''
    };
  }

  private prefillSectionAFromCompanyData(): void {
    const companyData = this.companyData;
    if (!companyData) {
      return;
    }

    const controls = this.disForm.controls.sectionA.controls;
    if (!controls.nombreSolicitanteOrganizacion.value) {
      controls.nombreSolicitanteOrganizacion.setValue(companyData.razonSocial ?? '');
    }
    if (!controls.nit.value) {
      controls.nit.setValue(companyData.nit ?? '');
    }
    if (!controls.direccionOficinaAdministrativa.value) {
      controls.direccionOficinaAdministrativa.setValue(companyData.direccion ?? '');
    }
  }

  private buildDefaultManagementTeam() {
    return [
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
  }

  private showToast(message: string, tone: ToastTone): void {
    this.toast = { message, tone };
  }
}
