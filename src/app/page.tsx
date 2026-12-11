import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import ArticleCard from "@/components/ArticleCard";
import NewsletterForm from "@/components/NewsletterForm";
import CreditoFoto from "@/components/CreditoFoto";
import { posts, getDestacados } from "@/lib/posts";
import { ciudades } from "@/lib/ciudades";
import { paises } from "@/lib/latinoamericanos";
import { FOTOS } from "@/lib/fotos";
import { buildMetadata, organizationSchema, websiteSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Vivir y trabajar en Suiza: guías y calculadoras en español",
  description: "Guías en español para vivir y trabajar en Suiza: permisos, trabajo, vivienda, seguro médico e impuestos. Calculadora de salario neto, comparador de ciudades y más herramientas gratis.",
  path: "/",
  keywords: [
    "vivir en suiza", "trabajar en suiza", "emigrar a suiza", "españoles en suiza", "latinoamericanos en suiza",
    "salario neto suiza", "permiso de trabajo suiza", "seguro medico suiza", "buscar piso suiza", "impuestos suiza extranjeros",
    "vivir en zurich", "vivir en ginebra", "vivir en basilea", "vivir en berna",
  ],
});

const F = "var(--font-dm-sans), system-ui, sans-serif";
const SERIF = "var(--font-playfair), Georgia, serif";

// Artículos que son en realidad páginas de producto: no se muestran como guías
const NO_SON_GUIAS = new Set(["template-notion-emigrar-suiza-checklist-completa", "suiza-starter-pack-vip-servicio-acompanamiento"]);

const ETAPAS = [
  {
    titulo: "Estoy pensando en venir",
    texto: "Si puedes trabajar en Suiza, qué permiso necesitas, cuánto se gana y cuánto cuesta vivir.",
    enlaces: [
      { href: "/blog/permiso-residencia-suiza-espanoles-latinoamericanos-2026", t: "Permisos L, B y C" },
      { href: "/trabajo", t: "Trabajo por sectores" },
      { href: "/herramientas/comparador-ciudades", t: "Comparar ciudades" },
    ],
  },
  {
    titulo: "Acabo de llegar",
    texto: "Los trámites de las primeras semanas, en orden: registro, seguro médico, banco y piso.",
    enlaces: [
      { href: "/recursos/primer-mes", t: "Checklist del primer mes" },
      { href: "/blog/seguro-medico-obligatorio-suiza-kvg", t: "Seguro médico obligatorio" },
      { href: "/vivienda", t: "Buscar piso" },
    ],
  },
  {
    titulo: "Ya trabajo en Suiza",
    texto: "Entender tu nómina, tus impuestos y tus derechos, y saber si te pagan lo que te toca.",
    enlaces: [
      { href: "/herramientas/revisor-nominas", t: "Revisar mis nóminas" },
      { href: "/herramientas/impuesto-fuente", t: "Impuesto en la fuente" },
      { href: "/trabajo/unia", t: "Sindicato y derechos" },
    ],
  },
];

const HERRAMIENTAS = [
  { href: "/herramientas/salario-neto", icono: "🧮", t: "Salario neto", d: "Del bruto al neto en tu cantón, con todas las deducciones." },
  { href: "/herramientas/comparador-ciudades", icono: "🏙️", t: "Comparador de ciudades", d: "Alquiler, impuestos y lo que te queda a final de mes." },
  { href: "/herramientas/seguros-medicos", icono: "🏥", t: "Seguro médico", d: "Qué franquicia y modelo te convienen y cuánto pagarás." },
  { href: "/herramientas/impuesto-fuente", icono: "🧾", t: "Impuesto en la fuente", d: "Cuánto te retienen con permiso B y cómo recuperar dinero." },
  { href: "/herramientas/permiso-trabajo", icono: "🪪", t: "¿Qué permiso necesito?", d: "Responde unas preguntas y te dice qué permiso te toca." },
  { href: "/herramientas/generador-cv", icono: "📝", t: "CV en formato suizo", d: "Tu CV como lo esperan las empresas suizas. El primero, gratis." },
];

