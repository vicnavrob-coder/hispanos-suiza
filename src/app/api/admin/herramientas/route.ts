import { NextRequest, NextResponse } from "next/server";
import { leerRegistro } from "@/lib/revisor/registro";
import { REVISOR_GRATIS, PRECIO_CHF } from "@/lib/revisor/config";
import { leerUso } from "@/lib/uso-herramientas";
import { getQueueStats } from "@/lib/cv-queue";
import { resumenPagos } from "@/lib/admin-pagos";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Serie de los últimos `dias` días (YYYY-MM-DD → n) a partir de fechas ISO. */
function serie(fechas: string[], dias = 30) {
  const hoy = new Date();
  const out: { dia: string; n: number }[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(hoy.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ dia: d, n: fechas.filter((f) => f.startsWith(d)).length });
  }
  return out;
}

/**
 * GET /api/admin/herramientas?token=… — uso de las herramientas (revisor, generador y traductor de CV) y pagos.
 * Mismo token que el resto del panel /admin (ADMIN_TOKEN o CRON_SECRET), sin token de reserva.
 */
export async function GET(req: NextRequest) {
  const validos = [process.env.ADMIN_TOKEN, process.env.CRON_SECRET].filter(Boolean);
  const token = req.nextUrl.searchParams.get("token") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !validos.includes(token)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [registro, uso, cola, pagos] = await Promise.all([
    leerRegistro().catch(() => null),
    leerUso().catch(() => null),
    getQueueStats().catch(() => null),
    resumenPagos().catch((e) => ({ error: e instanceof Error ? e.message : "Error" })),
  ]);

  const hace7 = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const revisor = registro && {
    modo: REVISOR_GRATIS ? "gratis" : `cobrando ${PRECIO_CHF} CHF`,
    total: registro.length,
    semana: registro.filter((c) => c.creado >= hace7).length,
    cartas: registro.filter((c) => c.carta).length,
    pagos: registro.filter((c) => c.pagado).length,
    ingresos: registro.reduce((s, c) => s + (c.importe ?? 0), 0),
    reclamableDetectado: Math.round(registro.reduce((s, c) => s + (c.reclamableNeto ?? 0), 0) * 100) / 100,
    porDia: serie(registro.map((c) => c.creado)),
    ultimos: [...registro].sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 15),
  };

  const cvUso = uso?.herramientas["generador-cv"];
  const generadorCv = {
    total: cvUso?.total ?? 0,
    eventos: cvUso?.eventos ?? {},
    ultimo: cvUso?.ultimo ?? null,
    porDia: serie([], 30).map(({ dia }) => {
      const d = cvUso?.porDia[dia] ?? {};
      return { dia, n: Object.entries(d).filter(([e]) => e.startsWith("generado")).reduce((s, [, v]) => s + v, 0) };
    }),
  };

  return NextResponse.json({ generado: new Date().toISOString(), revisor, generadorCv, traductorCv: cola, pagos });
}
