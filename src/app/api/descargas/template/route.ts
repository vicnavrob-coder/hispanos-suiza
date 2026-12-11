import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getStripe } from "@/lib/stripe";
import { verifyDownloadId } from "@/lib/stripe-helpers";

export const runtime = "nodejs";

const PRODUCTO = "template-emigrar-suiza";
const ARCHIVO = path.join(process.cwd(), "descargas", "template-emigrar-suiza-v1.0.zip");

/** Comprueba que hay un pago real: por el enlace del email (?id=) o al volver de Stripe (?session_id=). */
async function pagoValido(req: NextRequest): Promise<boolean> {
  const id = req.nextUrl.searchParams.get("id");
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (id && /^[\w-]{6,80}$/.test(id)) return verifyDownloadId(id);
  if (sessionId && /^cs_(live|test)_[\w]+$/.test(sessionId)) {
    try {
      const s = await getStripe().checkout.sessions.retrieve(sessionId);
      return s.payment_status === "paid" && s.metadata?.product === PRODUCTO;
    } catch {
      return false;
    }
  }
  return false;
}

export async function GET(req: NextRequest) {
  if (!(await pagoValido(req))) {
    return NextResponse.redirect(new URL("/productos/template-emigrar-suiza?descarga=invalida", req.url));
  }
  const zip = await readFile(ARCHIVO);
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="template-emigrar-suiza.zip"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
