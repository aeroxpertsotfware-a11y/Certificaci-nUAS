import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  CertificationExpediente,
  ExpedientesService,
  ExpedienteDocumentoStatus,
  ExpedienteDocumentoTipo
} from './expedientes.service';

interface AerobotDocumentInfo {
  key: ExpedienteDocumentoTipo;
  label: string;
  status: ExpedienteDocumentoStatus;
}

interface DocumentKnowledge {
  label: string;
  aliases: string[];
  description: string;
  purpose: string;
  recommendation: string;
}

interface GlossaryKnowledge {
  aliases: string[];
  title: string;
  description: string;
  purpose: string;
  relatedDocument?: ExpedienteDocumentoTipo;
}

@Injectable({ providedIn: 'root' })
export class AerobotService {
  private readonly expedientesService = inject(ExpedientesService);

  private readonly documentLabels: Record<ExpedienteDocumentoTipo, string> = {
    camaraComercio: 'Certificado Camara de Comercio',
    ruas: 'Registro UAS (RUAS)',
    reta: 'Registro ETA (RETA)',
    hojaVidaJefePilotos: 'Hoja de Vida Jefe de Pilotos',
    hojaVidaGerenteSeguridad: 'Hoja de Vida Gerente de Seguridad Operacional'
  };

  private readonly documentKnowledge: Record<ExpedienteDocumentoTipo, DocumentKnowledge> = {
    camaraComercio: {
      label: 'Certificado Camara de Comercio',
      aliases: ['camara de comercio', 'certificado camara', 'camara comercio'],
      description: 'Es el certificado que demuestra la existencia legal de la empresa, su representacion y su actividad economica.',
      purpose: 'Se usa para validar que la empresa este formalmente constituida y que su objeto o actividad sea coherente con la operacion UAS.',
      recommendation: 'Sube la version mas reciente y verifica que incluya la informacion mercantil vigente y, si aplica, el codigo CIIU.'
    },
    ruas: {
      label: 'Registro UAS (RUAS)',
      aliases: ['ruas', 'registro uas'],
      description: 'Corresponde al registro del sistema UAS que se declara dentro del proceso.',
      purpose: 'Sirve para identificar y trazar cada UAS vinculado a la operacion.',
      recommendation: 'Si ya tienes el registro, carga el soporte oficial. Si sigue en tramite, adjunta la evidencia o solicitud correspondiente.'
    },
    reta: {
      label: 'Registro ETA (RETA)',
      aliases: ['reta', 'eta', 'registro eta'],
      description: 'Es el soporte de registro asociado a los ETA declarados dentro del proceso.',
      purpose: 'Permite identificar y relacionar los equipos tecnologicos asociados con la operacion que se esta certificando.',
      recommendation: 'Carga el soporte oficial del RETA o la evidencia del tramite si todavia esta en proceso.'
    },
    hojaVidaJefePilotos: {
      label: 'Hoja de Vida Jefe de Pilotos',
      aliases: ['jefe de pilotos', 'hoja de vida jefe de pilotos', 'pilotos'],
      description: 'Es la hoja de vida con soportes del responsable tecnico o jefe de pilotos del operador.',
      purpose: 'Se revisa para validar experiencia, competencias, licencias o soportes del perfil exigido para la operacion.',
      recommendation: 'Adjunta un PDF ordenado con experiencia, certificaciones, cursos y soportes requeridos por el proceso.'
    },
    hojaVidaGerenteSeguridad: {
      label: 'Hoja de Vida Gerente de Seguridad Operacional',
      aliases: ['gerente de seguridad', 'seguridad operacional', 'hoja de vida gerente'],
      description: 'Es la hoja de vida del responsable del sistema de seguridad operacional o del rol equivalente.',
      purpose: 'Se utiliza para comprobar que el expediente cuenta con una persona idonea para liderar la seguridad operacional.',
      recommendation: 'Carga los soportes del perfil, experiencia y formacion del responsable de seguridad operacional en un solo PDF.'
    }
  };

  private readonly glossaryKnowledge: GlossaryKnowledge[] = [
    {
      aliases: ['eta', 'equipos tecnologicos asociados', 'equipo tecnologico asociado'],
      title: 'ETA',
      description: 'ETA significa Equipos Tecnologicos Asociados. En la estructura del proceso DIS se manejan aparte de los sistemas UAS.',
      purpose: 'Se usan para declarar los equipos asociados a la operacion, por ejemplo componentes o equipos tecnologicos vinculados al servicio que no son el UAS principal.',
      relatedDocument: 'reta'
    },
    {
      aliases: ['reta', 'registro eta', 'registro reta'],
      title: 'RETA',
      description: 'RETA es el registro asociado a los ETA que se reportan en la declaracion y en el expediente.',
      purpose: 'Sirve para identificar formalmente cada ETA vinculado a la operacion y relacionarlo con el proceso documental.',
      relatedDocument: 'reta'
    },
    {
      aliases: ['ruas', 'registro uas'],
      title: 'RUAS',
      description: 'RUAS es el registro del sistema UAS declarado para la operacion.',
      purpose: 'Sirve para identificar cada sistema UAS reportado en la seccion de aeronaves o sistemas UAS del proceso.',
      relatedDocument: 'ruas'
    }
  ];

