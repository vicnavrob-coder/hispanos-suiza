import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import CreditoFoto from "@/components/CreditoFoto";
import { ciudades, type Region } from "@/lib/ciudades";
import { BASE_URL, buildMetadata, breadcrumbSchema, itemListSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: `Dónde vivir en Suiza: ${ciudades.length} ciudades explicadas en español`,
  description: `Guías de ${ciudades.length} ciudades suizas para hispanohablantes: barrios con su alquiler, trámites al llegar, trabajo, consulados y comunidad hispana. Cada dato con su fuente.`,
  path: "/ciudades",
  keywords: ["ciudades suiza hispanohablantes", "donde vivir suiza", "mejores ciudades suiza espanoles", "comparar ciudades suiza", "vivir en suiza ciudades"],
});

const REGIONES: { id: Region; titulo: string; texto: string }[] = [
  { id: "alemana", titulo: "Suiza alemana", texto: "Dos tercios de los empleos del país. Se escribe en alemán, pero en la calle se habla suizo-alemán." },
  { id: "francesa", titulo: "Suiza francesa (Romandía)", texto: "Francés en todo: la región más fácil para empezar si ya lo hablas o lo estás aprendiendo." },
  { id: "bilingüe", titulo: "Ciudades bilingües", texto: "Alemán y francés conviven en la calle, en la escuela y en la administración." },
  { id: "italiana", titulo: "Suiza italiana", texto: "Italiano: el idioma más cercano al español, con clima más suave." },
];

export default function CiudadesPage() {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Ciudades", url: `${BASE_URL}/ciudades` },
    ]),
    itemListSchema(ciudades.map((c) => ({ name: `Vivir en ${c.nombre}`, url: `${BASE_URL}/ciudades/${c.slug}`, description: c.descripcion }))),
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <nav className="text-sm text-gray-400 mb-6 flex items-center gap-2" aria-label="Breadcrumb">
        <Link href="/">Inicio</Link>
        <span aria-hidden>›</span>
        <span className="text-gray-600">Ciudades</span>
      </nav>

      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-bold mb-3">¿Dónde vivir en Suiza?</h1>
        <p className="text-gray-600">
          {ciudades.length} ciudades explicadas para quien llega desde España o Latinoamérica: barrios con su alquiler, dónde registrarte,
          cuánto cuesta el mes, quién contrata, el consulado que te toca y dónde está la comunidad hispana.
        </p>
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-2 mb-8 -mx-4 px-4" aria-label="Regiones">
        {REGIONES.map((r) => (
          <a key={r.id} href={`#${r.id}`} className="shrink-0 text-sm font-semibold px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700">
            {r.titulo} ({ciudades.filter((c) => c.region === r.id).length})
          </a>
        ))}
      </nav>

      {REGIONES.map((r) => {
        const lista = ciudades.filter((c) => c.region === r.id);
        if (!lista.length) return null;
        return (
          <section key={r.id} id={r.id} className="mb-12 scroll-mt-24">
            <h2 className="text-2xl font-bold mb-1">{r.titulo}</h2>
            <p className="text-gray-500 text-sm mb-5">{r.texto}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {lista.map((c) => (
                <Link key={c.slug} href={`/ciudades/${c.slug}`} className="group bg-white border border-gray-100 rounded-2xl overflow-hidden text-gray-800 hover:shadow-md transition-shadow">
                  <div className="relative h-44 overflow-hidden">
                    <Image src={c.imagen} alt={`${c.nombre}, Suiza`} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 100vw, 33vw" />
                    <CreditoFoto src={c.imagen} posicion="arriba-derecha" enlace={false} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <div className="absolute bottom-3 left-4 text-white">
                      <div className="font-bold text-lg">{c.nombre}</div>
                      <div className="text-xs text-gray-200">{c.canton}</div>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-sm text-gray-600 mb-3 line-clamp-3">{c.descripcion}</p>
                    <dl className="grid grid-cols-2 gap-2 text-xs">
                      {c.detalle.poblacion && (
                        <div><dt className="text-gray-400">Habitantes</dt><dd className="font-semibold">{new Intl.NumberFormat("de-CH").format(c.detalle.poblacion.valor)}</dd></div>
                      )}
                      {c.alquiler3hab && (
                        <div><dt className="text-gray-400">Piso 3,5 hab.</dt><dd className="font-semibold">{c.alquiler3hab}</dd></div>
                      )}
                    </dl>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <div className="bg-gray-900 text-white rounded-2xl p-8 text-center">
        <h2 className="text-xl font-bold mb-2">¿Dudas entre dos?</h2>
        <p className="text-gray-300 text-sm mb-5 max-w-md mx-auto">Compara alquiler, impuestos y lo que te queda a final de mes.</p>
        <Link href="/herramientas/comparador-ciudades" className="inline-block text-white font-bold px-6 py-3 rounded-full" style={{ background: "#C8102E" }}>
          Comparar ciudades →
        </Link>
      </div>
    </div>
  );
}
