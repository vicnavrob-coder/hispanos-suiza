import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getPost, allPosts as posts, allPosts, categorias } from "@/lib/posts";
import { BASE_URL, buildMetadata, articleSchema, breadcrumbSchema, faqSchema } from "@/lib/seo";
import RespuestaRapida from "@/components/RespuestaRapida";
import NewsletterForm from "@/components/NewsletterForm";
import BlogCTAInline from "@/components/BlogCTAInline";

/**
 * Inserta el CTA inline después del segundo <h2> del contenido
 * para captar suscriptores antes de que abandonen el artículo
 */
function insertCTAInContent(html: string): { before: string; after: string } | null {
  const h2Regex = /<h2[\s>]/gi;
  const matches = [...html.matchAll(h2Regex)];

  // Solo insertar si hay al menos 2 h2s (artículo suficientemente largo)
  if (matches.length < 2) return null;

  const insertPoint = matches[1].index;
  if (insertPoint === undefined) return null;

  return {
    before: html.slice(0, insertPoint),
    after: html.slice(insertPoint),
  };
}

type Props = PageProps<"/blog/[slug]">;

export async function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};

  const canonicalPath = post.canonicalSlug
    ? `/blog/${post.canonicalSlug}`
    : `/blog/${slug}`;

  return buildMetadata({
    title: post.titulo,
    description: post.descripcion,
    path: canonicalPath,
    ogType: "article",
    publishedTime: post.fecha,
    modifiedTime: post.fechaModificada ?? post.fecha,
    keywords: post.palabrasClave,
    // Vista previa: la imagen generada con el título (opengraph-image.tsx); las fotos de stock no correspondían al tema
    ogImage: "propia",
    noIndex: post.noIndex,
  });
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const cat = categorias.find((c) => c.slug === post.categoria);
  const relacionados = allPosts
    .filter((p) => p.slug !== post.slug && p.categoria === post.categoria)
    .slice(0, 3);
  const fecha = new Date(post.fecha).toLocaleDateString("es-ES", {
    day: "numeric", month: "long", year: "numeric",
  });

  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Blog", url: `${BASE_URL}/blog` },
      { name: cat?.label ?? post.categoria, url: `${BASE_URL}/categorias/${post.categoria}` },
      { name: post.titulo, url: `${BASE_URL}/blog/${post.slug}` },
    ]),
    articleSchema({
      titulo: post.titulo,
      descripcion: post.descripcion,
      slug: post.slug,
      fecha: post.fecha,
      fechaModificada: post.fechaModificada,
      categoria: cat?.label,
      tiempoLectura: post.tiempoLectura,
      imagen: post.imagen?.startsWith("/images/") ? `${BASE_URL}${post.imagen}` : undefined,
      autor: post.autor,
    }),
    ...(post.faq?.length ? [faqSchema(post.faq)] : []),
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Artículo principal */}
        <article className="flex-1 min-w-0">
          {/* Breadcrumb */}
          <nav className="text-sm text-gray-400 mb-6 flex items-center gap-2" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-red-700">Inicio</Link>
            <span aria-hidden>›</span>
            <Link href="/blog" className="hover:text-red-700">Blog</Link>
            <span aria-hidden>›</span>
            <Link href={`/categorias/${post.categoria}`} className="hover:text-red-700">{cat?.label}</Link>
          </nav>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm font-semibold text-red-700 bg-red-50 px-3 py-1 rounded-full">
                {cat?.icono} {cat?.label}
              </span>
              <span className="text-sm text-gray-400">{post.tiempoLectura} min de lectura</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4 leading-tight">
              {post.titulo}
            </h1>
            <p className="text-lg text-gray-500 mb-4">{post.descripcion}</p>
            <div className="flex items-center gap-3 text-sm text-gray-400 pb-6 border-b border-gray-100">
              <span>📅 {fecha}</span>
              <span>·</span>
              <span>✍️ {post.autor ?? "Equipo HispanosEnSuiza"}</span>
            </div>
          </div>

          {/* Respuesta rápida — featured snippet */}
          {post.faq?.[0] && (
            <RespuestaRapida
              pregunta={post.faq[0].pregunta}
              respuesta={post.faq[0].respuesta}
            />
          )}

          {/* Contenido con CTA inline */}
          {post.contenido ? (
            (() => {
              const split = insertCTAInContent(post.contenido);
              if (split) {
                // Artículo largo: insertar CTA en medio
                return (
                  <>
                    <div
                      className="prose max-w-none text-gray-700"
                      dangerouslySetInnerHTML={{ __html: split.before }}
                    />
                    <BlogCTAInline variant={post.categoria === "emigrar" ? "checklist" : "newsletter"} />
                    <div
                      className="prose max-w-none text-gray-700"
                      dangerouslySetInnerHTML={{ __html: split.after }}
                    />
                  </>
                );
              }
              // Artículo corto: renderizar normal
              return (
                <div
                  className="prose max-w-none text-gray-700"
                  dangerouslySetInnerHTML={{ __html: post.contenido }}
                />
              );
            })()
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
              <p className="text-amber-700 font-medium">Artículo completo próximamente.</p>
              <p className="text-amber-600 text-sm mt-1">Suscríbete para recibir una notificación cuando esté listo.</p>
            </div>
          )}

          {/* FAQ Section — si el post tiene preguntas frecuentes */}
          {post.faq?.length ? (
            <div className="mt-10 border-t border-gray-100 pt-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Preguntas frecuentes</h2>
              <div className="space-y-5">
                {post.faq.map((item, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5">
                    <h3 className="font-semibold text-gray-800 mb-2">{item.pregunta}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{item.respuesta}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* CTA final según el tema del artículo */}
          {post.categoria === "emigrar" || /(emigrar|trabajar|buscar-trabajo|encontrar-trabajo|permiso|curriculum|-cv|entrevista|mudanza|llegar|primeros)/i.test(post.slug) ? (
            <div style={{ background: "linear-gradient(135deg, #0A0A0A, #1F1F1F)" }} className="text-white rounded-2xl p-6 mt-10">
              <h3 className="font-bold text-lg mb-2" style={{ color: "#ffffff" }}>¿Quieres trabajar en Suiza?</h3>
              <p className="text-gray-300 text-sm mb-4">
                Swiss Starter Pack: guía de 39 páginas en español, CV suizo y cartas de motivación en alemán y francés, y calculadora de sueldo neto. 67 CHF, descarga inmediata.
              </p>
              <Link
                href="/productos/swiss-starter-pack"
                className="inline-block font-bold px-5 py-2.5 rounded-full transition-opacity hover:opacity-90 text-sm"
                style={{ background: "#C8102E", color: "#ffffff" }}
              >
                Ver el pack →
              </Link>
            </div>
          ) : /(baja|accidente|nomina|n\u00f3mina|salario|sueldo|horas|despido|paro|finiquito|vacaciones|jubilacion|ahv|pension|pensi\u00f3n|suva|contrato)/i.test(post.slug) || post.categoria === "trabajo" ? (
            <div style={{ background: "linear-gradient(135deg, #C8102E, #A00D24)" }} className="text-white rounded-2xl p-6 mt-10">
              <h3 className="font-bold text-lg mb-2" style={{ color: "#ffffff" }}>¿Te han pagado bien la nómina, la baja o el accidente?</h3>
              <p className="text-red-100 text-sm mb-4">
                Sube tus nóminas y el revisor las compara con la ley suiza: horas extra, vacaciones, 13.º sueldo, bajas y Suva. Te dice cuánto puedes reclamar y te prepara la carta en alemán.
              </p>
              <Link
                href="/herramientas/revisor-nominas"
                className="inline-block bg-white text-red-700 font-bold px-5 py-2.5 rounded-full hover:bg-red-50 transition-colors text-sm"
              >
                Revisar mis nóminas →
              </Link>
            </div>
          ) : (
            <div style={{ background: "linear-gradient(135deg, #C8102E, #A00D24)" }} className="text-white rounded-2xl p-6 mt-10">
              <h3 className="font-bold text-lg mb-2" style={{ color: "#ffffff" }}>¿Pagas demasiado de seguro médico?</h3>
              <p className="text-red-100 text-sm mb-4">
                José, asesor de seguros que habla español, revisa tu caso gratis: seguro médico, franquicia y seguros complementarios.
              </p>
              <Link
                href="/seguros/asesoria"
                className="inline-block bg-white text-red-700 font-bold px-5 py-2.5 rounded-full hover:bg-red-50 transition-colors text-sm"
              >
                Consulta gratuita con José →
              </Link>
            </div>
          )}
        </article>

        {/* Sidebar */}
        <aside className="w-full lg:w-72 flex-shrink-0">
          {/* Newsletter */}
          <div className="bg-gray-900 text-white rounded-2xl p-5 mb-6">
            <h3 className="font-bold mb-1" style={{ color: "#ffffff" }}>Newsletter semanal</h3>
            <p className="text-gray-400 text-xs mb-3">Lo más útil sobre vivir en Suiza, cada semana.</p>
            <NewsletterForm />
          </div>

          {/* Categorías */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 mb-6">
            <h3 className="font-bold text-gray-800 mb-3 text-sm">Categorías</h3>
            <ul className="space-y-2">
              {categorias.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/categorias/${c.slug}`}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-700 transition-colors"
                  >
                    <span>{c.icono}</span>
                    <span>{c.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Herramientas */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
            <h3 className="font-bold text-gray-800 mb-1 text-sm">🧮 Herramientas</h3>
            <p className="text-xs text-gray-500 mb-3">Calcula tu salario neto, compara ciudades y más.</p>
            <Link
              href="/herramientas"
              className="inline-block text-sm font-semibold text-blue-700 hover:underline"
            >
              Ver herramientas →
            </Link>
          </div>

          {/* Artículos relacionados */}
          {relacionados.length > 0 && (
            <div className="bg-white border border-gray-100 rounded-2xl p-5 mt-6">
              <h3 className="font-bold text-gray-800 mb-3 text-sm">Artículos relacionados</h3>
              <ul className="space-y-3">
                {relacionados.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/blog/${r.slug}`}
                      className="text-sm text-gray-700 hover:text-red-700 leading-snug block transition-colors"
                    >
                      {r.titulo}
                    </Link>
                    <span className="text-xs text-gray-400">{r.tiempoLectura} min</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
