/**
 * Carta de reclamación en alemán (oficial) + traducción al español.
 * Claude solo redacta: los importes salen de los hallazgos y se comprueban después con código.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Expediente, Hallazgo, Resultado } from "./schema";
import { MODELO } from "./extraer";

export const Carta = z.object({
  destinatario: z.string().describe("Empresa o aseguradora a la que va dirigida"),
  asunto: z.string().describe("Betreff en alemán"),
  cartaDe: z.string().describe("Carta completa en alemán formal, en Markdown"),
  cartaEs: z.string().describe("Traducción fiel al español, en Markdown"),
});
export type Carta = z.infer<typeof Carta>;

export interface DatosRemitente {
  nombre: string;
  direccion: string;
  email?: string;
  telefono?: string;
  lugar: string; // para «Ort, Datum»
  fecha: string; // ISO
  plazo: string; // ISO: fecha límite de respuesta/pago
  afiliacionSindicato?: string; // ej. «Unia Luzern, Mitglieder-Nr. ...»
}

const SISTEMA = `Redactas cartas de reclamación laboral en Suiza, en alemán formal (Schweizer Hochdeutsch, ss en vez de ß).
Recibes los hallazgos de una revisión hecha con código. Reglas:
- Usa SOLO los importes, fechas y artículos que vienen en los hallazgos. No calcules ni redondees cifras nuevas,
  no añadas artículos de ley que no estén en la lista.
- Hallazgos "debe": se exige el pago, con su importe y base legal.
- Hallazgos "pendiente": se pide confirmar que irán en la próxima nómina.
- Hallazgos "revisar" dirigidos a la empresa: se formulan como preguntas o peticiones de documentos, nunca como exigencia.
- Hallazgos "ok" y los dirigidos a otros (aseguradora, Hacienda) no van en la carta a la empresa.
- Tono firme y colaborativo: basado en sus propios documentos, con plazo claro, y menciona que, si no hay solución,
  el trabajador acudirá a su sindicato y a la aseguradora.
- Estructura: remitente, destinatario, lugar y fecha, Betreff, saludo, introducción breve, un apartado numerado por punto,
  tabla resumen de importes, plazo, lista de anexos (los documentos), despedida y línea de firma.
- La traducción al español debe decir exactamente lo mismo.`;

export async function redactarCarta(client: Anthropic, exp: Expediente, r: Resultado, rem: DatosRemitente): Promise<Carta> {
  // Solo lo que se pide a la EMPRESA: lo de la aseguradora, Hacienda o el sindicato va por otra vía.
  const relevantes = r.hallazgos.filter((h) => h.tipo !== "ok" && !h.informativo && h.aQuien === "empresa");
  const sumar = (t: Hallazgo["tipo"], k: "importeBruto" | "importeNeto") => Math.round(relevantes.filter((h) => h.tipo === t).reduce((s, h) => s + (h[k] ?? 0), 0) * 100) / 100;
  const totalesEmpresa = { reclamableNeto: sumar("debe", "importeNeto"), reclamableBruto: sumar("debe", "importeBruto"), pendienteNeto: sumar("pendiente", "importeNeto") };
  const datos = {
    remitente: rem,
    empresa: exp.contrato?.empleador ?? null,
    contrato: exp.contrato ? { inicio: exp.contrato.fechaInicio, temporal: exp.contrato.temporal } : null,
    accidente: exp.accidente ? { fecha: exp.accidente.fecha, aseguradora: exp.accidente.aseguradora, siniestro: exp.accidente.numeroSiniestro } : null,
    nominasAnexas: exp.nominas.map((n) => `Lohnabrechnung ${n.mes}/${n.anio}`),
    certificadosAnexos: exp.certificados.map((c) => `${c.desde} – ${c.hasta} (${c.porcentajeIncapacidad} %)`),
    hallazgos: relevantes,
    totales: totalesEmpresa,
  };
  const res = await client.beta.messages.parse({
    model: MODELO,
    max_tokens: 16000, // más de ~21k obliga a usar streaming en el SDK
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: betaZodOutputFormat(Carta) },
    system: SISTEMA,
    messages: [{ role: "user", content: `Redacta la carta a la empresa con estos datos:\n\n${JSON.stringify(datos, null, 2)}` }],
  });
  if (res.stop_reason === "refusal") throw new Error("El modelo rechazó redactar la carta.");
  if (!res.parsed_output) throw new Error("No se pudo generar la carta.");
  const carta = res.parsed_output;
  const raras = [...new Set([...cifrasNoRespaldadas(carta.cartaDe, r), ...cifrasNoRespaldadas(carta.cartaEs, r)])];
  if (raras.length) throw new Error(`La carta contiene importes que no salen de la revisión: ${raras.join(", ")}`);
  return carta;
}

/** Devuelve los importes con decimales de la carta que no coinciden con ningún importe de la revisión. */
export function cifrasNoRespaldadas(texto: string, r: Resultado): string[] {
  const permitidos = new Set<number>();
  const add = (n: number | null | undefined) => n != null && permitidos.add(Math.round(n * 100));
  for (const h of r.hallazgos) {
    add(h.importeBruto);
    add(h.importeNeto);
    for (const m of (h.titulo + " " + h.explicacion).matchAll(/\d[\d' .]*[.,]\d{2}/g)) add(aNumero(m[0]));
  }
  Object.values(r.totales).forEach(add);
  // sumas de importes "debe"/"pendiente" que la carta puede mostrar como total
  const dp = r.hallazgos.filter((h) => h.tipo === "debe" || h.tipo === "pendiente");
  add(dp.reduce((s, h) => s + (h.importeBruto ?? 0), 0));
  add(dp.reduce((s, h) => s + (h.importeNeto ?? 0), 0));
  // los mismos totales contando solo lo que se pide a la empresa (lo que lleva la carta)
  for (const tipos of [["debe"], ["pendiente"], ["debe", "pendiente"]])
    for (const k of ["importeBruto", "importeNeto"] as const)
      add(r.hallazgos.filter((h) => h.aQuien === "empresa" && tipos.includes(h.tipo)).reduce((s, h) => s + (h[k] ?? 0), 0));
  r.tarifa?.hipotesis.forEach((x) => add(x.tarifa));
  add(r.tarifa?.pagada);

  const malas: string[] = [];
  // Importes tipo 1'234.50, 1234.50 o 1.234,50. No cuentan las fechas (10.08.2026) ni trozos de
  // números más largos (nº de siniestro 26.41350.26.8): nada de dígitos o separadores pegados.
  const IMPORTE = /(?<![\d.,'’])(?:\d{1,3}(?:\.\d{3})+,\d{2}|\d{1,3}(?:['’]\d{3})+[.,]\d{2}|\d+[.,]\d{2})(?!\d)(?![.,]\d)/g;
  for (const m of texto.matchAll(IMPORTE)) {
    const n = aNumero(m[0]);
    if (n != null && n >= 10 && !permitidos.has(Math.round(n * 100))) malas.push(m[0]);
  }
  return [...new Set(malas)];
}

function aNumero(s: string): number | null {
  const limpio = s.replace(/['’ ]/g, "");
  // último separador = decimales
  const i = Math.max(limpio.lastIndexOf("."), limpio.lastIndexOf(","));
  if (i < 0) return Number(limpio);
  const n = Number(limpio.slice(0, i).replace(/[.,]/g, "") + "." + limpio.slice(i + 1));
  return Number.isFinite(n) ? n : null;
}
