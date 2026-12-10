/** API pública del revisor. Es lo que importará la web de HispanosEnSuiza. */
import Anthropic from "@anthropic-ai/sdk";
import { extraerDocumento, montarExpediente, validarLimites, type Archivo } from "./extraer";
import { revisar } from "./reglas";
import { informeMarkdown } from "./informe";
import { redactarCarta, type DatosRemitente } from "./carta";
import type { Expediente } from "./schema";

export * from "./schema";
export { revisar } from "./reglas";
export { informeMarkdown } from "./informe";
export { redactarCarta, cifrasNoRespaldadas, type DatosRemitente, type Carta } from "./carta";
export { extraerDocumento, montarExpediente, validarLimites, LIMITES, type Archivo, type Categoria } from "./extraer";

/** Paso 1 (gratis o de pago): lee los documentos y devuelve la revisión completa. */
export async function revisarDocumentos(archivos: Archivo[], opts: { hoy?: string; client?: Anthropic } = {}) {
  const errores = validarLimites(archivos);
  if (errores.length) throw new Error(errores.join(" "));
  const client = opts.client ?? new Anthropic();
  const hoy = opts.hoy ?? new Date().toISOString().slice(0, 10);
  // En paralelo, máximo 4 a la vez.
  const docs = [];
  for (let i = 0; i < archivos.length; i += 4) docs.push(...(await Promise.all(archivos.slice(i, i + 4).map((a) => extraerDocumento(client, a)))));
  const { expediente, dudas } = montarExpediente(docs, hoy);
  const resultado = revisar(expediente);
  return { documentos: docs, expediente, resultado, dudas, informe: informeMarkdown(expediente, resultado, dudas) };
}

/** Versión gratuita: solo el total que podría faltar, sin detalle (gancho para pagar). */
export function resumenGratis(r: ReturnType<typeof revisar>) {
  const debe = r.hallazgos.filter((h) => h.tipo === "debe").length;
  const revisarN = r.hallazgos.filter((h) => h.tipo === "revisar" && !h.informativo).length;
  return {
    reclamableNeto: r.totales.reclamableNeto,
    pendienteNeto: r.totales.pendienteNeto,
    puntosAReclamar: debe,
    puntosAComprobar: revisarN,
  };
}

/** Paso 2 (de pago): carta de reclamación. */
export async function cartaReclamacion(expediente: Expediente, resultado: ReturnType<typeof revisar>, remitente: DatosRemitente, client = new Anthropic()) {
  return redactarCarta(client, expediente, resultado, remitente);
}
