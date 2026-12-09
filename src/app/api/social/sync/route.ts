import { NextResponse, after } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { sincronizarSiHaceFalta, FEED_TAG } from "@/lib/social-comments-feed";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/social/sync — trae comentarios nuevos de FB/IG si la última sincronización
 * tiene más de 30 minutos (si no, no hace nada: no se puede abusar). Después refresca las páginas.
 */
export async function POST() {
  after(async () => {
    if (await sincronizarSiHaceFalta(30)) {
      revalidateTag(FEED_TAG, { expire: 0 });
      revalidatePath("/historias-reales");
      revalidatePath("/blog/historias-reales");
    }
  });
  return NextResponse.json({ ok: true });
}
