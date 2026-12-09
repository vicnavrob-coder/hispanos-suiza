import { NextRequest, NextResponse, after } from "next/server";
import { informeMarkdown } from "@/lib/revisor";
import { abrir, estaPagado } from "@/lib/revisor/caso";
import { registrar } from "@/lib/revisor/registro";
import type { CasoSellado } from "../analizar/route";

export const runtime = "nodejs";

/** Informe completo (Markdown) si el caso está pagado. */
export async function POST(req: NextRequest) {
  try {
    const { caso, sessionId, adminToken } = await req.json();
    const c = abrir<CasoSellado>("caso", caso);
    if (!(await estaPagado(c.id, sessionId, adminToken)))
      return NextResponse.json({ error: "Este caso no está pagado." }, { status: 402 });

    if (typeof sessionId === "string") after(() => registrar(c.id, { pagado: true }));
    return NextResponse.json({ informe: informeMarkdown(c.expediente, c.resultado, c.dudas) });
  } catch (e) {
    console.error("[revisor/informe]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error generando el informe." }, { status: 500 });
  }
}
