import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { buildMetadata, productSchema, faqSchema } from "@/lib/seo";
import StripeCheckoutButton from "@/components/StripeCheckoutButton";

export const metadata: Metadata = buildMetadata({
  title: "Swiss Starter Pack: guía completa para trabajar en Suiza (2027)",
  description: "Guía PDF de 39 páginas, CV suizo y cartas de motivación en alemán y francés, emails listos y calculadora de sueldo neto. Todo para conseguir trabajo en Suiza. 67 CHF, pago único.",
  path: "/productos/swiss-starter-pack",
  keywords: ["trabajar en suiza", "guia trabajar suiza", "cv suizo", "carta de motivacion aleman", "bewerbung schweiz", "permiso de trabajo suiza", "salario suiza"],
});

const F = "var(--font-dm-sans), system-ui, sans-serif";
const SERIF = "var(--font-playfair), Georgia, serif";
const BTN: React.CSSProperties = { background: "#C8102E", color: "#ffffff", fontFamily: F };

const INCLUYE = [
  { icon: "📘", titulo: "Guía PDF de 39 páginas", texto: "18 capítulos: permisos, búsqueda de empleo, dossier de candidatura, entrevista, salarios, nómina, contrato y derechos, seguro médico, banco, impuestos y pensiones. Con las cifras de 2027." },
  { icon: "📝", titulo: "6 plantillas en Word", texto: "CV en formato suizo en alemán y en francés, carta de motivación en alemán (con experiencia y para agencias temporales), carta en francés y 5 emails de seguimiento con traducción." },
  { icon: "🧮", titulo: "Calculadora en Excel", texto: "Sueldo bruto a neto aproximado con las cotizaciones de 2027, presupuesto mensual editable, seguimiento de candidaturas y checklist de mudanza." },
  { icon: "🔗", titulo: "Directorio de recursos", texto: "Más de 70 webs comprobadas: portales de empleo, agencias temporales, reconocimiento de títulos, seguros, vivienda, bancos, pilar 3a e idiomas." },
];

const CAPITULOS = [
  "¿Puedes trabajar en Suiza? (UE y fuera de la UE)", "Permisos L, B, C y G", "Cómo funciona el mercado laboral", "Dónde y cómo buscar trabajo",
  "El dossier de candidatura suizo", "Carta de motivación y emails en alemán y francés", "La entrevista de trabajo", "Salarios y cómo negociar",
  "Entender tu nómina", "Tu contrato y tus derechos", "Los primeros 14 días", "El seguro médico obligatorio",
  "Abrir una cuenta bancaria", "Impuestos: la retención en la fuente", "Pensiones: los tres pilares", "Plan de 90 días y checklists",
  "Directorio de recursos", "Glosario alemán y francés del trabajo",
];

const FAQ = [
  { q: "¿Para quién es?", a: "Para hispanohablantes que quieren trabajar en Suiza o que acaban de llegar: desde quien prepara la mudanza en España o Latinoamérica hasta quien ya está aquí buscando su primer trabajo." },
  { q: "¿Sirve si no tengo pasaporte europeo?", a: "El primer capítulo explica con claridad qué opciones reales hay sin pasaporte de la UE. La mayor parte de la guía está pensada para ciudadanos europeos, que pueden trabajar en Suiza sin cupos." },
  { q: "¿Necesito saber alemán?", a: "No para usar el pack: está todo en español. Las plantillas están en alemán y en francés, que es lo que piden las empresas, y los emails llevan la traducción para que sepas qué envías." },
  { q: "¿Cómo lo recibo?", a: "Después del pago vuelves a la web con el botón de descarga y recibes también un email con el enlace. Es un archivo ZIP con el PDF, las plantillas de Word y la calculadora de Excel." },
  { q: "¿Con qué programas se abre?", a: "El PDF con cualquier lector. Las plantillas con Word, LibreOffice, Pages o Google Docs. La calculadora con Excel, LibreOffice Calc, Numbers o Google Sheets." },
  { q: "¿Hay pagos recurrentes?", a: "No. Es un pago único de 67 CHF con tarjeta a través de Stripe." },
  { q: "¿La información está actualizada?", a: "Las cifras (cotizaciones, pilar 3a, seguro médico, salarios mínimos) están revisadas en diciembre de 2026 para 2027. Cuando un dato cambia cada año, la guía indica de qué año es." },
];

