import { NextRequest, NextResponse } from "next/server";
import { COOKIE, leerSesion } from "@/lib/sesion";
import { premiumActivo, gratisDisponible, consumirGratis } from "@/lib/cv-acceso";

export const runtime = "nodejs";

/**
 * POST { accion: "consultar" | "gratis" } — usa la sesión de la web (cookie).
 * consultar → { premium, gratis }   ·   gratis → gasta el CV gratis de la cuenta { ok }
 */
export async function POST(req: NextRequest) {
  const user = leerSesion(req.cookies.get(COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Inicia sesión para descargar tu CV.", sinSesion: true }, { status: 401 });
  try {
    const { accion } = await req.json().catch(() => ({ accion: "consultar" }));
    if (accion === "gratis") {
      if (await premiumActivo(user.email)) return NextResponse.json({ ok: true, premium: true });
      return NextResponse.json({ ok: await consumirGratis(user.email) });
    }
    const premium = await premiumActivo(user.email);
    return NextResponse.json({ premium, gratis: premium ? false : await gratisDisponible(user.email), email: user.email });
  } catch (e) {
    console.error("[cv/acceso]", e);
    return NextResponse.json({ error: "No se ha podido comprobar tu acceso." }, { status: 500 });
  }
}
