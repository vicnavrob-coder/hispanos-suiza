/**
 * Casos del revisor laboral SIN guardarlos en el servidor.
 *
 * Los datos del usuario (documentos leídos, expediente, resultado) viajan cifrados
 * (AES-256-GCM) entre su navegador y la API. El servidor no guarda nada personal:
 * solo un registro interno anónimo (registro.ts). Los tokens caducan a los 30 días.
 */
import crypto from "node:crypto";
import { getStripe } from "@/lib/stripe";
import { REVISOR_GRATIS } from "./config";

export const CADUCIDAD_DIAS = 30;
export { PRECIO_CHF, REVISOR_GRATIS } from "./config";
export const PLAN = "revisor-nominas";

function clave(): Buffer {
  const secreto = process.env.REVISOR_SECRET || process.env.STRIPE_WEBHOOK_SECRET || process.env.CRON_SECRET;
  if (!secreto) throw new Error("Falta REVISOR_SECRET para cifrar los casos.");
  return Buffer.from(crypto.hkdfSync("sha256", secreto, "hispanosensuiza", "revisor-laboral-v1", 32));
}

/** Cifra un objeto y lo devuelve como texto base64url. */
export function sellar(tipo: string, datos: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", clave(), iv);
  cipher.setAAD(Buffer.from(tipo));
  const json = JSON.stringify({ t: Date.now(), d: datos });
  const enc = Buffer.concat([cipher.update(json, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}

/** Descifra un token de `sellar`. Lanza un error si está manipulado o caducado. */
export function abrir<T>(tipo: string, token: unknown): T {
  if (typeof token !== "string" || token.length < 40) throw new Error("Caso no válido.");
  const buf = Buffer.from(token, "base64url");
  const decipher = crypto.createDecipheriv("aes-256-gcm", clave(), buf.subarray(0, 12));
  decipher.setAAD(Buffer.from(tipo));
  decipher.setAuthTag(buf.subarray(12, 28));
  let json: string;
  try {
    json = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Caso no válido.");
  }
  const { t, d } = JSON.parse(json) as { t: number; d: T };
  if (Date.now() - t > CADUCIDAD_DIAS * 86_400_000) throw new Error("Este caso ha caducado. Vuelve a subir los documentos.");
  return d;
}

export function nuevoId(): string {
  return `rv_${Date.now().toString(36)}_${crypto.randomBytes(4).toString("hex")}`;
}

/** ¿Ha pagado este caso? (sesión de Stripe pagada para este id, o token de administrador). */
export async function estaPagado(casoId: string, sessionId?: unknown, adminToken?: unknown): Promise<boolean> {
  if (REVISOR_GRATIS) return true;
  const admin = process.env.ADMIN_TOKEN;
  if (admin && typeof adminToken === "string" && adminToken.length > 0 && adminToken === admin) return true;
  if (typeof sessionId !== "string" || !sessionId.startsWith("cs_")) return false;
  try {
    const s = await getStripe().checkout.sessions.retrieve(sessionId);
    return s.payment_status === "paid" && s.metadata?.plan === PLAN && s.metadata?.caso === casoId;
  } catch {
    return false;
  }
}
