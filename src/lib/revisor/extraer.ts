/**
 * Lectura de documentos con Claude: PDF o foto → datos estructurados (DocumentoExtraido).
 * El modelo SOLO transcribe y clasifica; las cuentas las hace reglas.ts.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { Contrato, Nomina, Certificado, Accidente, Pago, Expediente, type DocumentoExtraido as TDoc } from "./schema";

/**
 * Un esquema por casilla: la salida estructurada admite como mucho 16 campos opcionales por petición,
 * así que cada tipo de documento pide solo sus datos.
 */
const base = { resumen: z.string().describe("Una frase en español de qué es el documento"), esDelTipoEsperado: z.boolean(), dudas: z.array(z.string()) };
const ESQUEMAS = {
  contrato: z.object({ ...base, contrato: Contrato }),
  nomina: z.object({ ...base, nomina: Nomina }),
  certificado: z.object({ ...base, certificados: z.array(Certificado) }),
  accidente: z.object({ ...base, accidente: Accidente }),
  banco: z.object({ ...base, pagos: z.array(Pago) }),
};

export const MODELO = "claude-opus-5-5";

const SISTEMA = `Eres un transcriptor experto en documentos laborales suizos (alemán, francés, italiano).
Recibes UN documento de un trabajador: contrato o contrato de misión (Einsatzvertrag), nómina (Lohnabrechnung),
certificado médico (Arbeitsunfähigkeitszeugnis), declaración o decisión de accidente (Unfallmeldung, Schadenmeldung UVG,
Taggeldabrechnung de la Suva), extracto o justificante bancario (Kontoauszug, Gutschriftsanzeige) u otro.

Reglas:
- Transcribe los datos exactamente como aparecen. No calcules, no corrijas, no inventes. Si un dato no está, usa null.
- Fechas en ISO YYYY-MM-DD. Importes como número (1'234.50 → 1234.5).
- En las nóminas, cada línea lleva su importe CON SIGNO: lo que cobra en positivo, lo que se descuenta en negativo.
  La suma de todas las líneas debe dar el neto pagado; incluye retenciones, liberaciones de vacaciones guardadas
  (Ferienguthaben) y anticipos (Akonto/Vorschuss) como líneas para que cuadre.
- Tipos de línea: Stundenlohn/Monatslohn → salario; Zulagen/Überstunden → plus; Spesen/Verpflegung (no cotizan) → otro;
  Ferienentschädigung → vacaciones; 13. Monatslohn/Gratifikation → 13a; Taggeld UVG/KTG/Unfall/Krankheit → taggeld;
  AHV/IV/EO, ALV, NBU, KTG, BVG/PK, FAR, Vollzugskosten/Berufsbeitrag → cotizacion; Quellensteuer → impuesto;
  Rückstellung/Guthaben → retencion; Akonto/Vorschuss/bereits ausbezahlt → anticipo; cualquier otro descuento → otro_descuento.
- Pon el periodo (desde/hasta) de cada línea de salario o de taggeld si se puede deducir.
- En contratos: los porcentajes de vacaciones, festivos y 13.ª tal como aparecen (ej. 10.64), y todas las cotizaciones del trabajador.
- Un certificado médico puede tener varios periodos con distintos porcentajes: uno por elemento.
- En extractos bancarios: solo los INGRESOS que vengan de la empresa, de una agencia temporal o de un seguro
  (Suva, KTG, AXA...). Ignora el resto de movimientos (no copies otros datos personales del extracto).
- Apunta en "dudas" lo ilegible o ambiguo, en español.`;

/** Categoría que elige el usuario al subir (cada casilla del formulario). */
export type Categoria = "contrato" | "accidente" | "nomina" | "banco" | "certificado";
export type Archivo = { nombre: string; mime: string; datos: Buffer; categoria?: Categoria };

/** Límites por caso (decididos por Víctor el 09-dic-2026; certificados: propuesta). */
export const LIMITES: Record<Categoria, number> = { contrato: 1, accidente: 2, nomina: 12, banco: 12, certificado: 6 };
export const MAX_MB_POR_ARCHIVO = 10;

