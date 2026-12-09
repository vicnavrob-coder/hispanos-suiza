import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { COOKIE, leerSesion } from "@/lib/sesion";
import { PRECIO_CV_CHF, PRECIO_PREMIUM_CHF, PLAN_CV, PLAN_PREMIUM } from "@/lib/cv-acceso";

export const runtime = "nodejs";

/** POST { modo: "unico" | "premium" } → URL de Stripe Checkout. Necesita la sesión de la web. */
export async function POST(req: NextRequest) {
  const user = leerSesion(req.cookies.get(COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Inicia sesión para continuar.", sinSesion: true }, { status: 401 });
  try {
    const { modo } = await req.json();
    const origin = req.headers.get("origin") || "https://hispanosensuiza.ch";
    const pagina = `${origin}/herramientas/generador-cv`;
    const stripe = getStripe();
    const comun = {
      customer_email: user.email,
      success_url: `${pagina}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${pagina}?cancelado=1`,
      locale: "es" as const,
      allow_promotion_codes: true,
    };

    if (modo === "premium") {
      const session = await stripe.checkout.sessions.create({
        ...comun,
        mode: "subscription",
        line_items: [{
          price_data: {
            currency: "chf",
            unit_amount: Math.round(PRECIO_PREMIUM_CHF * 100),
            recurring: { interval: "month" },
            product_data: { name: "HispanosEnSuiza Premium", description: "CV suizos ilimitados. Cancela cuando quieras.", tax_code: "txcd_10000000" },
          },
          quantity: 1,
        }],
        metadata: { plan: PLAN_PREMIUM, email: user.email, origen: "generador-cv", source: "hispanosensuiza.ch" },
        subscription_data: { metadata: { plan: PLAN_PREMIUM, email: user.email, source: "hispanosensuiza.ch" } },
      });
      return NextResponse.json({ url: session.url });
    }

    const session = await stripe.checkout.sessions.create({
      ...comun,
      mode: "payment",
      line_items: [{
        price_data: {
          currency: "chf",
          unit_amount: Math.round(PRECIO_CV_CHF * 100),
          product_data: { name: "CV suizo profesional (1 descarga)", description: "Tu CV en formato suizo, listo para enviar.", tax_code: "txcd_10000000" },
        },
        quantity: 1,
      }],
      metadata: { plan: PLAN_CV, email: user.email, source: "hispanosensuiza.ch" },
      payment_intent_data: { metadata: { plan: PLAN_CV, email: user.email, source: "hispanosensuiza.ch" } },
    });
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[cv/checkout]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se ha podido iniciar el pago." }, { status: 500 });
  }
}
