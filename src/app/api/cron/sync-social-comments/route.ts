import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getHistoriasWithSocialPosts, addSocialComments, HISTORIAS_TAG } from "@/lib/historias-comunidad";
import { getAllSocialComments } from "@/lib/social-media";
import { syncFeedComments, FEED_TAG } from "@/lib/social-comments-feed";
import { repararPublicacionesPendientes } from "@/lib/rrss-reparar";
import { purgarCVsAntiguos } from "@/lib/cv-queue";

export const runtime = "nodejs";
export const maxDuration = 180;

const CRON_SECRET = process.env.CRON_SECRET ?? "";

export async function GET(req: NextRequest) {
  // ── Authentication ──
  const authHeader = req.headers.get("authorization");
  const secretParam = req.nextUrl.searchParams.get("secret");
  const isAuthorized =
    (authHeader === `Bearer ${CRON_SECRET}`) ||
    (secretParam && secretParam === CRON_SECRET);

  if (!CRON_SECRET || !isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ── 0. Feed global: comentarios de todas las publicaciones recientes de FB/IG ──
    // Retención de datos: borrar los datos personales de CV procesados hace más de 7 días
    const cvsPurgados = await purgarCVsAntiguos().catch(() => 0);
    if (cvsPurgados) console.log(`[sync-comments] CV purgados: ${cvsPurgados}`);

    const feed = await syncFeedComments();
    console.log(`[sync-comments] 🌐 Feed global: +${feed.added} (total ${feed.total})`, feed);
    if (feed.added > 0) revalidateTag(FEED_TAG, { expire: 0 });

    // Publicar en las redes que falten las historias recientes (sin duplicar)
    const reparacion = await repararPublicacionesPendientes();
    if (reparacion.enlazadas || reparacion.publicadas) revalidateTag(HISTORIAS_TAG, { expire: 0 });
    console.log(`[sync-comments] Reparación RRSS`, reparacion);

    // ── 1. Obtener historias con posts en redes sociales ──
    const historias = await getHistoriasWithSocialPosts();

    if (historias.length === 0) {
      return NextResponse.json({
        success: true,
        feed,
        message: "No hay historias con posts en redes sociales",
        synced: 0,
      });
    }

    console.log(`[sync-comments] 🔄 Sincronizando comentarios de ${historias.length} historias`);

    let totalAdded = 0;
    const results: Array<{ id: string; titulo: string; added: number; total: number }> = [];

    // ── 2. Para cada historia, obtener y guardar comentarios ──
    for (const historia of historias) {
      if (!historia.socialPosts) continue;

      const comments = await getAllSocialComments(historia.socialPosts);

      if (comments.length > 0) {
        const { added, total } = await addSocialComments(historia.id, comments);
        totalAdded += added;

        if (added > 0) {
          results.push({
            id: historia.id,
            titulo: historia.titulo,
            added,
            total,
          });
          console.log(`[sync-comments] ✅ ${historia.titulo}: +${added} comentarios (total: ${total})`);
        }
      }

      // Delay para evitar rate limiting de APIs
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    if (totalAdded > 0) revalidateTag(HISTORIAS_TAG, { expire: 0 });

    console.log(`[sync-comments] ✅ Sincronización completada: ${totalAdded} nuevos comentarios`);

    return NextResponse.json({
      success: true,
      feed,
      historiasChecked: historias.length,
      newCommentsAdded: totalAdded,
      details: results,
    });

  } catch (error) {
    console.error("[sync-comments] ❌ Error:", error);
    return NextResponse.json({
      error: "Failed to sync comments",
      details: String(error),
    }, { status: 500 });
  }
}
