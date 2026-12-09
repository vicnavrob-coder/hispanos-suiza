import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { extraerDocumento, type Categoria } from "@/lib/revisor/extraer";
import { sellar } from "@/lib/revisor/caso";

export const runtime = "nodejs";
export const maxDuration = 300;

const CATEGORIAS: Categoria[] = ["contrato", "accidente", "nomina", "banco", "certificado"];
const MIMES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024; // límite de Vercel: 4,5 MB por petición

// Freno básico contra abusos (por instancia): 40 documentos por IP y hora.
const usos = new Map<string, number[]>();
function demasiados(ip: string) {
  const ahora = Date.now();
  const lista = (usos.get(ip) ?? []).filter((t) => ahora - t < 3_600_000);
  lista.push(ahora);
  usos.set(ip, lista);
  return lista.length > 40;
}

/** Lee UN documento y lo devuelve cifrado (el servidor no guarda nada). */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (demasiados(ip)) return NextResponse.json({ error: "Demasiados documentos en poco tiempo. Prueba dentro de una hora." }, { status: 429 });

  try {
    const form = await req.formData();
    const archivo = form.get("archivo");
    const categoria = String(form.get("categoria") ?? "") as Categoria;
    if (form.get("consentimiento") !== "si") return NextResponse.json({ error: "Falta el consentimiento." }, { status: 400 });
    if (!(archivo instanceof File)) return NextResponse.json({ error: "Falta el archivo." }, { status: 400 });
    if (!CATEGORIAS.includes(categoria)) return NextResponse.json({ error: "Casilla no válida." }, { status: 400 });
    if (!MIMES.includes(archivo.type)) return NextResponse.json({ error: `${archivo.name}: usa PDF, JPG, PNG o WEBP.` }, { status: 400 });
    if (archivo.size > MAX_BYTES) return NextResponse.json({ error: `${archivo.name} pesa más de 4 MB.` }, { status: 400 });

    const doc = await extraerDocumento(new Anthropic(), {
      nombre: archivo.name,
      mime: archivo.type,
      datos: Buffer.from(await archivo.arrayBuffer()),
      categoria,
    });

    return NextResponse.json({
      doc: sellar("doc", { categoria, doc }),
      resumen: doc.resumen,
      dudas: doc.dudas,
    });
  } catch (e) {
    console.error("[revisor/extraer]", e);
    const msg = e instanceof Error ? e.message : "Error leyendo el documento.";
    return NextResponse.json({ error: msg.startsWith("El modelo") || msg.startsWith("No se pudo") || msg.startsWith("Documento") || msg.startsWith("Formato") ? msg : "No se ha podido leer el documento. Prueba con otra foto o PDF." }, { status: 500 });
  }
}
