import { NextRequest, NextResponse } from "next/server";
import { verificarPagoCV } from "@/lib/cv-acceso";

export const runtime = "nodejs";

/** POST { sessionId } → ¿el pago de Stripe permite descargar el CV? */
export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (typeof sessionId !== "string") return NextResponse.json({ ok: false, error: "Pago no válido." }, { status: 400 });
    const r = await verificarPagoCV(sessionId);
    return NextResponse.json(r, { status: r.ok ? 200 : 402 });
  } catch (e) {
    console.error("[cv/verificar]", e);
    return NextResponse.json({ ok: false, error: "No se ha podido comprobar el pago." }, { status: 500 });
  }
}
