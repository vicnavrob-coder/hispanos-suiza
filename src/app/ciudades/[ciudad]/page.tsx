import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import CreditoFoto from "@/components/CreditoFoto";
import Oferta from "@/components/Oferta";
import NewsletterForm from "@/components/NewsletterForm";
import { ciudades, getCiudad, corto } from "@/lib/ciudades";
import { allPosts } from "@/lib/posts";
import { BASE_URL, buildMetadata, breadcrumbSchema, faqSchema } from "@/lib/seo";

type Props = PageProps<"/ciudades/[ciudad]">;

export async function generateStaticParams() {
  return ciudades.map((c) => ({ ciudad: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { ciudad } = await params;
  const c = getCiudad(ciudad);
  if (!c) return {};
  return buildMetadata({
    title: `Vivir en ${c.nombre}: barrios, alquiler y trabajo`,
    description: c.seoDescription ?? c.descripcion,
    path: `/ciudades/${ciudad}`,
    ogImage: c.imagen.startsWith("/") ? `${BASE_URL}${c.imagen}` : c.imagen,
    keywords: c.keywords,
  });
}

const fmt = (n: number) => new Intl.NumberFormat("de-CH").format(n);
const dominio = (url?: string | null) => {
  if (!url) return "";
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

const ETIQUETA_COSTE: Record<string, string> = {
  alquiler: "Alquiler",
  seguroMedico: "Seguro médico",
  transporte: "Transporte",
  comida: "Comida",
  guarderia: "Guardería",
  otros: "Otros gastos",
};

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 mb-12">
      <h2 className="text-2xl font-bold mb-4">{titulo}</h2>
      {children}
    </section>
  );
}

function EnlaceExt({ href, children }: { href?: string | null; children: ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 decoration-gray-300 hover:decoration-current">
      {children}
    </a>
  );
}

function Fuente({ url }: { url?: string | null }) {
  const urls = (url ?? "").split(/\s*;\s*/).filter((u) => /^https?:\/\//.test(u));
  if (!urls.length) return null;
  return (
    <span className="text-xs text-gray-400">
      {" "}· {urls.length > 1 ? "Fuentes" : "Fuente"}:{" "}
      {urls.map((u, i) => (
        <span key={u}>{i > 0 && ", "}<a href={u} target="_blank" rel="noopener noreferrer" className="underline">{dominio(u)}</a></span>
      ))}
    </span>
  );
}

function Desglose({ titulo, datos }: { titulo: string; datos: Record<string, number> }) {
  const partes = Object.entries(datos).filter(([k, v]) => k !== "total" && typeof v === "number" && v > 0);
  const total = datos.total ?? partes.reduce((s, [, v]) => s + v, 0);
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5">
      <div className="flex items-baseline justify-between gap-3 mb-4">
        <h3 className="font-bold">{titulo}</h3>
        <div className="text-xl font-bold whitespace-nowrap" style={{ color: "var(--rojo)" }}>{fmt(total)} CHF<span className="text-xs text-gray-400 font-normal">/mes</span></div>
      </div>
      <ul className="space-y-2.5">
        {partes.map(([k, v]) => (
          <li key={k}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-600">{ETIQUETA_COSTE[k] ?? k}</span>
              <span className="font-semibold">{fmt(v)} CHF</span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${Math.round((v / total) * 100)}%`, background: "var(--rojo)" }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function CiudadPage({ params }: Props) {
  const { ciudad } = await params;
  const c = getCiudad(ciudad);
  if (!c) notFound();
  const d = c.detalle;

  const articulos = allPosts
    .filter((p) => p.slug.includes(ciudad) || (p.palabrasClave ?? []).some((k) => k.toLowerCase().includes(c.nombre.toLowerCase())))
    .slice(0, 4);

  const faqs = (d.faqs ?? []).map((f) => ({ pregunta: f.q, respuesta: f.a }));
  const com = d.comunidad;
  const hayComunidad = !!(com && (com.consuladoEspana || com.consuladosLatam?.length || com.misionCatolicaEspanol || com.asociaciones?.length || com.tiendas?.length || com.alce));

  const indice = [
    { id: "vivir", t: `Cómo es vivir en ${c.nombre}` },
    d.barrios?.length ? { id: "barrios", t: "Barrios" } : null,
    d.alquiler || d.costeMensual ? { id: "coste", t: "Alquiler y coste de vida" } : null,
    d.trabajo ? { id: "trabajo", t: "Trabajo" } : null,
    { id: "tramites", t: "Al llegar: trámites" },
    hayComunidad ? { id: "comunidad", t: "Comunidad hispana" } : null,
    d.colegios ? { id: "colegios", t: "Colegios" } : null,
    d.ocio?.length ? { id: "ocio", t: "Ocio y tiempo libre" } : null,
    d.erroresTipicos?.length ? { id: "errores", t: "Lo que sorprende al llegar" } : null,
    faqs.length ? { id: "faqs", t: "Preguntas frecuentes" } : null,
  ].filter(Boolean) as { id: string; t: string }[];

  const datosClave = [
    d.poblacion ? { l: "Población", v: `${fmt(d.poblacion.valor)} hab.`, n: d.poblacion.año ? `(${d.poblacion.año})` : "" } : null,
    d.extranjerosPct ? { l: "Extranjeros", v: `${String(d.extranjerosPct.valor).replace(".", ",")} %`, n: "" } : null,
    { l: "Idioma", v: c.idioma, n: "" },
    c.alquiler3hab ? { l: "Piso 3,5 hab.", v: `${c.alquiler3hab}/mes`, n: "" } : null,
    d.trabajo?.salarioMediano ? { l: "Salario mediano", v: `${corto(d.trabajo.salarioMediano.valor)}/mes`, n: corto(d.trabajo.salarioMediano.ambito) ?? "" } : null,
    d.trabajo?.paro ? { l: "Paro", v: d.trabajo.paro.valor.match(/[\d.,]+\s*%/)?.[0] ?? d.trabajo.paro.valor, n: d.trabajo.paro.fecha ?? "" } : null,
  ].filter(Boolean) as { l: string; v: string; n: string }[];

  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Ciudades", url: `${BASE_URL}/ciudades` },
      { name: c.nombre, url: `${BASE_URL}/ciudades/${ciudad}` },
    ]),
    ...(faqs.length ? [faqSchema(faqs)] : []),
    {
      "@context": "https://schema.org",
      "@type": "City",
      name: c.nombre,
      description: c.descripcion,
      url: `${BASE_URL}/ciudades/${ciudad}`,
      containedInPlace: { "@type": "Country", name: "Suiza" },
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-10">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      <nav className="text-sm text-gray-400 mb-5 flex items-center gap-2" aria-label="Breadcrumb">
        <Link href="/">Inicio</Link>
        <span aria-hidden>›</span>
        <Link href="/ciudades">Ciudades</Link>
        <span aria-hidden>›</span>
        <span className="text-gray-600">{c.nombre}</span>
      </nav>

      {/* Cabecera */}
      <div className="relative rounded-2xl overflow-hidden mb-6 h-64 md:h-96 text-white">
        <Image src={c.imagen} alt={`Vista de ${c.nombre}, Suiza`} fill className="object-cover" priority sizes="(max-width: 1200px) 100vw, 1200px" />
        <CreditoFoto src={c.imagen} posicion="arriba-derecha" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="absolute bottom-0 left-0 p-5 md:p-8 max-w-3xl">
          <p className="text-sm text-gray-200 mb-1">{c.canton} · {c.idioma}</p>
          <h1 className="text-3xl md:text-5xl font-bold">Vivir en {c.nombre}</h1>
        </div>
      </div>

      <p className="text-base md:text-lg text-gray-700 leading-relaxed mb-6 max-w-3xl">{c.descripcion}</p>

      {/* Datos clave */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {datosClave.map((x) => (
          <div key={x.l} className="bg-white border border-gray-100 rounded-xl p-3">
            <div className="text-xs text-gray-400">{x.l}</div>
            <div className="font-bold text-sm leading-snug">{x.v}</div>
            {x.n && <div className="text-[11px] text-gray-400">{x.n}</div>}
          </div>
        ))}
      </div>

      {/* Índice en móvil */}
      <nav className="lg:hidden -mx-4 px-4 mb-8 flex gap-2 overflow-x-auto pb-2" aria-label="Índice">
        {indice.map((i) => (
          <a key={i.id} href={`#${i.id}`} className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-gray-200 text-gray-700">{i.t}</a>
        ))}
      </nav>

      <div className="flex flex-col lg:flex-row gap-10">
        <div className="flex-1 min-w-0">
          <Seccion id="vivir" titulo={`Cómo es vivir en ${c.nombre}`}>
            <div className="prose max-w-none">
              {d.descripcionLarga.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
            </div>
            {d.hispanos?.texto && (
              <p className="text-sm text-gray-600 mt-4 bg-amber-50 border border-amber-100 rounded-xl p-4">
                <strong>Hispanos en {c.nombre}:</strong> {d.hispanos.texto}<Fuente url={d.hispanos.fuente} />
              </p>
            )}
            {(d.pros?.length || d.contras?.length) ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                <div className="bg-green-50 border border-green-100 rounded-xl p-5">
                  <h3 className="font-bold mb-3">A favor</h3>
                  <ul className="space-y-2">{(d.pros ?? []).map((x, i) => <li key={i} className="text-sm text-gray-700 flex gap-2"><span className="text-green-600 shrink-0">+</span>{x}</li>)}</ul>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-5">
                  <h3 className="font-bold mb-3">En contra</h3>
                  <ul className="space-y-2">{(d.contras ?? []).map((x, i) => <li key={i} className="text-sm text-gray-700 flex gap-2"><span className="text-red-500 shrink-0">–</span>{x}</li>)}</ul>
                </div>
              </div>
            ) : null}
            {d.clima && <p className="text-sm text-gray-600 mt-4"><strong>Clima:</strong> {d.clima}</p>}
          </Seccion>

          {d.barrios?.length > 0 && (
            <Seccion id="barrios" titulo={`Barrios y zonas de ${c.nombre}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {d.barrios.map((b) => (
                  <div key={b.nombre} className="bg-white border border-gray-100 rounded-xl p-4">
                    <h3 className="font-bold">{b.nombre}</h3>
                    {b.alquiler3_5 && (
                      <p className="text-xs font-semibold mb-1" style={{ color: "var(--rojo)" }} title={b.alquiler3_5}>
                        {corto(b.alquiler3_5)}/mes
                      </p>
                    )}
                    <p className="text-sm text-gray-600">{b.perfil}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
                      {b.paraQuien && <span><strong>Para:</strong> {b.paraQuien}</span>}
                      {b.transporte && <span><strong>Transporte:</strong> {b.transporte}</span>}
                    </div>
                  </div>
                ))}
              </div>
              {d.barrios.some((b) => b.alquiler3_5) && <p className="text-xs text-gray-400 mt-2">El importe de cada barrio es el alquiler orientativo de un piso de 3,5 habitaciones.</p>}
            </Seccion>
          )}

          {(d.alquiler || d.costeMensual) && (
            <Seccion id="coste" titulo="Alquiler y coste de vida">
              {d.alquiler && (
                <div className="bg-white border border-gray-100 rounded-xl overflow-hidden mb-4">
                  <table className="w-full text-sm">
                    <tbody>
                      {[
                        ["Habitación en piso compartido", d.alquiler.habitacionCompartida],
                        ["Piso de 2,5 habitaciones", d.alquiler["2.5hab"]],
                        ["Piso de 3,5 habitaciones", d.alquiler["3.5hab"]],
                        ["Piso de 4,5 habitaciones", d.alquiler["4.5hab"]],
                      ].filter(([, v]) => v).map(([k, v]) => (
                        <tr key={k} className="border-b border-gray-50 last:border-0">
                          <td className="p-3 align-top">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="text-gray-600">{k}</span>
                              <span className="font-semibold text-right whitespace-nowrap">{corto(v) ?? v}</span>
                            </div>
                            {corto(v) && corto(v) !== v && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{v}</p>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {d.alquiler?.notas && <p className="text-sm text-gray-600 mb-2">{d.alquiler.notas}<Fuente url={d.alquiler.fuente} /></p>}
              <p className="text-xs text-gray-500 mb-6">En Suiza la cocina cuenta como media habitación: un «3,5 habitaciones» tiene salón y dos dormitorios.</p>
              {d.costeMensual && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {d.costeMensual.personaSola && <Desglose titulo="Persona sola" datos={d.costeMensual.personaSola} />}
                    {d.costeMensual.familia4 && <Desglose titulo="Familia (2 adultos, 2 niños)" datos={d.costeMensual.familia4} />}
                  </div>
                  {d.costeMensual.notas && <p className="text-xs text-gray-500 mt-3">{d.costeMensual.notas}</p>}
                </>
              )}
              <Link href="/herramientas/salario-neto" className="inline-block mt-4 text-sm font-semibold">Calcula cuánto te queda neto →</Link>
              <Oferta tipo="plantilla" className="mt-6" />
            </Seccion>
          )}

          {d.trabajo && (
            <Seccion id="trabajo" titulo={`Trabajar en ${c.nombre}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {d.trabajo.sectores?.length ? (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-2">Sectores con más empleo</h3>
                    <ul className="text-sm text-gray-600 space-y-1 list-disc pl-4">{d.trabajo.sectores.map((s) => <li key={s}>{s}</li>)}</ul>
                  </div>
                ) : null}
                {d.trabajo.empleadores?.length ? (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-2">Grandes empleadores</h3>
                    <ul className="text-sm text-gray-600 space-y-1">{d.trabajo.empleadores.map((e) => <li key={e.nombre}><strong className="text-gray-800">{e.nombre}</strong>{e.sector ? ` · ${e.sector}` : ""}</li>)}</ul>
                  </div>
                ) : null}
              </div>
              <div className="text-sm text-gray-600 space-y-1 mb-4">
                {d.trabajo.paro && <p><strong>Paro:</strong> {d.trabajo.paro.valor}{d.trabajo.paro.ambito ? ` en el ${d.trabajo.paro.ambito}` : ""}{d.trabajo.paro.fecha ? ` (${d.trabajo.paro.fecha})` : ""}<Fuente url={d.trabajo.paro.fuente} /></p>}
                {d.trabajo.salarioMediano && <p><strong>Salario mediano:</strong> {d.trabajo.salarioMediano.valor}{d.trabajo.salarioMediano.ambito ? ` (${d.trabajo.salarioMediano.ambito}${d.trabajo.salarioMediano.año ? `, ${d.trabajo.salarioMediano.año}` : ""})` : ""}<Fuente url={d.trabajo.salarioMediano.fuente} /></p>}
              </div>
              {d.trabajo.consejos?.length ? (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
                  <h3 className="font-bold mb-2">Consejos para buscar trabajo aquí</h3>
                  <ul className="text-sm text-gray-700 space-y-2">{d.trabajo.consejos.map((x, i) => <li key={i} className="flex gap-2"><span className="shrink-0">→</span>{x}</li>)}</ul>
                </div>
              ) : null}
              <Link href="/trabajo" className="inline-block mt-4 text-sm font-semibold">Buscar ofertas en {c.nombre} →</Link>
              <Oferta tipo="pack" className="mt-6" />
            </Seccion>
          )}

          <Seccion id="tramites" titulo="Al llegar: trámites y gastos fijos">
            <div className="space-y-3">
              {d.registro && (
                <div className="bg-white border border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold mb-1">1. Registrarte en la ciudad</h3>
                  <p className="text-sm text-gray-600">
                    <EnlaceExt href={d.registro.web}>{d.registro.oficina}</EnlaceExt>
                    {d.registro.direccion ? ` · ${d.registro.direccion}` : ""}
                  </p>
                  {d.registro.plazo && <p className="text-sm text-gray-600 mt-1"><strong>Plazo:</strong> {d.registro.plazo}</p>}
                  {d.registro.coste && <p className="text-sm text-gray-600"><strong>Coste:</strong> {d.registro.coste}</p>}
                  {d.registro.documentos?.length ? <ul className="text-sm text-gray-600 mt-2 list-disc pl-4 space-y-0.5">{d.registro.documentos.map((x) => <li key={x}>{x}</li>)}</ul> : null}
                </div>
              )}
              {d.seguroMedico && (
                <div className="bg-white border border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold mb-1">2. Seguro médico (obligatorio en 3 meses)</h3>
                  <p className="text-sm text-gray-600">
                    {d.seguroMedico.primaAdulto && <>Prima media de un adulto: <strong>{d.seguroMedico.primaAdulto}</strong>. </>}
                    {d.seguroMedico.primaMasBarataAprox && <>Las más baratas rondan {d.seguroMedico.primaMasBarataAprox}. </>}
                    {d.seguroMedico.regionPrimas && <>Región de primas: {d.seguroMedico.regionPrimas}.</>}
                    <Fuente url={d.seguroMedico.fuente} />
                  </p>
                  <Link href="/herramientas/seguros-medicos" className="inline-block mt-2 text-sm font-semibold">Comparar seguros →</Link>
                </div>
              )}
              {d.transporte && (
                <div className="bg-white border border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold mb-1">3. Transporte: {d.transporte.red}</h3>
                  <p className="text-sm text-gray-600">
                    {d.transporte.abonoMensual && <>Abono mensual: <strong>{d.transporte.abonoMensual}</strong>. </>}
                    {d.transporte.abonoJoven && <>Jóvenes: {d.transporte.abonoJoven}. </>}
                    <Fuente url={d.transporte.fuente} />
                  </p>
                  {d.transporte.notas && <p className="text-sm text-gray-600 mt-1">{d.transporte.notas}</p>}
                </div>
              )}
              {d.impuestos && (d.impuestos.coeficienteMunicipal || d.impuestos.comparacion) && (
                <div className="bg-white border border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold mb-1">4. Impuestos</h3>
                  <p className="text-sm text-gray-600">
                    {d.impuestos.coeficienteMunicipal && <>Coeficiente municipal: <strong>{d.impuestos.coeficienteMunicipal}</strong>. </>}
                    {d.impuestos.comparacion}
                    <Fuente url={d.impuestos.fuente} />
                  </p>
                  <Link href="/herramientas/impuesto-fuente" className="inline-block mt-2 text-sm font-semibold">Calcular el impuesto a la fuente →</Link>
                </div>
              )}
            </div>
            <Oferta tipo="seguro" className="mt-4" />
          </Seccion>

          {hayComunidad && com && (
            <Seccion id="comunidad" titulo={`Comunidad hispana en ${c.nombre}`}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {com.consuladoEspana && (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-1">Consulado de España</h3>
                    <p className="text-sm text-gray-600"><EnlaceExt href={com.consuladoEspana.web}>{com.consuladoEspana.nombre}</EnlaceExt></p>
                    {com.consuladoEspana.direccion && <p className="text-sm text-gray-500">{com.consuladoEspana.direccion}</p>}
                    {com.consuladoEspana.nota && <p className="text-xs text-gray-500 mt-1">{com.consuladoEspana.nota}</p>}
                  </div>
                )}
                {com.consuladosLatam?.length ? (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-2">Consulados latinoamericanos</h3>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {com.consuladosLatam.map((x) => (
                        <li key={x.pais + (x.ciudad ?? "")}><strong className="text-gray-800"><EnlaceExt href={x.web}>{x.pais}</EnlaceExt></strong>{x.tipo ? ` · ${x.tipo}` : ""}{x.ciudad ? ` en ${x.ciudad}` : ""}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {com.misionCatolicaEspanol && (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-1">Misión católica de lengua española</h3>
                    <p className="text-sm text-gray-600"><EnlaceExt href={com.misionCatolicaEspanol.web}>{com.misionCatolicaEspanol.nombre}</EnlaceExt></p>
                    {com.misionCatolicaEspanol.direccion && <p className="text-sm text-gray-500">{com.misionCatolicaEspanol.direccion}</p>}
                    <p className="text-xs text-gray-500 mt-1">Además de misas, suelen ser punto de encuentro y de ayuda para recién llegados.</p>
                  </div>
                )}
                {com.alce && (
                  <div className="bg-white border border-gray-100 rounded-xl p-5">
                    <h3 className="font-bold mb-1">Clases de español para niños (ALCE)</h3>
                    <p className="text-sm text-gray-600">{com.alce}</p>
                  </div>
                )}
              </div>
              {com.asociaciones?.length ? (
                <>
                  <h3 className="font-bold mt-6 mb-2">Asociaciones y grupos</h3>
                  <ul className="text-sm text-gray-600 space-y-1.5">{com.asociaciones.map((x) => <li key={x.nombre}><strong className="text-gray-800"><EnlaceExt href={x.web}>{x.nombre}</EnlaceExt></strong>{x.que ? ` — ${x.que}` : ""}</li>)}</ul>
                </>
              ) : null}
              {com.tiendas?.length ? (
                <>
                  <h3 className="font-bold mt-6 mb-2">Dónde comprar productos de casa</h3>
                  <ul className="text-sm text-gray-600 space-y-1.5">{com.tiendas.map((x) => <li key={x.nombre}><strong className="text-gray-800"><EnlaceExt href={x.web}>{x.nombre}</EnlaceExt></strong>{x.direccion ? ` · ${x.direccion}` : ""}{x.que ? ` — ${x.que}` : ""}</li>)}</ul>
                </>
              ) : null}
            </Seccion>
          )}

          {d.colegios && (d.colegios.publico || d.colegios.internacionales?.length) && (
            <Seccion id="colegios" titulo="Colegios y guarderías">
              {d.colegios.publico && <p className="text-sm text-gray-700 leading-relaxed mb-3">{d.colegios.publico}</p>}
              {d.colegios.internacionales?.length ? (
                <p className="text-sm text-gray-600"><strong>Colegios internacionales:</strong>{" "}
                  {d.colegios.internacionales.map((x, i) => <span key={x.nombre}>{i > 0 && ", "}<EnlaceExt href={x.web}>{x.nombre}</EnlaceExt></span>)}
                </p>
              ) : null}
            </Seccion>
          )}

          {d.ocio?.length ? (
            <Seccion id="ocio" titulo="Ocio y tiempo libre">
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {d.ocio.map((x, i) => <li key={i} className="bg-white border border-gray-100 rounded-xl p-4 text-sm text-gray-700">{x}</li>)}
              </ul>
            </Seccion>
          ) : null}

          {d.erroresTipicos?.length ? (
            <Seccion id="errores" titulo={`Lo que sorprende al llegar a ${c.nombre}`}>
              <ol className="space-y-3">
                {d.erroresTipicos.map((x, i) => (
                  <li key={i} className="flex gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-gray-700">
                    <span className="font-bold shrink-0" style={{ color: "var(--rojo)" }}>{i + 1}</span>{x}
                  </li>
                ))}
              </ol>
            </Seccion>
          ) : null}

          {faqs.length > 0 && (
            <Seccion id="faqs" titulo={`Preguntas frecuentes sobre ${c.nombre}`}>
              <div className="space-y-3">
                {faqs.map((f, i) => (
                  <details key={i} className="bg-white border border-gray-100 rounded-xl p-4 group" open={i === 0}>
                    <summary className="font-semibold cursor-pointer list-none flex justify-between gap-3">{f.pregunta}<span className="text-gray-400 group-open:rotate-45 transition-transform">+</span></summary>
                    <p className="text-sm text-gray-600 leading-relaxed mt-2">{f.respuesta}</p>
                  </details>
                ))}
              </div>
            </Seccion>
          )}

          {articulos.length > 0 && (
            <section className="mb-12">
              <h2 className="text-xl font-bold mb-4">Guías relacionadas</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {articulos.map((p) => (
                  <Link key={p.slug} href={`/blog/${p.slug}`} className="bg-white border border-gray-100 rounded-xl p-4 text-gray-800">
                    <div className="font-semibold text-sm mb-1">{p.titulo}</div>
                    <div className="text-xs text-gray-500">{p.tiempoLectura} min de lectura</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="bg-gray-900 text-white rounded-2xl p-6 mb-10">
            <p className="font-bold text-lg mb-1">¿Te mudas a {c.nombre}?</p>
            <p className="text-sm text-gray-300 mb-4">Cada jueves, lo más útil para vivir y trabajar en Suiza: cambios de precios, trámites y ofertas. Gratis.</p>
            <NewsletterForm />
          </section>

          {d.fuentes?.length ? (
            <details className="text-xs text-gray-500 mb-8">
              <summary className="cursor-pointer font-semibold">Fuentes de esta guía ({d.fuentes.length})</summary>
              <ul className="mt-2 space-y-1 break-all">{d.fuentes.map((f) => <li key={f}><a href={f} target="_blank" rel="noopener noreferrer" className="underline">{f}</a></li>)}</ul>
            </details>
          ) : null}
        </div>

        <aside className="w-full lg:w-64 shrink-0">
          <div className="lg:sticky lg:top-20 space-y-6">
            <nav className="hidden lg:block bg-white border border-gray-100 rounded-2xl p-5" aria-label="Índice">
              <h3 className="font-bold mb-3 text-sm">En esta guía</h3>
              <ul className="space-y-1.5 text-sm">{indice.map((i) => <li key={i.id}><a href={`#${i.id}`} className="text-gray-600">{i.t}</a></li>)}</ul>
            </nav>
            <div className="bg-white border border-gray-100 rounded-2xl p-5">
              <h3 className="font-bold mb-3 text-sm">Otras ciudades</h3>
              <ul className="grid grid-cols-2 lg:grid-cols-1 gap-1">
                {ciudades.filter((x) => x.slug !== ciudad).map((x) => (
                  <li key={x.slug}><Link href={`/ciudades/${x.slug}`} className="text-sm text-gray-600 py-0.5 block">{x.nombre}</Link></li>
                ))}
              </ul>
              <Link href="/herramientas/comparador-ciudades" className="block mt-4 pt-4 border-t border-gray-100 text-xs font-semibold">Comparar dos ciudades →</Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