  sendMessage(text: string): Observable<{ reply: string }> {
    const normalized = this.normalize(text);

    if (this.isGreeting(normalized)) {
      return of({
        reply: 'Hola, soy AeroBot. Puedo orientarte con documentos, observaciones, estado del expediente y siguiente paso recomendado.'
      });
    }

    return this.expedientesService.getExpediente().pipe(
      map((response) => ({
        reply: this.buildContextualReply(normalized, response.expediente)
      })),
      catchError(() =>
        of({
          reply: this.buildFallbackReply(normalized)
        })
      )
    );
  }

  private buildContextualReply(normalized: string, expediente: CertificationExpediente): string {
    const documents = this.getDocumentInfo(expediente);
    const pending = documents.filter((item) => item.status === 'pendiente');
    const inReview = documents.filter((item) => item.status === 'cargado');
    const approved = documents.filter((item) => item.status === 'aprobado');
    const rejected = documents.filter((item) => item.status === 'rechazado');
    const uploaded = documents.filter((item) => item.status !== 'pendiente');
    const estado = expediente.estadoProcesoLabel || this.mapProcessLabel(expediente.estadoProceso);
    const requestedDocument = this.findRequestedDocument(normalized);
    const glossaryTerm = this.findGlossaryTerm(normalized);

    if (glossaryTerm) {
      const relatedStatus = glossaryTerm.relatedDocument
        ? documents.find((item) => item.key === glossaryTerm.relatedDocument)?.status ?? 'pendiente'
        : null;
      const statusMessage = relatedStatus
        ? ` En tu expediente, el documento relacionado aparece como ${this.statusLabel(relatedStatus)}.`
        : '';
      return `${glossaryTerm.title}: ${glossaryTerm.description} ${glossaryTerm.purpose}.${statusMessage}`;
    }

    if (requestedDocument) {
      const info = this.documentKnowledge[requestedDocument];
      const status = documents.find((item) => item.key === requestedDocument)?.status ?? 'pendiente';
      return `${info.label}: ${info.description} ${info.purpose} En tu expediente aparece como ${this.statusLabel(status)}. Recomendacion: ${info.recommendation}`;
    }

    if (this.isPendingDocumentsQuestion(normalized)) {
      if (!pending.length) {
        return 'No tienes documentos pendientes por cargar en este momento. Todo el paquete documental ya tiene movimiento dentro del expediente.';
      }

      return `Tienes ${pending.length} documento(s) pendiente(s): ${pending.map((item) => item.label).join(', ')}. Te recomiendo cargar primero ${pending[0].label}.`;
    }

    if (this.isRequiredDocumentsQuestion(normalized)) {
      return `Estos son los documentos base del expediente: ${documents.map((item) => item.label).join(', ')}. Actualmente ya tienes ${uploaded.length} con movimiento y ${pending.length} pendiente(s).`;
    }

    if (this.isUploadedDocumentsQuestion(normalized)) {
      if (!uploaded.length) {
        return 'Aun no veo documentos cargados en tu expediente. Puedes comenzar subiendo el primer requisito desde la seccion Documentos.';
      }

      return `Ya tienes ${uploaded.length} documento(s) con movimiento: ${uploaded.map((item) => `${item.label} (${this.statusLabel(item.status)})`).join(', ')}.`;
    }

    if (this.isObservationQuestion(normalized)) {
      if (!rejected.length) {
        return 'No encuentro observaciones activas en este momento. Tu expediente no tiene documentos rechazados por ahora.';
      }

      return `Tienes ${rejected.length} documento(s) con observaciones: ${rejected.map((item) => item.label).join(', ')}. Lo mas importante es corregir y volver a subir ${rejected[0].label}.`;
    }

    if (this.isApprovedQuestion(normalized)) {
      if (!approved.length) {
        return 'Todavia no tienes documentos aprobados por revision. Por ahora el avance depende de seguir cargando y esperar validacion.';
      }

      return `Tienes ${approved.length} documento(s) aprobado(s): ${approved.map((item) => item.label).join(', ')}.`;
    }

    if (this.isProgressQuestion(normalized)) {
      return `Tu progreso documental actual es ${expediente.metrics.progress}%. Tienes ${approved.length} aprobado(s), ${inReview.length} en revision y ${pending.length} pendiente(s). Estado general: ${estado}.`;
    }

    if (this.isProcessStatusQuestion(normalized)) {
      return `El estado actual de tu expediente es ${estado}. Llevas ${expediente.metrics.uploadedCount}/${expediente.metrics.totalDocuments} documentos con movimiento y un progreso aproximado de ${expediente.metrics.progress}%.`;
    }

    if (this.isNextStepQuestion(normalized)) {
      if (rejected.length) {
        return `Tu siguiente paso recomendado es atender la observacion del documento ${rejected[0].label} y volver a cargarlo corregido.`;
      }

      if (pending.length) {
        return `Tu siguiente paso recomendado es cargar ${pending[0].label}. Despues de eso podras seguir avanzando con la revision del expediente.`;
      }

      if (inReview.length) {
        return `Ahora mismo tienes ${inReview.length} documento(s) en revision: ${inReview.map((item) => item.label).join(', ')}. El siguiente paso es esperar validacion o responder observaciones si aparecen.`;
      }

      return 'Tu expediente ya tiene todos los documentos con movimiento. El siguiente paso es seguir el estado de revision y atender cualquier novedad que publique el equipo.';
    }

    if (normalized.includes('document')) {
      if (pending.length) {
        return `Puedo ayudarte con el orden de carga. Ahora mismo te faltan: ${pending.map((item) => item.label).join(', ')}. Empieza por ${pending[0].label}.`;
      }

      return 'Puedo ayudarte a revisar el estado de tus documentos, los pendientes, los aprobados y el siguiente paso recomendado.';
    }

    if (normalized.includes('soporte') || normalized.includes('ayuda')) {
      return 'Puedo orientarte con documentos pendientes, estado del expediente, observaciones y siguiente paso. Si necesitas algo puntual, preguntame por ejemplo: "que documentos tengo pendientes".';
    }

    return `Con base en tu expediente actual, llevas ${expediente.metrics.uploadedCount}/${expediente.metrics.totalDocuments} documentos con movimiento y tu estado es ${estado}. Si quieres, puedo decirte que documentos te faltan, cuales estan en revision o cual deberia ser tu siguiente paso.`;
  }

