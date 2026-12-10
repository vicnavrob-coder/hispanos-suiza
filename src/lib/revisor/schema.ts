import { z } from "zod";

/** Fechas siempre en ISO (YYYY-MM-DD). Importes en CHF con signo: positivo = a favor del trabajador. */
const Fecha = z.string().describe("Fecha ISO YYYY-MM-DD");

export const Contrato = z.object({
  empleador: z.string(),
  trabajador: z.string(),
  fechaInicio: Fecha,
  fechaFin: Fecha.nullable().describe("Fin pactado; null si es indefinido"),
  temporal: z.boolean(),
  duracionMaximaMeses: z.number().nullable().describe("Ej. 3 para 'máximo 3 meses'; null si no aplica"),
  sector: z.string().nullable().describe("Ej. construcción (LMV/GAV Bauhauptgewerbe)"),
  salarioHoraBase: z.number().nullable(),
  salarioMensual: z.number().nullable(),
  porcentajeVacaciones: z.number().nullable().describe("Suplemento de vacaciones en %, ej. 10.64"),
  porcentajeFestivos: z.number().nullable(),
  porcentaje13a: z.number().nullable().describe("Paga 13.ª en %, ej. 8.3"),
  horasSemanales: z.number().nullable(),
  cotizaciones: z
    .array(z.object({ nombre: z.string(), porcentaje: z.number() }))
    .describe("Descuentos sociales del contrato: AHV, ALV, NBU, KTG, BVG, FAR, Vollzug..."),
});
export type Contrato = z.infer<typeof Contrato>;

export const TipoLinea = z.enum([
  "salario", // horas trabajadas, salario mensual
  "plus", // suplementos, dietas, horas extra
  "vacaciones", // pago de vacaciones
  "13a",
  "taggeld", // indemnización diaria por accidente/enfermedad (Suva, KTG)
  "cotizacion", // AHV, ALV, NBU, KTG, BVG...
  "impuesto", // Quellensteuer
  "retencion", // parte retenida (vacaciones guardadas, etc.)
  "anticipo", // pagos à Konto ya hechos
  "otro_descuento",
  "otro",
]);

export const LineaNomina = z.object({
  concepto: z.string().describe("Texto tal cual aparece en la nómina"),
  tipo: TipoLinea,
  cantidad: z.number().nullable().describe("Horas o días"),
  tasa: z.number().nullable().describe("CHF por hora/día o % si es un descuento"),
  importe: z.number().describe("Con signo: + cobra, - descuenta"),
  desde: Fecha.nullable(),
  hasta: Fecha.nullable(),
});

export const Nomina = z.object({
  mes: z.number().int().min(1).max(12),
  anio: z.number().int(),
  fechaEmision: Fecha.nullable(),
  lineas: z.array(LineaNomina),
  bruto: z.number(),
  neto: z.number().describe("Importe final pagado/transferido según la nómina"),
  tasaImpuestoFuente: z.number().nullable().describe("% Quellensteuer aplicado"),
  cantonImpuesto: z.string().nullable(),
});
export type Nomina = z.infer<typeof Nomina>;

export const Certificado = z.object({
  desde: Fecha,
  hasta: Fecha,
  porcentajeIncapacidad: z.number().describe("100 = baja total, 50 = media..."),
  medico: z.string().nullable(),
  motivo: z.enum(["accidente", "enfermedad", "desconocido"]),
});
export type Certificado = z.infer<typeof Certificado>;

export const Accidente = z.object({
  fecha: Fecha,
  aseguradora: z.string().describe("Suva, AXA, Allianz..."),
  numeroSiniestro: z.string().nullable(),
  fechaInicioDeclarada: Fecha.nullable().describe("Fecha de inicio de trabajo que pone la declaración"),
  horasSemanalesDeclaradas: z.number().nullable(),
  salarioHoraDeclarado: z.number().nullable(),
  incluye13aDeclarado: z.boolean().nullable(),
  tipoContratoDeclarado: z.string().nullable(),
  horaAccidente: z.string().nullable().describe("HH:MM si consta"),
});
export type Accidente = z.infer<typeof Accidente>;

export const Pago = z.object({
  fecha: Fecha.describe("Fecha de abono en la cuenta"),
  importe: z.number().describe("Importe recibido (positivo)"),
  ordenante: z.string().nullable().describe("Quién envía el dinero: empresa, Suva, seguro..."),
  concepto: z.string().nullable().describe("Texto del movimiento, ej. 'Lohn Oktober', 'Akonto'"),
});
export type Pago = z.infer<typeof Pago>;

export const Expediente = z.object({
  contrato: Contrato.nullable(),
  nominas: z.array(Nomina),
  certificados: z.array(Certificado),
  accidente: Accidente.nullable(),
  /** Ingresos reales en el banco (de la empresa o del seguro). */
  pagos: z.array(Pago).default([]),
  /** Fecha de referencia para "lo que ya debería estar pagado". */
  hoy: Fecha,
});
export type Expediente = z.infer<typeof Expediente>;

/** Lo que devuelve el extractor por cada documento. */
export const DocumentoExtraido = z.object({
  tipoDocumento: z.enum(["contrato", "nomina", "certificado", "declaracion_accidente", "extracto_bancario", "otro"]),
  resumen: z.string().describe("Una frase en español de qué es el documento"),
  contrato: Contrato.nullable(),
  nomina: Nomina.nullable(),
  certificados: z.array(Certificado).describe("Un documento puede tener varios periodos"),
  accidente: Accidente.nullable(),
  pagos: z.array(Pago).describe("Solo en extractos/justificantes bancarios: ingresos de la empresa o de seguros"),
  dudas: z.array(z.string()).describe("Datos ilegibles o ambiguos"),
});
export type DocumentoExtraido = z.infer<typeof DocumentoExtraido>;

export type Confianza = "alta" | "media" | "baja";
export type TipoHallazgo = "debe" | "pendiente" | "revisar" | "ok";

export interface Hallazgo {
  id: string;
  tipo: TipoHallazgo; // debe: reclamable · pendiente: llegará solo · revisar: preguntar/comprobar · ok
  titulo: string;
  explicacion: string;
  importeBruto: number | null;
  importeNeto: number | null;
  baseLegal: string[];
  confianza: Confianza;
  aQuien: "empresa" | "aseguradora" | "hacienda" | "sindicato" | null;
  accion: string | null;
  /** Solo información (no es un problema de sus nóminas): no cuenta en el resumen gratis ni para pedir el pago. */
  informativo?: boolean;
}

export interface Resultado {
  hallazgos: Hallazgo[];
  totales: {
    cobradoNeto: number;
    pendienteNeto: number; // llega solo
    reclamableNeto: number; // tipo "debe"
    reclamableBruto: number;
  };
  banco: { recibido: number; segunNominas: number; diferencia: number; desde: string; hasta: string; ultimoPago: string | null } | null;
  tarifa: {
    pagada: number | null;
    hipotesis: { nombre: string; tarifa: number; coincide: boolean }[];
  } | null;
}
