import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { abrir, PLAN, PRECIO_CHF, REVISOR_GRATIS } from "@/lib/revisor/caso";
import type { CasoSellado } from "../analizar/route";

export const runtime = "nodejs";

/** Crea el pago de Stripe para un caso (49 CHF). Solo viaja el id del caso, nunca sus datos. */
export async function POST(req: NextRequest) {
  if (REVISOR_GRATIS) return NextResponse.json({ error: "Ahora mismo la revisión completa es gratis." }, { status: 400 });
  try {
    const { caso } = await req.json();
    const { id } = abrir<CasoSellado>("caso", caso);
    const PERMITIDOS = ["https://hispanosensuiza.ch", "https://www.hispanosensuiza.ch", "http://localhost:3000"];
    const pedido = req.headers.get("origin") ?? "";
    const origin = PERMITIDOS.includes(pedido) ? pedido : "https://hispanosensuiza.ch";
    const pagina = `${origin}/herramientas/revisor-nominas`;

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "chf",
            unit_amount: PRECIO_CHF * 100,
            product_data: {
              name: "Revisión laboral completa + carta en alemán",
              description: "Informe detallado de tu contrato, nóminas y pagos, y carta de reclamación en alemán con su traducción.",
              tax_code: "txcd_10000000", // servicios electrónicos (obligatorio con Managed Payments)
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${pagina}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${pagina}?cancelado=1`,
      locale: "es",
      allow_promotion_codes: true,
      metadata: { plan: PLAN, caso: id, source: "hispanosensuiza.ch" },
      payment_intent_data: { metadata: { plan: PLAN, caso: id, source: "hispanosensuiza.ch" } },
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[revisor/checkout]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se ha podido iniciar el pago." }, { status: 500 });
  }
}
