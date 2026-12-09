import Link from "next/link";
import type { HistoriaComunidad, SocialComment } from "@/lib/historias-comunidad";
import { after } from "next/server";
import { getFeedComments, sincronizarSiHaceFalta } from "@/lib/social-comments-feed";
import { URL_RED } from "@/lib/redes";

interface SidebarComment {
  id: string;
  platform: SocialComment["platform"];
  authorName: string;
  message: string;
  createdAt: string;
  href: string;
  external: boolean;
  contexto?: string;
}

/**
 * Columna lateral con los últimos comentarios de Facebook e Instagram
 * (feed global guardado por el cron + comentarios de historias).
 */
export default async function SocialCommentsSidebar({
  historiasComunidad,
}: {
  historiasComunidad: HistoriaComunidad[];
}) {
  // Comentarios de redes sociales (guardados por el cron)
  const feedComments = await getFeedComments();
  // Traer comentarios nuevos en segundo plano si la última sincronización tiene más de 30 min
  after(() => sincronizarSiHaceFalta(30));
  const historiaComments: SidebarComment[] = historiasComunidad.flatMap(h =>
    (h.socialComments ?? []).map(c => ({
      id: c.id,
      platform: c.platform,
      authorName: c.authorName,
      message: c.message,
      createdAt: c.createdAt,
      href: `/historias-reales/${h.slug}`,
      external: false,
      contexto: h.titulo,
    }))
  );
  const seen = new Set(historiaComments.map(c => c.id));
  const allComments: SidebarComment[] = [
    ...historiaComments,
    ...feedComments
      .filter(c => !seen.has(c.id))
      .map(c => ({
        id: c.id,
        platform: c.platform,
        authorName: c.authorName,
        message: c.message,
        createdAt: c.createdAt,
        href: c.postUrl ?? (c.platform === "instagram" ? URL_RED.instagram : URL_RED.facebook),
        external: true,
        contexto: c.postExcerpt,
      })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const avatarClass = (platform: SidebarComment["platform"]) =>
    platform === "instagram" ? "bg-gradient-to-br from-purple-500 to-pink-500" : "bg-blue-600";

  return (
    <>
      {/* Móvil: tira horizontal deslizable encima del feed */}
      {allComments.length > 0 && (
        <section className="lg:hidden order-first -mx-3 sm:-mx-4" aria-label="Comentarios en redes">
          <div className="flex items-center justify-between px-3 sm:px-4 mb-2">
            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
              <span>💬</span> Comentarios en redes
            </h2>
            <span className="text-[11px] text-gray-400">Desliza →</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-hide px-3 sm:px-4 pb-1">
            {allComments.map((comment) => (
              <Link
                key={comment.id}
                href={comment.href}
                {...(comment.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="snap-start flex-shrink-0 w-[75%] max-w-[280px] bg-white rounded-xl border border-gray-200 shadow-sm p-3 active:bg-gray-50"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 ${avatarClass(comment.platform)}`}>
                    {comment.platform === "instagram" ? "IG" : "FB"}
                  </div>
                  <p className="text-xs font-medium text-gray-800 truncate">{comment.authorName}</p>
                </div>
                <p className="text-[13px] leading-snug text-gray-700 line-clamp-3">{comment.message}</p>
                {comment.contexto && (
                  <p className="text-[10px] text-gray-400 mt-1.5 truncate">En: {comment.contexto}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Escritorio: columna lateral fija */}
    <aside className="hidden lg:block lg:w-80 flex-shrink-0">
      <div className="lg:sticky lg:top-24">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3">
            <h2 className="text-white font-bold flex items-center gap-2">
              <span>💬</span> Comentarios en redes
            </h2>
            <p className="text-blue-100 text-xs mt-0.5">Lo que dice la comunidad en FB e IG</p>
          </div>

          {allComments.length > 0 ? (
            <div className="divide-y divide-gray-100">
              {allComments.map((comment) => (
                <Link
                  key={comment.id}
                  href={comment.href}
                  {...(comment.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="block p-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${
                        comment.platform === "instagram"
                          ? "bg-gradient-to-br from-purple-500 to-pink-500"
                          : "bg-blue-600"
                      }`}
                    >
                      {comment.platform === "instagram" ? "IG" : "FB"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{comment.authorName}</p>
                      <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">{comment.message}</p>
                      {comment.contexto && (
                        <p className="text-[10px] text-gray-400 mt-1 truncate">
                          En: {comment.contexto}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center">
              <div className="text-3xl mb-2">🌐</div>
              <p className="text-sm text-gray-500">
                Los comentarios de Facebook e Instagram aparecerán aquí
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Síguenos en redes para participar
              </p>
            </div>
          )}

          {/* Links a redes */}
          <div className="bg-gray-50 px-4 py-3 flex justify-center gap-4">
            <a
              href={URL_RED.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Facebook
            </a>
            <a
              href={URL_RED.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-pink-600 hover:text-pink-700 text-sm font-medium"
            >
              Instagram
            </a>
          </div>
        </div>
      </div>
    </aside>
    </>
  );
}
