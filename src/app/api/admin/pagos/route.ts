import { NextRequest, NextResponse } from "next/server";
import { resumenPagos } from "@/lib/admin-pagos";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * GET /api/admin/pagos — compras y uso de las herramientas de pago (para el dashboard del PC).
 * Solo con ADMIN_TOKEN (cabecera Authorization: Bearer … o ?token=…). Sin token de reserva.
 */
export async function GET(req: NextRequest) {
  const admin = process.env.ADMIN_TOKEN;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || req.nextUrl.searchParams.get("token");
  if (!admin || token !== admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await resumenPagos());
  } catch (e) {
    console.error("[admin/pagos]", e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error" }, { status: 500 });
  }
}
