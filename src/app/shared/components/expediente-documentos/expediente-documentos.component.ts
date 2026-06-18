import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ExpedienteDocumento,
  ExpedienteDocumentoEstado,
  ExpedienteDocumentoTipo,
  ExpedienteDocumentosService
} from '../../../core/services/expediente-documentos.service';

@Component({
  selector: 'app-expediente-documentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './expediente-documentos.component.html'
})
export class ExpedienteDocumentosComponent implements OnChanges {
  private readonly expedienteDocumentosService = inject(ExpedienteDocumentosService);

  @Input({ required: true }) clienteId = '';
  @Input() refreshToken = 0;

  documentos: ExpedienteDocumento[] = [];
  loading = false;
  error = '';
  uploadModalOpen = false;
  editModalOpen = false;
  viewerModalOpen = false;
  deleteModalOpen = false;
  uploading = false;
  saving = false;
  deletingDocumentId = '';
  selectedFile: File | null = null;
  selectedTipo: ExpedienteDocumentoTipo | '' = '';
  selectedUploadEstado: 'APROBADO' | 'RECHAZADO' = 'APROBADO';
  selectedObservacion = '';
  selectedDocumento: ExpedienteDocumento | null = null;
  editEstado: ExpedienteDocumentoEstado = 'CARGADO';
  editObservacion = '';
  viewerUrl = '';
  viewerMimeType = '';
  viewerTitle = '';

  readonly tipoOptions: { value: ExpedienteDocumentoTipo; label: string }[] = [
    { value: 'DIS', label: 'DIS' },
    { value: 'MANUAL_SMS', label: 'Manual SMS' },
    { value: 'MANUAL_OPERACIONES', label: 'Manual Operaciones' },
    { value: 'MCM', label: 'MCM' },
    { value: 'MMP', label: 'MMP' },
    { value: 'OTRO', label: 'Otro' }
  ];

  readonly estadoOptions: ExpedienteDocumentoEstado[] = ['CARGADO', 'GENERADO', 'APROBADO', 'RECHAZADO'];

  ngOnChanges(changes: SimpleChanges): void {
    if (
      (changes['clienteId']?.currentValue && changes['clienteId'].currentValue !== changes['clienteId'].previousValue) ||
      changes['refreshToken']
    ) {
      this.loadDocumentos();
    }
  }

  loadDocumentos(): void {
    if (!this.clienteId) {
      return;
    }

    this.loading = true;
    this.error = '';

    this.expedienteDocumentosService.listar(this.clienteId).subscribe({
      next: ({ documentos }) => {
        this.documentos = documentos;
        this.loading = false;
      },
      error: (error) => {
        this.error = error?.error?.message ?? 'No fue posible cargar el repositorio documental.';
        this.loading = false;
      }
    });
  }

  openUploadModal(): void {
    this.selectedTipo = '';
    this.selectedUploadEstado = 'APROBADO';
    this.selectedObservacion = '';
    this.selectedFile = null;
    this.uploadModalOpen = true;
  }

