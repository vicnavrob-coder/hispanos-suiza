import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import ArticleCard from "@/components/ArticleCard";
import NewsletterForm from "@/components/NewsletterForm";
import { posts, categorias, getDestacados } from "@/lib/posts";
import { buildMetadata, organizationSchema, websiteSchema, localBusinessSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Emigrar a Suiza 2026: Guía Completa + Calculadoras Gratuitas",
  description: "Emigra a Suiza sin perderte → Calculadora salario neto, buscador trabajo + vivienda, 50+ guías verificadas, comparador seguros. 100% gratis. Ahorra CHF 15.000/año ✓",
  path: "/",
  keywords: [
    // General
    "vivir en suiza", "españoles en suiza", "emigrar a suiza",
    "latinoamericanos suiza", "trabajar en suiza", "guia suiza hispanohablantes",
    // Long-tail específicos
    "mudarse a suiza desde españa", "requisitos para vivir en suiza",
    "permiso trabajo suiza españoles", "permiso trabajo suiza latinoamericanos",
    "seguro medico suiza obligatorio", "costo de vida suiza",
    "salario neto suiza calculadora", "buscar piso suiza",
    "alquiler vivienda zurich", "ofertas trabajo suiza hispanohablantes",
    // Ciudades principales
    "vivir en zurich", "vivir en ginebra", "vivir en basilea", "vivir en berna",
    // Nacionalidades específicas
    "venezolanos en suiza", "colombianos en suiza", "argentinos en suiza",
    "mexicanos en suiza", "peruanos en suiza",
    // Problemas específicos
    "como encontrar trabajo en suiza", "como alquilar piso en suiza",
    "mejor seguro medico suiza", "impuestos suiza extranjeros",
  ],
});

// Matterhorn, Suiza - Montaña icónica suiza
const HERO_IMG  = "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1000&q=90&auto=format&fit=crop";
// Zürich, Suiza - Vista de la ciudad
const ALPS_IMG  = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1000&q=90&auto=format&fit=crop";
// Lucerna, Suiza - Lago de los Cuatro Cantones
const LUCERNA_IMG = "https://images.unsplash.com/photo-1527004013197-933c4bb611b3?w=800&q=90&auto=format&fit=crop";

const TESTIMONIOS = [
  {
    texto: "Llegué a Zúrich sin hablar alemán ni conocer a nadie. La guía del seguro médico me ahorró semanas de confusión y varios cientos de francos.",
    nombre: "Carlos M.",
    origen: "Madrid → Zúrich",
    emoji: "🇪🇸",
  },
  {
    texto: "Usé la calculadora de salario neto antes de negociar mi contrato. Llegué a la reunión con los números claros y conseguí 400 CHF más al mes.",
    nombre: "Valeria R.",
    origen: "Buenos Aires → Ginebra",
    emoji: "🇦🇷",
  },
  {
    texto: "Encontré piso en dos semanas siguiendo los pasos de la guía de vivienda. En Ginebra, que es prácticamente imposible sin saber cómo funciona.",
    nombre: "Diego F.",
    origen: "Bogotá → Ginebra",
    emoji: "🇨🇴",
  },
];

const BTN_RED: React.CSSProperties = { background: "#C8102E", color: "#ffffff", fontFamily: "var(--font-dm-sans), system-ui, sans-serif" };
const BTN_OUTLINE: React.CSSProperties = { border: "1.5px solid rgba(255,255,255,0.25)", color: "#ffffff", fontFamily: "var(--font-dm-sans), system-ui, sans-serif" };