const VER_TAMBIEN = [
  { href: "/herramientas/salario-neto", t: "Calculadora de salario neto", d: "Gratis, por cantón" },
  { href: "/productos/template-emigrar-suiza", t: "Plantilla para organizar la mudanza", d: "19 CHF" },
  { href: "/herramientas/revisor-nominas", t: "Revisor de nóminas", d: "Si ya trabajas en Suiza" },
];

export default function SwissStarterPackPage() {
  const schema = productSchema({
    name: "Swiss Starter Pack: guía completa para trabajar en Suiza",
    description: "Guía PDF de 39 páginas, 6 plantillas de candidatura en alemán y francés y calculadora de sueldo neto en Excel.",
    price: 67,
    currency: "CHF",
    url: "https://hispanosensuiza.ch/productos/swiss-starter-pack",
    sku: "SWISS-STARTER-PACK-2027",
    image: "https://hispanosensuiza.ch/productos/swiss-pack-portada.jpg",
    offers: { availability: "https://schema.org/InStock", priceValidUntil: "2027-12-31" },
  });
  const faqData = faqSchema(FAQ.map((f) => ({ pregunta: f.q, respuesta: f.a })));

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData) }} />

      {/* HERO */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-8 md:gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full mb-5" style={{ background: "rgba(200,16,46,0.14)", border: "1px solid rgba(200,16,46,0.3)", color: "#F87171", fontFamily: F }}>
                🇨🇭 PRODUCTO DIGITAL · EDICIÓN 2027
              </div>
              <h1 className="font-black mb-5 leading-[1.06]" style={{ fontFamily: SERIF, fontSize: "clamp(2.1rem, 5vw, 3.2rem)", color: "#ffffff" }}>
                Swiss Starter Pack:<br /><span style={{ color: "#C8102E" }}>todo para trabajar</span> en Suiza
              </h1>
              <p className="mb-7 leading-relaxed max-w-lg" style={{ fontFamily: F, color: "#9CA3AF", fontSize: "1.05rem" }}>
                La guía completa en español, las plantillas de candidatura en alemán y francés que piden las empresas suizas y una calculadora para saber cuánto cobrarás de verdad.
              </p>
              <div className="mb-7 p-5 rounded-2xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <div className="text-4xl font-black mb-1" style={{ fontFamily: SERIF, color: "#C8102E" }}>67 CHF</div>
                <p style={{ fontFamily: F, color: "#9CA3AF", fontSize: "0.85rem" }}>Pago único · Descarga inmediata · Sin suscripción</p>
              </div>
              <StripeCheckoutButton productId="swiss-starter-pack" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 font-semibold px-7 py-4 rounded-full text-base transition-opacity hover:opacity-85 active:scale-[0.98] min-h-[52px]" style={BTN}>
                Comprar el pack →
              </StripeCheckoutButton>
              <p className="mt-3" style={{ fontFamily: F, color: "#6B7280", fontSize: "0.8rem" }}>Pago seguro con tarjeta a través de Stripe.</p>
            </div>
            <div className="mx-auto w-full max-w-[340px]">
              <Image src="/productos/swiss-pack-portada.webp" alt="Portada de la guía Swiss Starter Pack" width={910} height={1286} priority className="w-full h-auto rounded-xl shadow-2xl" style={{ border: "1px solid #1F1F1F" }} />
            </div>
          </div>
        </div>
      </section>

      {/* QUÉ INCLUYE */}
      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h2 className="font-bold text-2xl sm:text-3xl mb-2 text-center" style={{ fontFamily: SERIF }}>Qué incluye</h2>
        <p className="text-center mb-8" style={{ fontFamily: F, color: "#6B7280" }}>Un archivo ZIP con todo esto:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          {INCLUYE.map((x) => (
            <div key={x.titulo} className="rounded-2xl p-6 bg-white" style={{ border: "1px solid #E8E5E0" }}>
              <div className="text-3xl mb-3">{x.icon}</div>
              <h3 className="font-bold text-lg mb-2" style={{ fontFamily: F }}>{x.titulo}</h3>
              <p className="text-sm leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>{x.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CAPÍTULOS + MUESTRA */}
      <section style={{ background: "#F8F6F3", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">
          <div>
            <h2 className="font-bold text-2xl sm:text-3xl mb-6" style={{ fontFamily: SERIF }}>Los 18 capítulos</h2>
            <ol className="space-y-2">
              {CAPITULOS.map((c, i) => (
                <li key={c} className="flex gap-3 text-sm" style={{ fontFamily: F, color: "#374151" }}>
                  <span className="font-bold shrink-0 w-6" style={{ color: "#C8102E" }}>{String(i + 1).padStart(2, "0")}</span>{c}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="font-bold text-2xl sm:text-3xl mb-6" style={{ fontFamily: SERIF }}>Así es por dentro</h2>
            <Image src="/productos/swiss-pack-muestra.webp" alt="Página de muestra: entender tu nómina" width={910} height={1286} className="w-full h-auto rounded-xl shadow-lg bg-white" style={{ border: "1px solid #E8E5E0" }} />
            <p className="text-xs mt-2 text-center" style={{ fontFamily: F, color: "#6B7280" }}>Capítulo 9: entender tu nómina</p>
          </div>
        </div>
      </section>

      {/* PARA QUIÉN */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="rounded-2xl p-6" style={{ background: "#ECFDF5", border: "1px solid #A7F3D0" }}>
          <h3 className="font-bold mb-3" style={{ fontFamily: F, color: "#047857" }}>Es para ti si…</h3>
          <ul className="space-y-2 text-sm" style={{ fontFamily: F, color: "#374151" }}>
            <li>✓ Tienes pasaporte europeo y quieres venir a trabajar</li>
            <li>✓ Acabas de llegar y buscas tu primer trabajo aquí</li>
            <li>✓ No sabes cómo es un CV o una carta en alemán o francés</li>
            <li>✓ Quieres entender tu contrato, tu nómina y tus impuestos</li>
          </ul>
        </div>
        <div className="rounded-2xl p-6" style={{ background: "#FEF2F2", border: "1px solid #FECACA" }}>
          <h3 className="font-bold mb-3" style={{ fontFamily: F, color: "#A00D24" }}>No es para ti si…</h3>
          <ul className="space-y-2 text-sm" style={{ fontFamily: F, color: "#374151" }}>
            <li>✗ Buscas que alguien te consiga un contrato o un permiso</li>
            <li>✗ Ya llevas años trabajando en Suiza y conoces el sistema</li>
            <li>✗ Necesitas asesoría legal o fiscal de un caso concreto</li>
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[800px] mx-auto px-4 sm:px-6 pb-10 sm:pb-14">
        <h2 className="font-bold text-2xl sm:text-3xl mb-6 text-center" style={{ fontFamily: SERIF }}>Preguntas frecuentes</h2>
        <div className="space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="rounded-xl p-5 bg-white" style={{ border: "1px solid #E8E5E0" }}>
              <summary className="font-semibold cursor-pointer" style={{ fontFamily: F }}>{f.q}</summary>
              <p className="mt-3 text-sm leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* COMPRA FINAL */}
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-12 text-center">
          <h2 className="font-bold text-2xl sm:text-3xl mb-3" style={{ fontFamily: SERIF, color: "#ffffff" }}>Empieza con todo preparado</h2>
          <p className="mb-6" style={{ fontFamily: F, color: "#9CA3AF" }}>Guía, plantillas y calculadora por 67 CHF. Descarga inmediata.</p>
          <StripeCheckoutButton productId="swiss-starter-pack" className="inline-flex w-full sm:w-auto items-center justify-center gap-2 font-semibold px-8 py-4 rounded-full text-base transition-opacity hover:opacity-85 min-h-[52px]" style={BTN}>
            Comprar el pack · 67 CHF →
          </StripeCheckoutButton>
          <p className="mt-4 text-xs" style={{ fontFamily: F, color: "#6B7280" }}>¿Dudas? Escríbenos a hispanosensuiza@gmail.com</p>
        </div>
      </section>

      {/* VER TAMBIÉN */}
      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {VER_TAMBIEN.map((v) => (
          <Link key={v.href} href={v.href} className="rounded-xl p-5 bg-white hover:shadow-md transition-shadow" style={{ border: "1px solid #E8E5E0" }}>
            <div className="font-semibold" style={{ fontFamily: F }}>{v.t} →</div>
            <div className="text-sm" style={{ fontFamily: F, color: "#6B7280" }}>{v.d}</div>
          </Link>
        ))}
      </section>
    </div>
  );
}
