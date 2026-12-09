/**
 * Sesión de usuario en el servidor: cookie firmada (HMAC-SHA256), httpOnly, 1 año.
 * Sustituye a depender solo de localStorage (que Safari borra a los 7 días y no viaja entre dispositivos).
 * No se guardan contraseñas en el servidor.
 */
import crypto from "node:crypto";

export const COOKIE = "hs_sesion";
export const DURACION_S = 365 * 24 * 3600;

export interface UsuarioSesion {
  email: string;
  nombre: string;
  pais: string;
  provider: "email" | "google";
  picture?: string;
}

function secreto(): string {
  const s = process.env.NEXTAUTH_SECRET || process.env.REVISOR_SECRET || process.env.CRON_SECRET;
  if (!s) throw new Error("Falta un secreto para firmar sesiones (NEXTAUTH_SECRET).");
  return s;
}

const firma = (datos: string, uso: string) => crypto.createHmac("sha256", `${uso}:${secreto()}`).update(datos).digest("base64url");

export function firmarSesion(u: UsuarioSesion): string {
  const datos = Buffer.from(JSON.stringify({ ...u, iat: Date.now() })).toString("base64url");
  return `${datos}.${firma(datos, "sesion")}`;
}

export function leerSesion(valor: string | undefined): UsuarioSesion | null {
  if (!valor) return null;
  const [datos, f] = valor.split(".");
  if (!datos || !f) return null;
  const esperada = firma(datos, "sesion");
  if (f.length !== esperada.length || !crypto.timingSafeEqual(Buffer.from(f), Buffer.from(esperada))) return null;
  try {
    const u = JSON.parse(Buffer.from(datos, "base64url").toString("utf8"));
    if (typeof u.email !== "string" || !u.email.includes("@")) return null;
    return { email: u.email, nombre: u.nombre ?? "", pais: u.pais ?? "", provider: u.provider === "google" ? "google" : "email", picture: u.picture };
  } catch {
    return null;
  }
}

export function opcionesCookie() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: DURACION_S };
}

/* ── Código de acceso por email (sin guardar nada: HMAC del email y la franja de 10 minutos) ── */

const FRANJA_MS = 10 * 60 * 1000;

function codigoDe(email: string, franja: number): string {
  const h = crypto.createHmac("sha256", `codigo:${secreto()}`).update(`${email.toLowerCase()}|${franja}`).digest();
  return String(h.readUInt32BE(0) % 1_000_000).padStart(6, "0");
}

export function generarCodigo(email: string): string {
  return codigoDe(email, Math.floor(Date.now() / FRANJA_MS));
}

/** Válido durante la franja actual y las 2 anteriores (entre 20 y 30 minutos). */
export function comprobarCodigo(email: string, codigo: string): boolean {
  const limpio = String(codigo).replace(/\D/g, "");
  if (limpio.length !== 6) return false;
  const ahora = Math.floor(Date.now() / FRANJA_MS);
  return [0, 1, 2].some((i) => {
    const c = codigoDe(email, ahora - i);
    return crypto.timingSafeEqual(Buffer.from(c), Buffer.from(limpio));
  });
}

/* ── Google: verificar el ID token en el servidor ── */

export async function verificarGoogle(credential: string): Promise<{ email: string; name: string; picture?: string } | null> {
  try {
    const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const t = await res.json();
    const aud = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    if (aud && t.aud !== aud) return null;
    if (t.email_verified !== "true" && t.email_verified !== true) return null;
    return { email: String(t.email).toLowerCase(), name: t.name ?? "", picture: t.picture };
  } catch {
    return null;
  }
}