export default function Home() {
  const destacados = getDestacados();
  const recientes  = posts.slice(0, 6);

  // FAQs para rich snippets en Google
  const faqs = [
    {
      pregunta: "¿Cuánto se gana en Suiza en 2026?",
      respuesta: "El salario medio en Suiza es de 6.665 CHF/mes (unos 7.000€). Un ingeniero gana 100.000+ CHF/año, enfermero 75.000 CHF/año, camarero 50.000 CHF/año. Los salarios varían según cantón: Zúrich paga 10-15% más que la media."
    },
    {
      pregunta: "¿Qué necesito para emigrar a Suiza desde España?",
      respuesta: "Como ciudadano UE necesitas: 1) Contrato de trabajo o recursos propios, 2) Seguro médico obligatorio, 3) Registrarte en la comuna (Anmeldung) en 14 días, 4) Solicitar permiso B. No necesitas visado previo."
    },
    {
      pregunta: "¿Cuánto cuesta vivir en Suiza al mes?",
      respuesta: "El coste medio mensual es 3.500-5.000 CHF: alquiler 1.500-2.500 CHF, seguro médico 350-450 CHF, comida 400-600 CHF, transporte 70-150 CHF. Zúrich y Ginebra son 20-30% más caras que otras ciudades."
    },
    {
      pregunta: "¿Es fácil encontrar trabajo en Suiza sin saber alemán?",
      respuesta: "Sí, especialmente en: 1) Sector IT y tecnología, 2) Empresas internacionales, 3) Ginebra/Lausana (francés), 4) Hospitales y sanidad, 5) Hostelería turística. El inglés es suficiente en muchos casos, pero aprender alemán básico aumenta tus opciones."
    },
    {
      pregunta: "¿Cuál es el mejor cantón para vivir en Suiza?",
      respuesta: "Depende de tus prioridades: Zúrich para trabajo tech y finanzas (salarios altos), Ginebra para organizaciones internacionales (francófono), Zug para impuestos bajos, Basilea para pharma, Tesino para clima mediterráneo (italiano). Usa nuestro comparador de ciudades."
    },
  ];

  // Schemas JSON-LD para SEO
  const schemas = [
    organizationSchema(),
    websiteSchema(),
    localBusinessSchema(),
    faqSchema(faqs),
  ];

  return (
    <div>
      {/* JSON-LD Schemas para SEO */}
      {schemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {/* ══════════════════════════════════════════
          HERO
      ══════════════════════════════════════════ */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10 md:gap-16 items-center">

            {/* Texto */}
            <div className="order-2 md:order-1">
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-5 sm:mb-7"
                style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171" }}
              >
                <span>🇨🇭</span>
                <span className="hidden sm:inline">+142.000 hispanohablantes viven en Suiza</span>
                <span className="sm:hidden">+142K hispanos en Suiza</span>
              </div>

              <h1
                className="font-black mb-5 leading-[1.06]"
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontSize: "clamp(2.2rem, 5vw, 3.4rem)",
                  color: "#ffffff",
                }}
              >
                Vivir en Suiza<br />
                <span style={{ color: "#C8102E" }}>sin que nadie</span><br />
                te lo explique
              </h1>

              <p
                className="mb-8 max-w-md leading-relaxed"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF", fontSize: "1.05rem" }}
              >
                Guías reales sobre trabajo, vivienda, seguros y banca — escritas por españoles y latinoamericanos que ya vivieron esto. Sin burocracia, sin rodeos.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 mb-9">
                <Link
                  href="/blog/guia-emigrar-suiza-espanoles-2026"
                  className="inline-flex items-center justify-center gap-2 font-semibold px-6 py-4 md:py-3.5 rounded-full text-base md:text-sm transition-opacity hover:opacity-85 active:scale-[0.98] min-h-[52px]"
                  style={BTN_RED}
                >
                  Empezar por aquí →
                </Link>
                <Link
                  href="/herramientas"
                  className="inline-flex items-center justify-center gap-2 font-semibold px-6 py-4 md:py-3.5 rounded-full text-base md:text-sm transition-colors hover:bg-white/10 active:scale-[0.98] min-h-[52px]"
                  style={BTN_OUTLINE}
                >
                  Ver herramientas
                </Link>
              </div>

              {/* Social proof */}
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {["🇪🇸","🇲🇽","🇦🇷","🇨🇴","🇻🇪"].map((flag, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm border-2"
                      style={{ background: "#1c1c1c", borderColor: "#0A0A0A", zIndex: 5 - i }}
                    >
                      {flag}
                    </div>
                  ))}
                </div>
                <p style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280", fontSize: "0.75rem" }}>
                  Miles de hispanohablantes ya lo usan ·{" "}
                  <span style={{ color: "#ffffff", fontWeight: 600 }}>100% gratis</span>
                </p>
              </div>
            </div>

            {/* Foto hero */}
            <div className="order-1 md:order-2">
              <div
                className="relative rounded-3xl overflow-hidden shadow-2xl"
                style={{ aspectRatio: "4/3" }}
              >
                <Image
                  src={HERO_IMG}
                  alt="Zürich, Suiza — vista panorámica desde el lago"
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(0,0,0,0.18) 0%, transparent 60%)" }} />

                {/* Badge ciudad */}
                <div
                  className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm"
                  style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.15)", color: "#ffffff" }}
                >
                  📍 Zürich, Suiza
                </div>

                {/* Badge salario */}
                <div
                  className="absolute bottom-4 left-4 rounded-2xl p-3 backdrop-blur-sm"
                  style={{ background: "rgba(10,10,10,0.78)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  <div style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF", fontSize: "0.7rem", marginBottom: 2 }}>
                    Salario neto estimado · Zúrich
                  </div>
                  <div style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff", fontSize: "1.2rem", fontWeight: 900 }}>
                    CHF 5.840 / mes
                  </div>
                  <div style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#C8102E", fontSize: "0.7rem", fontWeight: 600, marginTop: 2 }}>
                    Calcula el tuyo →
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          STATS STRIP
      ══════════════════════════════════════════ */}
      <section style={{ background: "#ffffff", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 text-center">
            {[
              { num: "142K+", label: "Hispanohablantes en Suiza" },
              { num: "559K",  label: "Búsquedas mensuales" },
              { num: "11",    label: "Ciudades comparadas" },
              { num: "100%",  label: "Información verificada" },
            ].map((s) => (
              <div key={s.label} className="py-2">
                <div
                  className="text-xl sm:text-2xl"
                  style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#C8102E", fontWeight: 900 }}
                >
                  {s.num}
                </div>
                <div
                  className="text-[0.65rem] sm:text-xs leading-tight"
                  style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280", marginTop: 2 }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          ACCESOS RÁPIDOS
      ══════════════════════════════════════════ */}
      <section style={{ background: "#F8F6F3", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { href: "/trabajo",  icon: "💼", title: "Encontrar trabajo",  desc: "Ofertas reales por sector y ciudad, con ETT y empleo público", accent: "#C8102E", iconBg: "#FFF1F3" },
              { href: "/vivienda", icon: "🏠", title: "Buscar piso",        desc: "Portales inmobiliarios suizos con la búsqueda ya aplicada",    accent: "#1d4ed8", iconBg: "#EFF6FF" },
              { href: "/seguros",  icon: "🛡️", title: "Contratar seguro",   desc: "Calcula tu prima KVG y compara las mejores aseguradoras",      accent: "#7c3aed", iconBg: "#F5F3FF" },
            ].map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center gap-4 sm:gap-4 bg-white rounded-xl sm:rounded-2xl p-5 sm:p-5 transition-all duration-200 active:scale-[0.98] hover:-translate-y-0.5 hover:shadow-md min-h-[80px]"
                style={{ border: "1px solid #E8E5E0", borderLeft: `4px solid ${card.accent}` }}
              >
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl flex items-center justify-center text-lg sm:text-xl flex-shrink-0" style={{ background: card.iconBg }}>
                  {card.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm sm:text-[0.88rem]" style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A", fontWeight: 600, lineHeight: 1.3, marginBottom: 2 }}>
                    {card.title}
                  </div>
                  <div className="text-xs sm:text-[0.75rem] line-clamp-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280", lineHeight: 1.4 }}>
                    {card.desc}
                  </div>
                </div>
                <span className="ml-auto flex-shrink-0 text-sm transition-colors" style={{ color: "#D1D5DB" }}>→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CTA TEMPLATE EMIGRAR
      ══════════════════════════════════════════ */}
      <section style={{ background: "linear-gradient(135deg, #0A0A0A 0%, #1a1a1a 100%)", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
            {/* Texto */}
            <div className="flex-1 text-center md:text-left">
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full mb-3"
                style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171" }}
              >
                <span>🎁</span>
                <span>NUEVO</span>
              </div>
              <h2
                className="font-bold text-2xl sm:text-3xl mb-3"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff" }}
              >
                Template Completo Emigrar a Suiza
              </h2>
              <p
                className="text-sm sm:text-base mb-4 max-w-2xl mx-auto md:mx-0"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}
              >
                50 pasos organizados + 7 guías profesionales + tracker gastos + 55 contactos verificados. Ahorra CHF 15'000-20'000 el primer año.
              </p>
              <div className="flex flex-wrap gap-3 justify-center md:justify-start items-center">
                <Link
                  href="/productos/template-emigrar-suiza"
                  className="inline-flex items-center justify-center gap-2 font-semibold px-5 py-3 rounded-full text-sm transition-opacity hover:opacity-85 active:scale-[0.98]"
                  style={BTN_RED}
                >
                  Ver Template →
                </Link>
                <div className="flex items-center gap-2">
                  <span
                    className="text-2xl font-black"
                    style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#C8102E" }}
                  >
                    CHF 19
                  </span>
                  <span style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280", fontSize: "0.85rem" }}>
                    <span style={{ textDecoration: "line-through" }}>CHF 49</span> -61%
                  </span>
                </div>
              </div>
            </div>
            {/* Badges */}
            <div className="flex flex-col gap-2 md:min-w-[200px]">
              {[
                { icon: "📦", text: "16 archivos incluidos" },
                { icon: "📄", text: "1'975 líneas contenido" },
                { icon: "💰", text: "Ahorro CHF 15-20K/año" },
              ].map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span
                    className="text-xs font-medium"
                    style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#E5E7EB" }}
                  >
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CATEGORÍAS
      ══════════════════════════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <h2
          className="font-bold mb-4 sm:mb-6 text-xl sm:text-2xl"
          style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
        >
          Todo lo que necesitas saber
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
          {categorias.map((cat) => (
            <Link
              key={cat.slug}
              href={`/categorias/${cat.slug}`}
              className="group flex flex-col items-center gap-1.5 sm:gap-2 bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 min-h-[70px] sm:min-h-[90px] transition-all text-center justify-center active:scale-95 hover:-translate-y-0.5 hover:shadow-md"
              style={{ border: "1px solid #E8E5E0" }}
            >
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F8F6F3] flex items-center justify-center text-base sm:text-xl group-hover:bg-[#FFF1F3] transition-colors">
                {cat.icono}
              </span>
              <span
                className="group-hover:text-[#C8102E] transition-colors text-[0.65rem] sm:text-xs leading-tight"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#374151", fontWeight: 500 }}
              >
                {cat.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FOTO SUIZA — Los Alpes / vida real
      ══════════════════════════════════════════ */}
      <section style={{ background: "#0A0A0A", overflow: "hidden" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 items-center">

            {/* Fotos apiladas */}
            <div className="relative">
              {/* Foto principal — Alpes */}
              <div className="relative rounded-3xl overflow-hidden shadow-2xl" style={{ aspectRatio: "4/3" }}>
                <Image
                  src={ALPS_IMG}
                  alt="Los Alpes suizos — paisaje de montaña con lago"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.12)" }} />
                {/* Badge ubicación */}
                <div
                  className="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm"
                  style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(255,255,255,0.15)", color: "#ffffff" }}
                >
                  🏔️ Alpes suizos
                </div>
              </div>

              {/* Foto secundaria — Lucerna, superpuesta */}
              <div
                className="absolute -bottom-5 -right-4 rounded-2xl overflow-hidden shadow-2xl border-4 hidden md:block"
                style={{ width: "42%", aspectRatio: "4/3", borderColor: "#0A0A0A" }}
              >
                <Image
                  src={LUCERNA_IMG}
                  alt="Lucerna, Suiza — puente de la capilla"
                  fill
                  className="object-cover"
                  sizes="25vw"
                />
              </div>
            </div>

            {/* Texto */}
            <div className="md:pl-4">
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-6"
                style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171" }}
              >
                💬 Experiencia real, no teoría
              </div>

              <h2
                className="font-black mb-5 leading-[1.1]"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff", fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)" }}
              >
                Lo que no cuenta ningún blog genérico
              </h2>

              <p
                className="mb-7 leading-relaxed"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF", fontSize: "1rem" }}
              >
                Cada guía la ha revisado alguien que vivió ese proceso en Suiza: la burocracia del seguro médico, cómo negociar el alquiler, qué pasa si pierdes el trabajo. Sin generalidades.
              </p>

              <div className="space-y-4 mb-8">
                {[
                  { icon: "🏥", text: "Seguro médico sin tecnicismos — básico, suplementario y franquicia óptima" },
                  { icon: "📋", text: "Permisos L, B, C y G: cuándo pedirlos y qué documentos necesitas" },
                  { icon: "💰", text: "Calculadora de salario neto con todos los descuentos reales del cantón" },
                ].map((item) => (
                  <div key={item.icon} className="flex items-start gap-3">
                    <span className="text-lg flex-shrink-0 mt-0.5">{item.icon}</span>
                    <p style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF", fontSize: "0.875rem", lineHeight: 1.6 }}>
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href="/historias-reales"
                className="inline-flex items-center justify-center gap-2 font-semibold px-6 py-4 md:py-3.5 rounded-full text-base md:text-sm transition-opacity hover:opacity-85 active:scale-[0.98] min-h-[52px]"
                style={BTN_RED}
              >
                Leer historias reales →
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          ARTÍCULOS DESTACADOS
      ══════════════════════════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="flex items-end justify-between mb-5 sm:mb-8">
          <div>
            <h2
              className="font-bold text-xl sm:text-2xl"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
            >
              Las guías más importantes
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
              Por dónde empezar si estás planificando o acabas de llegar
            </p>
          </div>
          <Link
            href="/blog"
            className="flex-shrink-0 ml-4 hover:underline text-xs sm:text-sm"
            style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#C8102E", fontWeight: 500 }}
          >
            Ver todas →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          {destacados.map((post) => (
            <ArticleCard key={post.slug} post={post} destacado />
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          TESTIMONIOS
      ══════════════════════════════════════════ */}
      <section style={{ background: "#F8F6F3", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
          <div className="text-center mb-6 sm:mb-10">
            <h2
              className="font-bold text-xl sm:text-2xl"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
            >
              Lo que dice la comunidad
            </h2>
            <p className="text-xs sm:text-sm mt-1 sm:mt-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
              Experiencias reales de personas que usaron estas guías
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
            {TESTIMONIOS.map((t) => (
              <div
                key={t.nombre}
                className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 flex flex-col gap-3 sm:gap-4"
                style={{ border: "1px solid #E8E5E0" }}
              >
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-4 h-4" fill="#C8102E" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p
                  className="flex-1 leading-relaxed"
                  style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#374151", fontSize: "0.875rem" }}
                >
                  &ldquo;{t.texto}&rdquo;
                </p>
                <div className="flex items-center gap-3 pt-3" style={{ borderTop: "1px solid #F0EDEA" }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-base" style={{ background: "#F8F6F3" }}>
                    {t.emoji}
                  </div>
                  <div>
                    <div style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#0A0A0A", fontWeight: 600, fontSize: "0.875rem" }}>
                      {t.nombre}
                    </div>
                    <div style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF", fontSize: "0.72rem" }}>
                      {t.origen}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          HERRAMIENTAS
      ══════════════════════════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="flex items-end justify-between mb-5 sm:mb-8">
          <div>
            <h2
              className="font-bold text-xl sm:text-2xl"
              style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
            >
              Herramientas gratuitas
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
              Calculadoras y comparadores para tomar decisiones con datos reales
            </p>
          </div>
          <Link
            href="/herramientas"
            className="flex-shrink-0 ml-4 hover:underline text-xs sm:text-sm"
            style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#C8102E", fontWeight: 500 }}
          >
            Ver todas →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {[
            {
              href: "/herramientas/salario-neto",
              icon: "🧮",
              titulo: "Calculadora de salario neto",
              desc: "Introduce tu salario bruto y obtén el neto exacto con AHV, ALV, impuestos y seguro desglosados.",
              tag: "Más usada",
              tagColor: "#C8102E",
              tagBg: "#FFF1F3",
              accent: "#C8102E",
            },
            {
              href: "/herramientas/comparador-ciudades",
              icon: "🏙️",
              titulo: "Comparador de ciudades",
              desc: "Compara coste de vida en 11 ciudades suizas: alquiler, impuestos, salarios y dinero disponible al mes.",
              tag: "11 ciudades",
              tagColor: "#1d4ed8",
              tagBg: "#EFF6FF",
              accent: "#1d4ed8",
            },
            {
              href: "/seguros",
              icon: "🏥",
              titulo: "Comparador de seguros",
              desc: "Calcula tu prima básica KVG según edad, cantón y franquicia. Compara las principales aseguradoras.",
              tag: "Ahorra CHF 500/año",
              tagColor: "#7c3aed",
              tagBg: "#F5F3FF",
              accent: "#7c3aed",
            },
          ].map((h) => (
            <Link
              key={h.href}
              href={h.href}
              className="group bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 flex flex-col gap-3 sm:gap-4 transition-all duration-200 active:scale-[0.98] hover:-translate-y-1 hover:shadow-lg"
              style={{ border: "1px solid #E8E5E0", borderTop: `3px solid ${h.accent}` }}
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center text-xl sm:text-2xl" style={{ background: h.tagBg }}>
                  {h.icon}
                </div>
                <span
                  className="text-[0.65rem] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full"
                  style={{ background: h.tagBg, color: h.tagColor }}
                >
                  {h.tag}
                </span>
              </div>
              <div>
                <h3
                  className="font-bold mb-1 sm:mb-2 text-sm sm:text-base group-hover:text-[#C8102E] transition-colors"
                  style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
                >
                  {h.titulo}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
                  {h.desc}
                </p>
              </div>
              <div
                className="mt-auto flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors"
                style={{ color: h.accent, fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
              >
                Abrir herramienta →
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          PRODUCTO DESTACADO - TEMPLATE
      ══════════════════════════════════════════ */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 items-center">

            <div>
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-4 sm:mb-6"
                style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171" }}
              >
                <span>🎯</span>
                <span>NUEVO PRODUCTO DIGITAL</span>
              </div>

              <h2
                className="font-black mb-3 sm:mb-4 leading-tight"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff", fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)" }}
              >
                Template Notion: Checklist Completa Emigrar a Suiza
              </h2>

              <p
                className="mb-6 leading-relaxed text-sm sm:text-base"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}
              >
                Sistema completo con 50 pasos organizados, 7 guías profesionales, tracker de gastos y 50+ contactos verificados. Ahorra CHF 15'000-20'000 el primer año.
              </p>

              <div className="space-y-3 mb-8">
                {[
                  { icon: "✅", text: "Checklist 50 pasos con deadlines críticos" },
                  { icon: "📚", text: "7 guías completas (1'975 líneas de contenido)" },
                  { icon: "💰", text: "Tracker gastos con deducciones fiscales" },
                  { icon: "👥", text: "50+ contactos verificados (2026)" },
                ].map((item) => (
                  <div key={item.icon} className="flex items-start gap-3">
                    <span className="text-lg flex-shrink-0 mt-0.5">{item.icon}</span>
                    <p style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#D1D5DB", fontSize: "0.875rem", lineHeight: 1.6 }}>
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-6">
                <div>
                  <div
                    className="text-3xl sm:text-4xl font-black"
                    style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#C8102E" }}
                  >
                    CHF 19
                  </div>
                  <p className="text-xs" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
                    <span style={{ textDecoration: "line-through" }}>CHF 49</span> -61% descuento
                  </p>
                </div>
                <Link
                  href="/productos/template-emigrar-suiza"
                  className="inline-flex items-center justify-center gap-2 font-semibold px-6 py-3.5 rounded-full text-sm transition-opacity hover:opacity-85 active:scale-[0.98]"
                  style={BTN_RED}
                >
                  Ver template completo →
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-4 sm:gap-x-6 gap-y-2">
                {["✓ Pago único", "✓ Garantía 30 días", "✓ Acceso inmediato"].map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-1.5 text-[0.7rem] sm:text-xs"
                    style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="rounded-2xl p-6 sm:p-8"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-semibold mb-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}>
                    ⏰ Ahorro de tiempo
                  </div>
                  <div className="text-lg font-bold" style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff" }}>
                    40-60 horas de investigación evitada
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold mb-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}>
                    💰 Ahorro económico
                  </div>
                  <div className="text-lg font-bold" style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff" }}>
                    CHF 15'000-20'000 primer año
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold mb-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}>
                    ✨ ROI
                  </div>
                  <div className="text-lg font-bold" style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#10B981" }}>
                    500x-1'000x tu inversión
                  </div>
                </div>
              </div>

              <div
                className="mt-6 pt-6"
                style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}
              >
                <p className="text-xs text-center" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
                  "Llegué a Suiza con este template y no me perdí ningún deadline crítico. Las guías son increíblemente detalladas."<br/>
                  <span style={{ color: "#9CA3AF", fontWeight: 600 }}>— María G., Valencia → Zúrich</span>
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          RECURSOS DESCARGABLES - Lead Magnets
      ══════════════════════════════════════════ */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="text-center mb-6 sm:mb-10">
          <h2
            className="font-bold text-xl sm:text-2xl"
            style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
          >
            Recursos gratuitos para empezar
          </h2>
          <p className="text-xs sm:text-sm mt-1 sm:mt-2" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
            Descarga guías prácticas en español para tu mudanza a Suiza
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-3xl mx-auto">
          {[
            {
              href: "/recursos/primer-mes",
              icon: "📋",
              titulo: "Checklist: Tu Primer Mes",
              desc: "25 tareas esenciales organizadas por categoría para que no se te olvide nada en tu primer mes.",
              tag: "Gratis",
              tagColor: "#059669",
              tagBg: "#D1FAE5",
              accent: "#C8102E",
            },
            {
              href: "/recursos/guia-salarios",
              icon: "💰",
              titulo: "Guía de Salarios 2026",
              desc: "Rangos salariales reales por sector: IT, Sanidad, Finanzas, Hostelería y más de 25 puestos.",
              tag: "Actualizado",
              tagColor: "#1d4ed8",
              tagBg: "#DBEAFE",
              accent: "#0032A0",
            },
          ].map((r) => (
            <Link
              key={r.href}
              href={r.href}
              className="group bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 flex items-start gap-3 sm:gap-4 transition-all duration-200 active:scale-[0.98] hover:-translate-y-1 hover:shadow-lg"
              style={{ border: "1px solid #E8E5E0", borderLeft: `4px solid ${r.accent}` }}
            >
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg sm:rounded-xl flex items-center justify-center text-xl sm:text-2xl flex-shrink-0" style={{ background: "#F8F6F3" }}>
                {r.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                  <span
                    className="text-[0.65rem] sm:text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: r.tagBg, color: r.tagColor }}
                  >
                    {r.tag}
                  </span>
                </div>
                <h3
                  className="font-bold mb-1 text-sm sm:text-base group-hover:text-[#C8102E] transition-colors"
                  style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
                >
                  {r.titulo}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
                  {r.desc}
                </p>
                <span
                  className="inline-block mt-2 sm:mt-3 text-xs sm:text-sm font-semibold"
                  style={{ color: r.accent, fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
                >
                  Descargar gratis →
                </span>
              </div>
            </Link>
          ))}
        </div>
        <div className="text-center mt-6">
          <Link
            href="/recursos"
            className="text-sm font-medium hover:underline"
            style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#C8102E" }}
          >
            Ver todos los recursos →
          </Link>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          ARTÍCULOS RECIENTES
      ══════════════════════════════════════════ */}
      <section style={{ background: "#F8F6F3", borderTop: "1px solid #E8E5E0" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-14">
          <div className="flex items-end justify-between mb-5 sm:mb-8">
            <div>
              <h2
                className="font-bold text-xl sm:text-2xl"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#0A0A0A" }}
              >
                Últimas guías
              </h2>
              <p className="text-xs sm:text-sm mt-1" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}>
                Actualizadas con información de 2026
              </p>
            </div>
            <Link
              href="/blog"
              className="flex-shrink-0 ml-4 hover:underline text-xs sm:text-sm"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#C8102E", fontWeight: 500 }}
            >
              Ver todas →
            </Link>
          </div>
          <div className="flex flex-col gap-2 sm:gap-3">
            {recientes.map((post) => (
              <ArticleCard key={post.slug} post={post} />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          NEWSLETTER
      ══════════════════════════════════════════ */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 items-center">

            <div>
              <div
                className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-4 sm:mb-6"
                style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171" }}
              >
                📬 Newsletter semanal
              </div>
              <h2
                className="font-black mb-3 sm:mb-4 leading-tight"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif", color: "#ffffff", fontSize: "clamp(1.5rem, 3vw, 2.4rem)" }}
              >
                Una guía práctica cada semana, en tu correo
              </h2>
              <p
                className="mb-4 sm:mb-6 leading-relaxed text-sm sm:text-base"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}
              >
                Cambios en seguros, oportunidades de empleo, trucos de vivienda y más. Sin spam. Baja cuando quieras.
              </p>
              <div className="flex flex-wrap gap-x-4 sm:gap-x-6 gap-y-2">
                {["Sin spam", "Baja cuando quieras", "100% gratis"].map((t) => (
                  <span
                    key={t}
                    className="flex items-center gap-1.5 text-[0.7rem] sm:text-xs"
                    style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#6B7280" }}
                  >
                    <span style={{ color: "#C8102E" }}>✓</span> {t}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="rounded-xl sm:rounded-2xl p-4 sm:p-6"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <p
                className="font-semibold mb-3 sm:mb-4 text-sm"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#ffffff" }}
              >
                Únete gratis — solo tu email
              </p>
              <NewsletterForm />
              <p
                className="mt-2 sm:mt-3 text-[0.65rem] sm:text-xs"
                style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", color: "#9CA3AF" }}
              >
                Tus datos están seguros.{" "}
                <Link href="/privacidad" className="underline hover:text-white transition-colors" style={{ color: "#9CA3AF" }}>
                  Política de privacidad
                </Link>.
              </p>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
