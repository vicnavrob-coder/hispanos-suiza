import { NextRequest, NextResponse, after } from "next/server";
import { registrarUso, EVENTOS } from "@/lib/uso-herramientas";

export const runtime = "nodejs";

// Freno básico por instancia: 30 eventos por IP y hora.
const usos = new Map<string, number[]>();
function demasiados(ip: string) {
  const ahora = Date.now();
  const lista = (usos.get(ip) ?? []).filter((t) => ahora - t < 3_600_000);
  lista.push(ahora);
  usos.set(ip, lista);
  return lista.length > 30;
}

/** POST { herramienta, evento } → suma un evento anónimo de uso. */
export async function POST(req: NextRequest) {
  try {
    const { herramienta, evento } = await req.json();
    if (typeof herramienta !== "string" || typeof evento !== "string" || !EVENTOS[herramienta]?.includes(evento))
      return NextResponse.json({ error: "Evento no válido" }, { status: 400 });
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    if (demasiados(ip)) return NextResponse.json({ ok: true, ignorado: true });
    after(() => registrarUso(herramienta, evento));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Petición no válida" }, { status: 400 });
  }
}
