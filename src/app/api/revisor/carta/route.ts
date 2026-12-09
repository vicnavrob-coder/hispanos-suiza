import { NextRequest, NextResponse } from "next/server";
import { cartaReclamacion, type DatosRemitente } from "@/lib/revisor";
import { abrir, estaPagado } from "@/lib/revisor/caso";
import { registrar, cartaYaGenerada } from "@/lib/revisor/registro";
import type { CasoSellado } from "../analizar/route";

export const runtime = "nodejs";
export const maxDuration = 300;

// Casos con una carta en curso en esta instancia (evita dos peticiones a la vez del mismo caso).
const enCurso = new Set<string>();

const texto = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Carta de reclamación en alemán + traducción (solo casos pagados). */
export async function POST(req: NextRequest) {
  try {
    const { caso, sessionId, adminToken, remitente } = await req.json();
    const c = abrir<CasoSellado>("caso", caso);
    if (!(await estaPagado(c.id, sessionId, adminToken)))
      return NextResponse.json({ error: "Este caso no está pagado." }, { status: 402 });

    const rem: DatosRemitente = {
      nombre: texto(remitente?.nombre, 120),
      direccion: texto(remitente?.direccion),
      email: texto(remitente?.email, 120) || undefined,
      telefono: texto(remitente?.telefono, 40) || undefined,
      lugar: texto(remitente?.lugar, 80),
      fecha: new Date().toISOString().slice(0, 10),
      plazo: texto(remitente?.plazo, 10),
      afiliacionSindicato: texto(remitente?.afiliacionSindicato, 120) || undefined,
    };
    if (!rem.nombre || !rem.direccion || !rem.lugar || !/^\d{4}-\d{2}-\d{2}$/.test(rem.plazo))
      return NextResponse.json({ error: "Rellena nombre, dirección, lugar y plazo." }, { status: 400 });

    const hayQueReclamar = c.resultado.hallazgos.some((h) => h.tipo === "debe" || h.tipo === "pendiente" || (h.tipo === "revisar" && h.aQuien === "empresa"));
    if (!hayQueReclamar) return NextResponse.json({ error: "No hay nada que reclamar a la empresa: no hace falta carta." }, { status: 400 });

    // Una sola carta por revisión (por compra). El administrador puede repetirla para pruebas.
    const esAdmin = !!process.env.ADMIN_TOKEN && adminToken === process.env.ADMIN_TOKEN;
    if (!esAdmin && (enCurso.has(c.id) || (await cartaYaGenerada(c.id))))
      return NextResponse.json({ error: "La carta de esta revisión ya se ha generado. Solo se puede generar una carta por revisión.", yaGenerada: true }, { status: 409 });

    enCurso.add(c.id);
    try {
      const carta = await cartaReclamacion(c.expediente, c.resultado, rem);
      await registrar(c.id, { carta: true });
      return NextResponse.json({ carta });
    } finally {
      enCurso.delete(c.id);
    }
  } catch (e) {
    console.error("[revisor/carta]", e);
    return NextResponse.json({ error: "No se ha podido redactar la carta. Inténtalo de nuevo en unos minutos." }, { status: 500 });
  }
}