const PRODUCTOS = [
  { href: "/herramientas/revisor-nominas", t: "Revisor de nóminas", precio: "Resumen gratis · informe 49 CHF", d: "Sube tus nóminas y te dice si te deben horas extra, vacaciones o bajas. Con carta de reclamación en alemán. Caso real: 1.500 CHF recuperados tras una baja por accidente.", color: "#7c3aed" },
  { href: "/productos/swiss-starter-pack", t: "Swiss Starter Pack", precio: "67 CHF", d: "Guía de 39 páginas para conseguir trabajo, CV y cartas en alemán y francés, y calculadora de sueldo.", color: "#15803d" },
  { href: "/productos/template-emigrar-suiza", t: "Plantilla para la mudanza", precio: "19 CHF", d: "Checklist de 50 pasos, guías de trámites y control de gastos para organizar la llegada.", color: "#C8102E" },
];

const FAQS = [
  { pregunta: "¿Cuánto se gana en Suiza?", respuesta: "El salario mediano ronda los 6.800 CHF brutos al mes (Oficina Federal de Estadística, encuesta de 2022). Depende mucho del sector, la región y la experiencia: con la calculadora de salario neto ves lo que te queda en tu cantón." },
  { pregunta: "¿Qué necesito para trabajar en Suiza si soy de la UE?", respuesta: "Con pasaporte de la UE no necesitas visado: con un contrato de trabajo te registras en el ayuntamiento en los 14 días siguientes a tu llegada y recibes el permiso L o B. Tienes 3 meses para contratar el seguro médico." },
  { pregunta: "¿Y si soy de Latinoamérica sin pasaporte europeo?", respuesta: "Es mucho más difícil: Suiza solo admite trabajadores muy cualificados de fuera de la UE, con cupos y si la empresa demuestra que no encontró a nadie en Suiza ni en la UE. Las vías más habituales son un pasaporte europeo por ascendencia, un traslado dentro de una multinacional o los estudios." },
  { pregunta: "¿Cuánto cuesta vivir en Suiza al mes?", respuesta: "Para una persona sola, entre 3.000 y 4.500 CHF al mes según la ciudad: el alquiler es el gasto principal, seguido del seguro médico (unos 488 CHF de media para un adulto en 2027)." },
];

