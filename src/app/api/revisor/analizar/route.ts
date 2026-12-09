import { NextRequest, NextResponse, after } from "next/server";
import { montarExpediente, LIMITES, type Categoria } from "@/lib/revisor/extraer";
import { revisar, resumenGratis, type DocumentoExtraido } from "@/lib/revisor";
import { abrir, sellar, nuevoId } from "@/lib/revisor/caso";
import { registrar } from "@/lib/revisor/registro";
import { avanceGratis } from "@/lib/revisor/avance";

export const runtime = "nodejs";
export const maxDuration = 60;

export interface CasoSellado {
  id: string;
  expediente: ReturnType<typeof montarExpediente>["expediente"];
  resultado: ReturnType<typeof revisar>;
  dudas: string[];
}

/** Junta los documentos leídos, hace las cuentas y devuelve el resumen gratis + el caso cifrado. */
export async function POST(req: NextRequest) {
  try {
    const { docs } = (await req.json()) as { docs?: unknown[] };
    if (!Array.isArray(docs) || docs.length === 0) return NextResponse.json({ error: "No hay documentos." }, { status: 400 });

    const leidos = docs.map((d) => abrir<{ categoria: Categoria; doc: DocumentoExtraido }>("doc", d));
    const cuenta: Record<string, number> = {};
    for (const l of leidos) cuenta[l.categoria] = (cuenta[l.categoria] ?? 0) + 1;
    for (const [cat, n] of Object.entries(cuenta))
      if (n > LIMITES[cat as Categoria]) return NextResponse.json({ error: `Demasiados documentos en «${cat}» (máximo ${LIMITES[cat as Categoria]}).` }, { status: 400 });

    const hoy = new Date().toISOString().slice(0, 10);
    const { expediente, dudas } = montarExpediente(leidos.map((l) => l.doc), hoy);
    const resultado = revisar(expediente);
    const resumen = { ...resumenGratis(resultado), avisos: avanceGratis(resultado) };
    const id = nuevoId();

    after(() =>
      registrar(id, {
        documentos: cuenta,
        reclamableNeto: resumen.reclamableNeto,
        pendienteNeto: resumen.pendienteNeto,
        puntos: resumen.puntosAReclamar + resumen.puntosAComprobar,
      })
    );

    const caso: CasoSellado = { id, expediente, resultado, dudas };
    const hayCarta = resultado.hallazgos.some((h) => h.tipo === "debe" || h.tipo === "pendiente" || (h.tipo === "revisar" && h.aQuien === "empresa"));
    return NextResponse.json({ id, caso: sellar("caso", caso), resumen, dudas, hayCarta });
  } catch (e) {
    console.error("[revisor/analizar]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error en la revisión." }, { status: 500 });
  }
}
