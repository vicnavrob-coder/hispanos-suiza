import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { getUsers } from "@/lib/users";
import { COOKIE, firmarSesion, generarCodigo, comprobarCodigo, opcionesCookie, type UsuarioSesion } from "@/lib/sesion";

export const runtime = "nodejs";

const GMAIL_USER = process.env.NEWSLETTER_GMAIL_USER ?? "";
const GMAIL_PASS = process.env.NEWSLETTER_GMAIL_PASS ?? "";

// Freno por instancia: 5 envíos por email y 20 por IP cada hora; 10 intentos de código por email.
const envios = new Map<string, number[]>();
function limite(clave: string, max: number) {
  const ahora = Date.now();
  const lista = (envios.get(clave) ?? []).filter((t) => ahora - t < 3_600_000);
  lista.push(ahora);
  envios.set(clave, lista);
  return lista.length > max;
}

async function buscarUsuario(email: string) {
  const data = await getUsers();
  return data?.users.find((u) => u.email.toLowerCase() === email) ?? null;
}

/**
 * POST { email }            → si la cuenta existe, envía un código de 6 dígitos por email.
 * POST { email, codigo }    → comprueba el código y abre la sesión.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Email no válido." }, { status: 400 });
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

    // ── Comprobar código ──
    if (body.codigo != null) {
      if (limite(`intento:${email}`, 10)) return NextResponse.json({ error: "Demasiados intentos. Pide un código nuevo dentro de un rato." }, { status: 429 });
      if (!comprobarCodigo(email, String(body.codigo))) return NextResponse.json({ error: "Código incorrecto o caducado." }, { status: 400 });
      const u = await buscarUsuario(email);
      const user: UsuarioSesion = {
        email,
        nombre: u?.nombre ?? "",
        pais: u?.pais ?? "",
        provider: u?.provider === "google" ? "google" : "email",
      };
      const res = NextResponse.json({ user });
      res.cookies.set(COOKIE, firmarSesion(user), opcionesCookie());
      return res;
    }

    // ── Enviar código ──
    if (limite(`email:${email}`, 5) || limite(`ip:${ip}`, 20)) return NextResponse.json({ error: "Has pedido demasiados códigos. Espera un rato." }, { status: 429 });
    const u = await buscarUsuario(email);
    if (!u) return NextResponse.json({ registrado: false });
    if (!GMAIL_USER || !GMAIL_PASS) return NextResponse.json({ error: "El envío de emails no está disponible ahora." }, { status: 503 });

    const codigo = generarCodigo(email);
    await nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_PASS } }).sendMail({
      from: `"HispanosEnSuiza" <${GMAIL_USER}>`,
      to: email,
      subject: `Tu código para entrar: ${codigo}`,
      text: `Hola${u.nombre ? ` ${u.nombre}` : ""}:\n\nTu código para entrar en HispanosEnSuiza es: ${codigo}\n\nCaduca en unos 20 minutos. Si no lo has pedido tú, ignora este email.\n\nHispanosEnSuiza`,
      html: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;color:#111">
        <p style="font-size:15px">Hola${u.nombre ? ` ${u.nombre}` : ""}:</p>
        <p style="font-size:15px">Tu código para entrar en <strong>HispanosEnSuiza</strong> es:</p>
        <p style="font-size:34px;font-weight:800;letter-spacing:8px;text-align:center;margin:24px 0;color:#C8102E">${codigo}</p>
        <p style="font-size:13px;color:#6b7280">Caduca en unos 20 minutos. Si no lo has pedido tú, ignora este email.</p>
      </div>`,
    });
    return NextResponse.json({ registrado: true, enviado: true });
  } catch (e) {
    console.error("[auth/codigo]", e);
    return NextResponse.json({ error: "No se ha podido enviar el código. Inténtalo de nuevo." }, { status: 500 });
  }
}
