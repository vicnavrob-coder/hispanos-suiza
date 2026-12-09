import { NextRequest, NextResponse, after } from "next/server";
import { COOKIE, firmarSesion, leerSesion, opcionesCookie, verificarGoogle, type UsuarioSesion } from "@/lib/sesion";
import { trackUser } from "@/lib/users";

export const runtime = "nodejs";

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** GET: ¿quién soy? (desde la cookie de sesión) */
export async function GET(req: NextRequest) {
  try {
    return NextResponse.json({ user: leerSesion(req.cookies.get(COOKIE)?.value) });
  } catch {
    return NextResponse.json({ user: null });
  }
}

/**
 * POST: abre la sesión en el servidor tras registrarse/entrar en el navegador,
 * o la recupera para cuentas antiguas guardadas solo en el navegador.
 * Con Google se verifica el token si llega `credential`.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let u: UsuarioSesion;

    if (body.provider === "google" && typeof body.credential === "string") {
      const g = await verificarGoogle(body.credential);
      if (!g && process.env.NODE_ENV === "production") return NextResponse.json({ error: "No se pudo verificar la cuenta de Google." }, { status: 401 });
      u = { email: g?.email ?? texto(body.email, 200).toLowerCase(), nombre: g?.name || texto(body.nombre, 120), pais: texto(body.pais, 60), provider: "google", picture: g?.picture };
    } else {
      u = { email: texto(body.email, 200).toLowerCase(), nombre: texto(body.nombre, 120), pais: texto(body.pais, 60), provider: body.provider === "google" ? "google" : "email", picture: texto(body.picture, 500) || undefined };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email)) return NextResponse.json({ error: "Email no válido." }, { status: 400 });

    // Cuenta de uso (sin bloquear la respuesta): último acceso y número de accesos
    if (body.contarAcceso) after(() => trackUser(u.email, u.nombre || u.email, u.provider, u.pais, `acceso-${u.provider}`).catch(() => {}));

    const res = NextResponse.json({ user: u });
    res.cookies.set(COOKIE, firmarSesion(u), opcionesCookie());
    return res;
  } catch (e) {
    console.error("[auth/sesion]", e);
    return NextResponse.json({ error: "Error al iniciar sesión." }, { status: 500 });
  }
}

/** DELETE: cerrar sesión */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { ...opcionesCookie(), maxAge: 0 });
  return res;
}