export default function Home() {
  const guias = getDestacados().filter((p) => !NO_SON_GUIAS.has(p.slug)).slice(0, 6);
  const numGuias = posts.filter((p) => !NO_SON_GUIAS.has(p.slug) && !p.noIndex).length + paises.length;
  const schemas = [organizationSchema(), websiteSchema(), faqSchema(FAQS)];
  const hero = FOTOS.zurich;

  return (
    <div>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}

      {/* PORTADA */}
      <section className="relative overflow-hidden" style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-20 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-14 items-center">
          <div className="text-white">
            <h1 className="font-black leading-[1.08] mb-5" style={{ fontFamily: SERIF, fontSize: "clamp(2.1rem, 5vw, 3.3rem)" }}>
              Vivir y trabajar en Suiza, <span style={{ color: "#E8244A" }}>explicado en español</span>
            </h1>
            <p className="mb-7 max-w-lg leading-relaxed" style={{ fontFamily: F, color: "#C7CBD1", fontSize: "1.05rem" }}>
              Permisos, trabajo, vivienda, seguro médico e impuestos: lo que necesitas saber para venir a Suiza o para entender el país si ya vives aquí.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <Link href="/blog/guia-emigrar-suiza-espanoles-2026" className="inline-flex items-center justify-center font-semibold px-6 py-3.5 rounded-full min-h-[50px] transition-opacity hover:opacity-90" style={{ background: "#C8102E", color: "#fff", fontFamily: F }}>
                Empezar por aquí →
              </Link>
              <Link href="/herramientas" className="inline-flex items-center justify-center font-semibold px-6 py-3.5 rounded-full min-h-[50px] transition-colors hover:bg-white/10" style={{ border: "1.5px solid rgba(255,255,255,0.3)", color: "#fff", fontFamily: F }}>
                Herramientas gratis
              </Link>
            </div>
            <dl className="grid grid-cols-3 gap-4 max-w-md" style={{ fontFamily: F }}>
              <div><dt className="text-xs" style={{ color: "#9CA3AF" }}>Guías</dt><dd className="text-xl font-bold">{numGuias}</dd></div>
              <div><dt className="text-xs" style={{ color: "#9CA3AF" }}>Herramientas</dt><dd className="text-xl font-bold">{HERRAMIENTAS.length + 3}</dd></div>
              <div><dt className="text-xs" style={{ color: "#9CA3AF" }}>Ciudades</dt><dd className="text-xl font-bold">{ciudades.length}</dd></div>
            </dl>
          </div>
          <div className="relative rounded-2xl overflow-hidden shadow-2xl" style={{ aspectRatio: "4 / 3" }}>
            <Image src={hero.src} alt={hero.alt} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            <CreditoFoto src={hero.src} />
          </div>
        </div>
      </section>

      {/* ¿EN QUÉ PUNTO ESTÁS? */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h2 className="font-bold text-2xl sm:text-3xl mb-2" style={{ fontFamily: SERIF }}>¿En qué punto estás?</h2>
        <p className="mb-6 sm:mb-8" style={{ fontFamily: F, color: "#6B7280" }}>Empieza por lo que te toca ahora.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {ETAPAS.map((e, i) => (
            <div key={e.titulo} className="bg-white rounded-2xl p-6 flex flex-col" style={{ border: "1px solid #E8E5E0" }}>
              <span className="text-xs font-bold mb-2" style={{ color: "#C8102E", fontFamily: F }}>PASO {i + 1}</span>
              <h3 className="font-bold text-xl mb-2" style={{ fontFamily: SERIF }}>{e.titulo}</h3>
              <p className="text-sm mb-4 leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>{e.texto}</p>
              <ul className="mt-auto space-y-2" style={{ fontFamily: F }}>
                {e.enlaces.map((l) => (
                  <li key={l.href}><Link href={l.href} className="text-sm font-semibold hover:underline">{l.t} →</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* HERRAMIENTAS */}
      <section style={{ background: "#ffffff", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <h2 className="font-bold text-2xl sm:text-3xl mb-2" style={{ fontFamily: SERIF }}>Calculadoras y herramientas gratis</h2>
              <p style={{ fontFamily: F, color: "#6B7280" }}>Con las cifras suizas de este año.</p>
            </div>
            <Link href="/herramientas" className="hidden sm:inline text-sm font-semibold whitespace-nowrap" style={{ fontFamily: F }}>Ver todas →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {HERRAMIENTAS.map((h) => (
              <Link key={h.href} href={h.href} className="group flex gap-4 items-start rounded-xl p-4 sm:p-5 transition-colors hover:bg-[#F8F6F3]" style={{ border: "1px solid #E8E5E0" }}>
                <span className="text-2xl shrink-0" aria-hidden>{h.icono}</span>
                <span>
                  <span className="block font-semibold mb-1" style={{ fontFamily: F, color: "#0A0A0A" }}>{h.t}</span>
                  <span className="block text-sm leading-relaxed" style={{ fontFamily: F, color: "#6B7280" }}>{h.d}</span>
                </span>
              </Link>
            ))}
          </div>
          <Link href="/herramientas" className="sm:hidden inline-block mt-5 text-sm font-semibold" style={{ fontFamily: F }}>Ver todas las herramientas →</Link>
        </div>
      </section>

      {/* GUÍAS */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-bold text-2xl sm:text-3xl mb-2" style={{ fontFamily: SERIF }}>Las guías más leídas</h2>
            <p style={{ fontFamily: F, color: "#6B7280" }}>Por dónde empezar si estás planificando o acabas de llegar.</p>
          </div>
          <Link href="/blog" className="hidden sm:inline text-sm font-semibold whitespace-nowrap" style={{ fontFamily: F }}>Todas las guías →</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {guias.map((p) => <ArticleCard key={p.slug} post={p} destacado />)}
        </div>
        <Link href="/blog" className="sm:hidden inline-block mt-5 text-sm font-semibold" style={{ fontFamily: F }}>Ver todas las guías →</Link>
      </section>

      {/* CIUDADES */}
      <section style={{ background: "#ffffff", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h2 className="font-bold text-2xl sm:text-3xl mb-2" style={{ fontFamily: SERIF }}>¿En qué ciudad vivir?</h2>
          <p className="mb-6 sm:mb-8" style={{ fontFamily: F, color: "#6B7280" }}>Alquileres, sueldos, idioma y barrios de cada ciudad.</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {ciudades.slice(0, 6).map((c) => (
              <Link key={c.slug} href={`/ciudades/${c.slug}`} className="group relative block rounded-xl overflow-hidden" style={{ aspectRatio: "4 / 3" }}>
                <Image src={c.imagen} alt={`${c.nombre}, Suiza`} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                <span className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0) 55%)" }} />
                <span className="absolute left-3 bottom-3 text-white" style={{ fontFamily: F }}>
                  <span className="block font-bold text-base sm:text-lg">{c.nombre}</span>
                  <span className="block text-xs" style={{ color: "#D1D5DB" }}>{c.idioma}</span>
                </span>
                <CreditoFoto src={c.imagen} posicion="arriba-derecha" enlace={false} />
              </Link>
            ))}
          </div>
          <Link href="/ciudades" className="inline-block mt-5 font-semibold text-sm" style={{ fontFamily: F }}>Ver las {ciudades.length} ciudades →</Link>
        </div>
      </section>

      {/* PRODUCTOS */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h2 className="font-bold text-2xl sm:text-3xl mb-2" style={{ fontFamily: SERIF }}>Si quieres ir más rápido</h2>
        <p className="mb-6 sm:mb-8" style={{ fontFamily: F, color: "#6B7280" }}>Todo lo anterior es gratis. Esto es de pago y ayuda a mantener la web.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {PRODUCTOS.map((p) => (
            <Link key={p.href} href={p.href} className="group bg-white rounded-2xl p-6 flex flex-col transition-shadow hover:shadow-md" style={{ border: "1px solid #E8E5E0", borderTop: `4px solid ${p.color}` }}>
              <h3 className="font-bold text-lg mb-1" style={{ fontFamily: SERIF }}>{p.t}</h3>
              <p className="text-sm font-semibold mb-3" style={{ fontFamily: F, color: p.color }}>{p.precio}</p>
              <p className="text-sm leading-relaxed mb-4" style={{ fontFamily: F, color: "#4B5563" }}>{p.d}</p>
              <span className="mt-auto text-sm font-semibold" style={{ fontFamily: F, color: "#C8102E" }}>Ver más →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* PREGUNTAS FRECUENTES */}
      <section style={{ background: "#ffffff", borderTop: "1px solid #E8E5E0" }}>
        <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h2 className="font-bold text-2xl sm:text-3xl mb-6 text-center" style={{ fontFamily: SERIF }}>Preguntas frecuentes</h2>
          <div className="space-y-3">
            {FAQS.map((f) => (
              <details key={f.pregunta} className="rounded-xl p-5" style={{ border: "1px solid #E8E5E0", background: "#FDFCFB" }}>
                <summary className="font-semibold cursor-pointer" style={{ fontFamily: F }}>{f.pregunta}</summary>
                <p className="mt-3 text-sm leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>{f.respuesta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-center">
          <div className="text-white">
            <h2 className="font-bold text-2xl sm:text-3xl mb-3" style={{ fontFamily: SERIF }}>Una guía práctica cada semana</h2>
            <p style={{ fontFamily: F, color: "#C7CBD1" }}>Cambios en seguros e impuestos, ofertas de trabajo y trucos de vivienda. Gratis, y te das de baja cuando quieras.</p>
          </div>
          <div className="rounded-2xl p-5 sm:p-6" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)" }}>
            <NewsletterForm />
            <p className="mt-3 text-xs" style={{ fontFamily: F, color: "#9CA3AF" }}>
              Sin spam. <Link href="/privacidad" className="underline" style={{ color: "#9CA3AF" }}>Política de privacidad</Link>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
