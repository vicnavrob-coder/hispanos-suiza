/**
 * Avance gratuito de la revisión: QUÉ se ha encontrado (en genérico), sin importes por punto,
 * sin explicación ni base legal. El detalle y la carta en alemán son de pago.
 */
import type { Resultado, Hallazgo } from "./schema";

export interface AvisoAvance {
  tipo: "debe" | "pendiente" | "revisar";
  etiqueta: string;
}

/** Nombre genérico de cada tipo de hallazgo (por el prefijo de su id). */
const ETIQUETAS: [prefijo: string, etiqueta: string][] = [
  ["aritmetica", "Una nómina cuyas cuentas no cuadran"],
  ["cotiz-taggeld", "Cotizaciones descontadas sobre la indemnización diaria (Taggeld)"],
  ["cotiz", "Cotizaciones sociales mal calculadas"],
  ["desc", "Descuentos en nómina que la empresa tendría que justificar"],
  ["tarifa", "El cálculo de tu indemnización diaria"],
  ["dias-sinfechas", "Días de baja que no cuadran con los certificados"],
  ["dias", "Días de baja sin pagar"],
  ["pend", "Días de baja que todavía te tienen que pagar"],
  ["sincert", "Días pagados sin certificado médico"],
  ["dia-accidente", "Horas trabajadas el día del accidente"],
  ["dias-espera", "Los días de espera después del accidente"],
  ["dato-inicio", "Datos mal declarados al seguro"],
  ["secuelas", "Posibles secuelas del accidente"],
  ["banco", "Diferencias entre lo que llegó al banco y tus nóminas"],
  ["qst", "Tu impuesto en la fuente (Quellensteuer)"],
];

function etiqueta(h: Hallazgo): string {
  // El prefijo más largo gana (p. ej. "dias-espera" antes que "dias")
  const encontrados = ETIQUETAS.filter(([p]) => h.id === p || h.id.startsWith(`${p}-`)).sort((a, b) => b[0].length - a[0].length);
  return encontrados[0]?.[1] ?? "Un punto de tus nóminas o pagos";
}

export function avanceGratis(r: Resultado): AvisoAvance[] {
  const vistos = new Set<string>();
  const avisos: AvisoAvance[] = [];
  for (const h of r.hallazgos) {
    if (h.tipo === "ok" || h.informativo) continue;
    const a: AvisoAvance = { tipo: h.tipo, etiqueta: etiqueta(h) };
    const clave = `${a.tipo}|${a.etiqueta}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    avisos.push(a);
  }
  const orden = { debe: 0, pendiente: 1, revisar: 2 } as const;
  return avisos.sort((a, b) => orden[a.tipo] - orden[b.tipo]);
}
