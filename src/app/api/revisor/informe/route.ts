import { NextRequest, NextResponse, after } from "next/server";
import { informeMarkdown, resumenGratis } from "@/lib/revisor";
import { abrir, estaPagado, sesionPagada, esAdmin } from "@/lib/revisor/caso";
import { registrar, leerRegistro } from "@/lib/revisor/registro";
import { avanceGratis } from "@/lib/revisor/avance";
import { enviarInforme, enlaceRecuperar } from "@/lib/revisor/email";
import type { CasoSellado } from "../analizar/route";

export const runtime = "nodejs";

/**
 * Informe completo (Markdown) si el caso está pagado. Devuelve también lo necesario para guardar la revisión
 * en el navegador (sirve para recuperarla con el enlace del email).
 * Con `enviarEmail` (primera vuelta desde Stripe) manda al comprador el informe y el enlace, una sola vez por caso.
 */
export async function POST(req: NextRequest) {
  try {
    const { caso, sessionId, adminToken, enviarEmail } = await req.json();
    const c = abrir<CasoSellado>("caso", caso);
    if (!(await estaPagado(c.id, sessionId, adminToken)))
      return NextResponse.json({ error: "Este caso no está pagado." }, { status: 402 });

    const informe = informeMarkdown(c.expediente, c.resultado, c.dudas);
    const hayCarta = c.resultado.hallazgos.some((h) => h.tipo !== "ok" && !h.informativo && h.aQuien === "empresa");

    if (typeof sessionId === "string" && !esAdmin(adminToken))
      after(async () => {
        await registrar(c.id, { pagado: true });
        if (enviarEmail !== true) return;
        try {
          const casos = await leerRegistro();
          if (casos.find((x) => x.id === c.id)?.emailInforme) return; // ya enviado
          const s = await sesionPagada(c.id, sessionId);
          if (!s?.email) return;
          if (await enviarInforme(s.email, informe, enlaceRecuperar(caso, sessionId), hayCarta)) await registrar(c.id, { emailInforme: true });
        } catch (e) {
          console.error("[revisor/informe] email", e);
        }
      });

    return NextResponse.json({
      informe,
      id: c.id,
      hayCarta,
      dudas: c.dudas,
      resumen: { ...resumenGratis(c.resultado), avisos: avanceGratis(c.resultado) },
    });
  } catch (e) {
    console.error("[revisor/informe]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error generando el informe." }, { status: 500 });
  }
}
