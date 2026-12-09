import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getCVUsageResumen } from "@/lib/cv-usage";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Nombre legible de cada producto/plan de pago. */
const PRODUCTOS: Record<string, string> = {
  premium: "Premium (suscripción)",
  "cv-generator": "Generador de CV",
  "cv-single": "Traductor de CV (1 CV)",
  "cv-monthly": "Traductor de CV (mensual)",
  "cv-yearly": "Traductor de CV (anual)",
  "revisor-nominas": "Revisor de nóminas",
  "template-emigrar-suiza": "Template Notion: emigrar a Suiza",
  "swiss-starter-pack": "Swiss Starter Pack",
};

/**
 * GET /api/admin/pagos — compras y uso de las herramientas de pago (para el dashboard).
 * Solo con ADMIN_TOKEN (cabecera Authorization: Bearer … o ?token=…). Sin token de reserva.
 */
export async function GET(req: NextRequest) {
  const admin = process.env.ADMIN_TOKEN;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || req.nextUrl.searchParams.get("token");
  if (!admin || token !== admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const stripe = getStripe();

    // Compras completadas (las 300 más recientes)
    const compras: Array<{ fecha: string; producto: string; clave: string; importe: number; moneda: string; email: string | null; nombre: string | null; modo: string }> = [];
    for await (const s of stripe.checkout.sessions.list({ limit: 100, status: "complete" })) {
      if (s.payment_status !== "paid" && s.payment_status !== "no_payment_required") continue;
      const clave = s.metadata?.product || s.metadata?.plan || "otro";
      compras.push({
        fecha: new Date(s.created * 1000).toISOString(),
        producto: PRODUCTOS[clave] ?? clave,
        clave,
        importe: (s.amount_total ?? 0) / 100,
        moneda: (s.currency ?? "chf").toUpperCase(),
        email: s.customer_details?.email ?? s.metadata?.email ?? null,
        nombre: s.customer_details?.name ?? null,
        modo: s.mode,
      });
      if (compras.length >= 300) break;
    }

    const porProducto: Record<string, { compras: number; importe: number; ultima: string | null }> = {};
    for (const c of compras) {
      const p = (porProducto[c.producto] ??= { compras: 0, importe: 0, ultima: null });
      p.compras++;
      p.importe = Math.round((p.importe + c.importe) * 100) / 100;
      if (!p.ultima || c.fecha > p.ultima) p.ultima = c.fecha;
    }

    // Suscripciones activas por plan
    const suscripciones: Record<string, number> = {};
    for await (const sub of stripe.subscriptions.list({ status: "active", limit: 100 })) {
      const plan = PRODUCTOS[sub.metadata?.plan ?? ""] ?? sub.metadata?.plan ?? "otro";
      suscripciones[plan] = (suscripciones[plan] ?? 0) + 1;
    }

    const cv = await getCVUsageResumen().catch(() => null);

    return NextResponse.json({
      generado: new Date().toISOString(),
      totalCompras: compras.length,
      totalImporte: Math.round(compras.reduce((s, c) => s + c.importe, 0) * 100) / 100,
      porProducto,
      suscripciones,
      cvTraductor: cv,
      compras: compras.slice(0, 50),
    });
  } catch (e) {
    console.error("[admin/pagos]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error" }, { status: 500 });
  }
}
