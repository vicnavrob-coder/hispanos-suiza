import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getStripe } from "@/lib/stripe";
import { verifyDownloadId } from "@/lib/stripe-helpers";

export const runtime = "nodejs";

// Archivos de pago: viven en descargas/ (fuera de public/) y solo salen por aquí tras comprobar el pago.
const PRODUCTOS: Record<string, { stripe: string; archivo: string; nombre: string; pagina: string }> = {
  template: {
    stripe: "template-emigrar-suiza",
    archivo: "template-emigrar-suiza-v1.0.zip",
    nombre: "template-emigrar-suiza.zip",
    pagina: "/productos/template-emigrar-suiza",
  },
  "swiss-starter-pack": {
    stripe: "swiss-starter-pack",
    archivo: "swiss-starter-pack-v1.0.zip",
    nombre: "Swiss-Starter-Pack-2027.zip",
    pagina: "/productos/swiss-starter-pack",
  },
};

/** Comprueba que hay un pago real de ese producto: por el enlace del email (?id=) o al volver de Stripe (?session_id=). */
async function pagoValido(req: NextRequest, productoStripe: string): Promise<boolean> {
  const id = req.nextUrl.searchParams.get("id");
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (id && /^[\w-]{6,80}$/.test(id)) return verifyDownloadId(id, productoStripe);
  if (sessionId && /^cs_(live|test)_[\w]+$/.test(sessionId)) {
    try {
      const s = await getStripe().checkout.sessions.retrieve(sessionId);
      return s.payment_status === "paid" && s.metadata?.product === productoStripe;
    } catch {
      return false;
    }
  }
  return false;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ producto: string }> }) {
  const { producto } = await ctx.params;
  const p = PRODUCTOS[producto];
  if (!p) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  if (!(await pagoValido(req, p.stripe))) {
    return NextResponse.redirect(new URL(`${p.pagina}?descarga=invalida`, req.url));
  }
  const zip = await readFile(path.join(process.cwd(), "descargas", p.archivo));
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${p.nombre}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
