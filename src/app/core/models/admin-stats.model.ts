export interface AdminStatsOverview {
  ok: boolean;
  kpis: {
    totalClientes: number;
    clientesActivados: number;
    clientesNoActivados: number;
    totalCodigos: number;
    codigosActivos: number;
    codigosUsados: number;
    codigosRevocados: number;
    tasaActivacionPct: number;
    tasaUsoCodigoPct: number;
  };
  charts: {
    codigosPorEstado: { active: number; used: number; revoked: number };
    clientesPorEstado: { activated: number; notActivated: number };
    codigosUltimos7Dias: Array<{ date: string; created: number; used: number }>;
    activacionesUltimos6Meses: Array<{ month: string; activated: number }>;
  };
  lastUpdates: {
    lastClientCreatedAt: string | null;
    lastCodeCreatedAt: string | null;
    lastCodeUsedAt: string | null;
    lastClient?: { name: string; email: string; createdAt: string } | null;
    lastCodeCreated?: { code: string; clientName: string | null; clientEmail: string | null; createdAt: string } | null;
    lastCodeUsed?: { code: string; clientName: string | null; clientEmail: string | null; usedAt: string } | null;
  };
}