/** Comprueba los límites ANTES de gastar nada en la API. Devuelve los errores (vacío = ok). */
export function validarLimites(archivos: Archivo[]): string[] {
  const errores: string[] = [];
  const nombres: Record<Categoria, string> = { contrato: "contrato", accidente: "documentos de la Suva/seguro", nomina: "nóminas", banco: "justificantes del banco", certificado: "certificados médicos" };
  for (const cat of Object.keys(LIMITES) as Categoria[]) {
    const n = archivos.filter((a) => a.categoria === cat).length;
    if (n > LIMITES[cat]) errores.push(`Máximo ${LIMITES[cat]} ${nombres[cat]} (has subido ${n}).`);
  }
  if (archivos.some((a) => !a.categoria)) errores.push("Cada archivo debe ir en su casilla (contrato, nóminas, banco...).");
  for (const a of archivos) if (a.datos.length > MAX_MB_POR_ARCHIVO * 1024 * 1024) errores.push(`${a.nombre} pesa más de ${MAX_MB_POR_ARCHIVO} MB.`);
  return errores;
}

const ESPERADO: Record<Categoria, TDoc["tipoDocumento"][]> = {
  contrato: ["contrato"],
  accidente: ["declaracion_accidente"],
  nomina: ["nomina"],
  banco: ["extracto_bancario"],
  certificado: ["certificado"],
};

function bloque(a: Archivo): Anthropic.Beta.BetaContentBlockParam {
  const data = a.datos.toString("base64");
  if (a.mime === "application/pdf")
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data }, title: a.nombre };
  if (["image/jpeg", "image/png", "image/webp", "image/gif"].includes(a.mime))
    return { type: "image", source: { type: "base64", media_type: a.mime as "image/png", data } };
  throw new Error(`Formato no soportado: ${a.nombre} (${a.mime}). Usa PDF, JPG, PNG o WEBP.`);
}

export async function extraerDocumento(client: Anthropic, a: Archivo): Promise<TDoc> {
  if (!a.categoria) throw new Error(`Falta la casilla de ${a.nombre}.`);
  const cat = a.categoria;
  const res = await client.beta.messages.parse({
    model: MODELO,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "medium", format: betaZodOutputFormat(ESQUEMAS[cat] as z.ZodType<Record<string, unknown>>) },
    system: [{ type: "text", text: SISTEMA, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: [bloque(a), { type: "text", text: `Archivo: ${a.nombre}. El usuario lo ha subido como: ${cat}. Extrae sus datos; si no es de ese tipo, pon esDelTipoEsperado = false y rellena lo que puedas.` }] }],
  });
  if (res.stop_reason === "refusal") throw new Error(`El modelo rechazó leer ${a.nombre}.`);
  if (res.stop_reason === "max_tokens") throw new Error(`Documento demasiado largo: ${a.nombre}.`);
  if (!res.parsed_output) throw new Error(`No se pudo leer ${a.nombre}.`);
  const o = res.parsed_output as Record<string, any>;
  const doc: TDoc = {
    tipoDocumento: ESPERADO[cat][0],
    resumen: o.resumen,
    contrato: o.contrato ?? null,
    nomina: o.nomina ?? null,
    certificados: o.certificados ?? [],
    accidente: o.accidente ?? null,
    pagos: o.pagos ?? [],
    dudas: o.dudas ?? [],
  };
  if (o.esDelTipoEsperado === false) doc.dudas.push(`«${a.nombre}» se subió como ${cat}, pero no parece de ese tipo.`);
  return doc;
}

/** Junta los documentos leídos en un expediente. Si hay varios contratos/declaraciones, se queda con el más completo. */
export function montarExpediente(docs: TDoc[], hoy: string): { expediente: Expediente; dudas: string[] } {
  const completo = <T extends object>(xs: (T | null)[]) =>
    xs.filter((x): x is T => !!x).sort((a, b) => Object.values(b).filter((v) => v != null).length - Object.values(a).filter((v) => v != null).length)[0] ?? null;

  // Nóminas: si la misma llega dos veces, una sola.
  const nominas = new Map<string, NonNullable<TDoc["nomina"]>>();
  for (const d of docs) if (d.nomina) nominas.set(`${d.nomina.anio}-${d.nomina.mes}-${d.nomina.neto}`, d.nomina);
  // Certificados: quitar duplicados exactos.
  const certs = new Map<string, TDoc["certificados"][number]>();
  for (const d of docs) for (const c of d.certificados) certs.set(`${c.desde}-${c.hasta}-${c.porcentajeIncapacidad}`, c);

  const expediente = Expediente.parse({
    contrato: completo(docs.map((d) => d.contrato)),
    accidente: completo(docs.map((d) => d.accidente)),
    nominas: [...nominas.values()],
    certificados: [...certs.values()].sort((a, b) => a.desde.localeCompare(b.desde)),
    pagos: [...new Map(docs.flatMap((d) => d.pagos).map((p) => [`${p.fecha}-${p.importe}`, p])).values()].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    hoy,
  });
  return { expediente, dudas: docs.flatMap((d) => d.dudas) };
}
