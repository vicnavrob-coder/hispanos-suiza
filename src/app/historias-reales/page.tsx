import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata, BASE_URL, breadcrumbSchema } from "@/lib/seo";
import { getHistorias, type SocialComment } from "@/lib/historias-comunidad";
import HistoriasFeed from "@/components/HistoriasFeed";
import HistoriaCard from "@/components/HistoriaCard";
import { getFeedComments } from "@/lib/social-comments-feed";

export const metadata: Metadata = buildMetadata({
  title: "Historias reales — Comunidad de hispanohablantes en Suiza",
  description: "Historias reales de españoles y latinoamericanos que viven en Suiza. Comparte tu experiencia y lee lo que otros han vivido.",
  path: "/historias-reales",
  ogImage: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=85&auto=format&fit=crop",
  keywords: [
    "historias reales suiza", "experiencias españoles suiza", "vivir en suiza testimonios",
    "comunidad hispana suiza", "expatriados suiza experiencias",
  ],
});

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

// Historias destacadas (ejemplos)
const historiasDestacadas = [
  {
    nombre: "Carlos G.",
    origen: "Valencia, España",
    ciudad: "Zúrich",
    trabajo: "Ingeniero de software",
    anio: "2024",
    resumen: "Llegué sin hablar alemán, con un contrato de trabajo y €2.000 en el bolsillo.",
    extracto: "El mayor error fue no contratar el seguro médico la primera semana. Pensé que tenía 3 meses, pero si tienes cualquier problema de salud, la aseguradora aplica retroactividad.",
    tags: ["seguro médico", "Zúrich"],
  },
  {
    nombre: "María F.",
    origen: "Bogotá, Colombia",
    ciudad: "Ginebra",
    trabajo: "Traductora freelance",
    anio: "2023",
    resumen: "Vine con visa de turista, conseguí trabajo en 6 semanas y regularicé mi situación.",
    extracto: "Muchos me decían que era imposible regularizarse una vez dentro. No es verdad, pero hay que hacerlo muy bien.",
    tags: ["latinoamericana", "Ginebra", "visado"],
  },
];

export default async function HistoriasRealesPage() {
  const historiasComunidad = await getHistorias() ?? [];

  // Comentarios de redes sociales (guardados por el cron)
  const feedComments = await getFeedComments();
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
        href: c.postUrl ?? (c.platform === "instagram" ? "https://instagram.com/hispanosensuiza" : "https://facebook.com/hispanosensuiza"),
        external: true,
        contexto: c.postExcerpt,
      })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const schema = breadcrumbSchema([
    { name: "Inicio", url: BASE_URL },
    { name: "Historias reales", url: `${BASE_URL}/historias-reales` },
  ]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-0.5 sm:mb-1">Historias de la comunidad</h1>
        <p className="text-gray-500 text-xs sm:text-sm">
          Experiencias reales de hispanohablantes en Suiza. Comparte la tuya.
        </p>
      </div>

      {/* Layout de dos columnas en desktop */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Columna principal */}
        <div className="flex-1 max-w-2xl">
          {/* Feed principal - Muro tipo Facebook */}
          <HistoriasFeed initialHistorias={historiasComunidad} />

          {/* Separador */}
          <div className="my-8 sm:my-10 flex items-center gap-3 sm:gap-4">
            <div className="flex-1 h-px bg-gray-200"></div>
            <span className="text-xs sm:text-sm text-gray-400 whitespace-nowrap">Historias destacadas</span>
            <div className="flex-1 h-px bg-gray-200"></div>
          </div>

          {/* Historias destacadas (ejemplos) */}
          <div className="space-y-3 sm:space-y-4">
            {historiasDestacadas.map((historia, i) => (
              <HistoriaCard key={`destacada-${i}`} historia={historia} variant="compact" />
            ))}
          </div>
        </div>

        {/* Columna lateral - Comentarios de redes sociales */}
        <aside className="lg:w-80 flex-shrink-0">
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
                  href="https://facebook.com/hispanosensuiza"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  Facebook
                </a>
                <a
                  href="https://instagram.com/hispanosensuiza"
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
      </div>
    </div>
  );
}
