/**
 * Acceso al generador de CV: Premium (comprobado en Stripe por email), CV gratis (uno por cuenta,
 * controlado en el servidor) y pagos sueltos de 6,99 CHF.
 * El CV gratis se guarda como hash del email (sin datos personales) en el Gist: cv-gratis.json
 */
import crypto from "node:crypto";
import { getStripe } from "@/lib/stripe";

export const PRECIO_CV_CHF = 6.99;
export const PRECIO_PREMIUM_CHF = 2.99;
export const PLAN_CV = "cv-generator";
export const PLAN_PREMIUM = "premium";
/** Tras pagar un CV suelto, se puede volver a descargar durante este tiempo (por si falla la descarga). */
export const MARGEN_DESCARGA_MS = 2 * 3600 * 1000;

const GIST_ID = process.env.GIST_ID ?? "7313e3a55b8f6b3c74d19427fb1f30a2";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const FILE_NAME = "cv-gratis.json";

const hashEmail = (email: string) =>
  crypto.createHash("sha256").update(`hispanos-cv:${email.trim().toLowerCase()}`).digest("hex");

/** ¿Tiene una suscripción Premium activa en Stripe (con este email)? */
export async function premiumActivo(email: string): Promise<boolean> {
  try {
    const stripe = getStripe();
    const clientes = await stripe.customers.list({ email: email.trim().toLowerCase(), limit: 10 });
    for (const c of clientes.data) {
      const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: 20 });
      if (subs.data.some((s) => (s.status === "active" || s.status === "trialing") && (s.metadata?.plan ?? PLAN_PREMIUM) === PLAN_PREMIUM)) return true;
    }
  } catch (e) {
    console.error("[cv-acceso] Stripe", e);
  }
  return false;
}

async function leerGratis(): Promise<{ usados: Record<string, string> }> {
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: { Authorization: `token ${GITHUB_TOKEN}`, Accept: "application/vnd.github.v3+json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Gist ${res.status}`);
  const content = (await res.json()).files?.[FILE_NAME]?.content;
  return content ? JSON.parse(content) : { usados: {} };
}

export async function gratisDisponible(email: string): Promise<boolean> {
  if (!GITHUB_TOKEN) return false;
  try {
    return !(await leerGratis()).usados[hashEmail(email)];
  } catch {
    return false;
  }
}

/** Gasta el CV gratis de esta cuenta. Devuelve false si ya estaba gastado o no se pudo guardar. */
export async function consumirGratis(email: string): Promise<boolean> {
  if (!GITHUB_TOKEN) return false;
  try {
    const data = await leerGratis();
    const h = hashEmail(email);
    if (data.usados[h]) return false;
    data.usados[h] = new Date().toISOString();
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: "PATCH",
      headers: { Authorization: `token ${GITHUB_TOKEN}`, "Content-Type": "application/json", Accept: "application/vnd.github.v3+json" },
      body: JSON.stringify({ files: { [FILE_NAME]: { content: JSON.stringify(data, null, 2) } } }),
    });
    return res.ok;
  } catch (e) {
    console.error("[cv-acceso] gratis", e);
    return false;
  }
}

/**
 * Comprueba la vuelta de Stripe. CV suelto: pagado y dentro del margen de descarga (se marca la primera
 * descarga en el PaymentIntent). Premium: suscripción activa.
 */
export async function verificarPagoCV(sessionId: string): Promise<{ ok: boolean; tipo?: "unico" | "premium"; error?: string }> {
  if (!sessionId.startsWith("cs_")) return { ok: false, error: "Pago no válido." };
  const stripe = getStripe();
  const s = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription", "payment_intent"] });

  if (s.metadata?.plan === PLAN_PREMIUM && s.mode === "subscription") {
    const sub = s.subscription && typeof s.subscription === "object" ? s.subscription : null;
    const activa = sub ? sub.status === "active" || sub.status === "trialing" : s.status === "complete";
    return activa ? { ok: true, tipo: "premium" } : { ok: false, error: "La suscripción no está activa." };
  }

  if (s.metadata?.plan === PLAN_CV && s.payment_status === "paid") {
    const pi = s.payment_intent && typeof s.payment_intent === "object" ? s.payment_intent : null;
    if (!pi) return { ok: true, tipo: "unico" };
    const primera = Number(pi.metadata?.cv_primera_descarga ?? 0);
    if (primera && Date.now() - primera > MARGEN_DESCARGA_MS) return { ok: false, error: "Este pago ya se usó para descargar un CV." };
    if (!primera) await stripe.paymentIntents.update(pi.id, { metadata: { ...pi.metadata, cv_primera_descarga: String(Date.now()) } });
    return { ok: true, tipo: "unico" };
  }

  return { ok: false, error: "No encontramos el pago." };
}