  closeUploadModal(): void {
    this.uploadModalOpen = false;
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  submitUpload(): void {
    if (!this.clienteId || !this.selectedTipo || !this.selectedFile) {
      return;
    }

    if (this.selectedUploadEstado === 'RECHAZADO' && !this.selectedObservacion.trim()) {
      this.error = 'Debes registrar una observacion cuando el documento no esta aprobado.';
      return;
    }

    this.uploading = true;
    this.error = '';

    this.expedienteDocumentosService
      .subir(
        this.clienteId,
        this.selectedFile,
        this.selectedTipo,
        this.selectedUploadEstado,
        this.selectedObservacion
      )
      .subscribe({
        next: ({ documento }) => {
          this.documentos = [documento, ...this.documentos];
          this.uploading = false;
          this.closeUploadModal();
        },
        error: (error) => {
          this.error = error?.error?.message ?? 'No fue posible subir el documento.';
          this.uploading = false;
        }
      });
  }

  openEditModal(documento: ExpedienteDocumento): void {
    this.selectedDocumento = documento;
    this.editEstado = documento.estado;
    this.editObservacion = documento.observacion;
    this.editModalOpen = true;
  }

  closeEditModal(): void {
    this.editModalOpen = false;
    this.selectedDocumento = null;
    this.editObservacion = '';
  }

  saveEdit(): void {
    if (!this.selectedDocumento) {
      return;
    }

    this.saving = true;
    this.expedienteDocumentosService
      .actualizar(this.selectedDocumento._id, {
        estado: this.editEstado,
        observacion: this.editObservacion
      })
      .subscribe({
        next: ({ documento }) => {
          this.documentos = this.documentos.map((item) =>
            item._id === documento._id ? documento : item
          );
          this.saving = false;
          this.closeEditModal();
        },
        error: (error) => {
          this.error = error?.error?.message ?? 'No fue posible actualizar el documento.';
          this.saving = false;
        }
      });
  }

  openDownload(documento: ExpedienteDocumento, view = false): void {
    this.expedienteDocumentosService.descargar(documento._id).subscribe({
      next: async ({ url, mimeType, filename }) => {
        if (view && this.isViewable(mimeType)) {
          this.viewerUrl = url;
          this.viewerMimeType = mimeType;
          this.viewerTitle = documento.nombreOriginal;
          this.viewerModalOpen = true;
          return;
        }

        try {
          const response = await fetch(url);
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = objectUrl;
          link.download = filename || documento.nombreOriginal;
          link.click();
          URL.revokeObjectURL(objectUrl);
        } catch {
          window.open(url, '_blank', 'noopener');
        }
      },
      error: (error) => {
        this.error = error?.error?.message ?? 'No fue posible abrir el documento.';
      }
    });
  }

  closeViewer(): void {
    this.viewerModalOpen = false;
    this.viewerUrl = '';
    this.viewerMimeType = '';
    this.viewerTitle = '';
  }

  estadoClasses(estado: ExpedienteDocumentoEstado): string {
    if (estado === 'CARGADO') {
      return 'bg-blue-50 text-blue-700';
    }
    if (estado === 'GENERADO') {
      return 'bg-fuchsia-50 text-fuchsia-700';
    }
    if (estado === 'APROBADO') {
      return 'bg-emerald-50 text-emerald-700';
    }
    return 'bg-rose-50 text-rose-700';
  }

  tipoClasses(tipo: ExpedienteDocumentoTipo): string {
    if (tipo === 'DIS') {
      return 'bg-slate-900 text-white';
    }
    if (tipo.includes('MANUAL')) {
      return 'bg-indigo-50 text-indigo-700';
    }
    if (tipo === 'OTRO') {
      return 'bg-slate-100 text-slate-700';
    }
    return 'bg-cyan-50 text-cyan-700';
  }

  isViewable(mimeType: string): boolean {
    return mimeType === 'application/pdf' || mimeType.startsWith('image/');
  }

  openDeleteModal(documento: ExpedienteDocumento): void {
    this.selectedDocumento = documento;
    this.deleteModalOpen = true;
  }

  closeDeleteModal(): void {
    this.deleteModalOpen = false;
    if (!this.editModalOpen) {
      this.selectedDocumento = null;
    }
  }

  deleteDocumento(): void {
    if (!this.selectedDocumento) {
      return;
    }

    const documentoId = this.selectedDocumento._id;
    this.deletingDocumentId = documentoId;
    this.expedienteDocumentosService.eliminar(documentoId).subscribe({
      next: () => {
        this.documentos = this.documentos.filter((item) => item._id !== documentoId);
        this.deletingDocumentId = '';
        this.closeDeleteModal();
      },
      error: (error) => {
        this.error = error?.error?.message ?? 'No fue posible eliminar el documento.';
        this.deletingDocumentId = '';
      }
    });
  }

  get uploadRequiresObservation(): boolean {
    return this.selectedUploadEstado === 'RECHAZADO';
  }
}