  private buildFallbackReply(normalized: string): string {
    if (normalized.includes('document')) {
      return 'Puedo ayudarte con una guia general de documentos requeridos, pendientes y orden de carga dentro del proceso.';
    }

    if (normalized.includes('estado') || normalized.includes('proceso')) {
      return 'Te ayudo a entender el estado general, el progreso y los siguientes pasos para continuar con tu certificacion.';
    }

    if (normalized.includes('soporte') || normalized.includes('ayuda')) {
      return 'Claro. Puedo orientarte y, si lo necesitas, te indico como escalar el caso al equipo de soporte.';
    }

    return 'Entendido. Puedo ayudarte mejor si me preguntas por documentos pendientes, estado del proceso, observaciones o siguiente paso.';
  }

  private getDocumentInfo(expediente: CertificationExpediente): AerobotDocumentInfo[] {
    return (Object.keys(this.documentLabels) as ExpedienteDocumentoTipo[]).map((key) => ({
      key,
      label: this.documentLabels[key],
      status: expediente.documentos?.[key]?.status ?? 'pendiente'
    }));
  }

  private statusLabel(status: ExpedienteDocumentoStatus): string {
    if (status === 'aprobado') {
      return 'aprobado';
    }

    if (status === 'cargado') {
      return 'en revision';
    }

    if (status === 'rechazado') {
      return 'con observacion';
    }

    return 'pendiente';
  }

  private findRequestedDocument(normalized: string): ExpedienteDocumentoTipo | null {
    const entries = Object.entries(this.documentKnowledge) as Array<[ExpedienteDocumentoTipo, DocumentKnowledge]>;
    const match = entries.find(([, info]) => info.aliases.some((alias) => normalized.includes(alias)));
    return match?.[0] ?? null;
  }

  private findGlossaryTerm(normalized: string): GlossaryKnowledge | null {
    return this.glossaryKnowledge.find((item) => item.aliases.some((alias) => normalized.includes(alias))) ?? null;
  }

  private mapProcessLabel(status?: string): string {
    if (status === 'aprobado') {
      return 'Aprobado';
    }

    if (status === 'en_revision') {
      return 'En revision';
    }

    if (status === 'rechazado') {
      return 'Requiere ajustes';
    }

    return 'Pendiente';
  }

  private normalize(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private isGreeting(normalized: string): boolean {
    return normalized.includes('hola') || normalized.includes('buenas');
  }

  private isPendingDocumentsQuestion(normalized: string): boolean {
    return normalized.includes('pendiente') || normalized.includes('faltan') || normalized.includes('falta');
  }

  private isRequiredDocumentsQuestion(normalized: string): boolean {
    return normalized.includes('requerido') || normalized.includes('requisito') || normalized.includes('necesito subir');
  }

  private isUploadedDocumentsQuestion(normalized: string): boolean {
    return normalized.includes('carg') || normalized.includes('subi') || normalized.includes('subido');
  }

  private isObservationQuestion(normalized: string): boolean {
    return normalized.includes('observacion') || normalized.includes('rechaz');
  }

  private isApprovedQuestion(normalized: string): boolean {
    return normalized.includes('aprobado') || normalized.includes('aprobada');
  }

  private isProgressQuestion(normalized: string): boolean {
    return normalized.includes('porcentaje') || normalized.includes('avance') || normalized.includes('cuanto llevo');
  }

  private isProcessStatusQuestion(normalized: string): boolean {
    return normalized.includes('estado') || normalized.includes('progreso') || normalized.includes('proceso');
  }

  private isNextStepQuestion(normalized: string): boolean {
    return normalized.includes('siguiente') || normalized.includes('que sigue') || normalized.includes('que hago') || normalized.includes('proximo paso');
  }
}
