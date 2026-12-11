import Link from "next/link";

/**
 * Ofertas propias y de socios, colocadas donde encajan con lo que se está leyendo.
 * Solo productos y servicios reales; precios iguales a los de su página.
 */
export type TipoOferta = "pack" | "revisor" | "seguro" | "plantilla";

const OFERTAS: Record<TipoOferta, { titulo: string; texto: string; boton: string; href: string; fondo: string; claro?: boolean }> = {
  pack: {
    titulo: "¿Buscas trabajo aquí?",
    texto: "Swiss Starter Pack: guía de 39 páginas en español, CV en formato suizo y cartas de motivación en alemán y francés. 67 CHF, descarga inmediata.",
    boton: "Ver el pack",
    href: "/productos/swiss-starter-pack",
    fondo: "linear-gradient(135deg, #0A0A0A, #1F1F1F)",
  },
  revisor: {
    titulo: "¿Te pagan lo que toca?",
    texto: "Sube tus nóminas y el revisor las compara con la ley suiza: horas extra, vacaciones, 13.º sueldo y bajas. El resumen es gratis.",
    boton: "Revisar mis nóminas",
    href: "/herramientas/revisor-nominas",
    fondo: "linear-gradient(135deg, #C8102E, #A00D24)",
  },
  seguro: {
    titulo: "Elige el seguro médico sin pagar de más",
    texto: "José, asesor de seguros que habla español, revisa tu caso gratis por videollamada: modelo, franquicia y complementarios.",
    boton: "Consulta gratuita con José",
    href: "/seguros/asesoria",
    fondo: "linear-gradient(135deg, #15803D, #166534)",
  },
  plantilla: {
    titulo: "Organiza la mudanza paso a paso",
    texto: "Plantilla de Notion con 50 pasos por orden, documentos y gastos para emigrar a Suiza. 19 CHF, pago único.",
    boton: "Ver la plantilla",
    href: "/productos/template-emigrar-suiza",
    fondo: "linear-gradient(135deg, #1F2937, #111827)",
  },
};

export default function Oferta({ tipo, contexto, className = "" }: { tipo: TipoOferta; contexto?: string; className?: string }) {
  const o = OFERTAS[tipo];
  return (
    <aside className={`text-white rounded-2xl p-5 md:p-6 ${className}`} style={{ background: o.fondo }}>
      <p className="font-bold text-lg mb-1">{o.titulo}</p>
      <p className="text-sm text-white/80 mb-4 leading-relaxed">{contexto ? `${contexto} ` : ""}{o.texto}</p>
      <Link href={o.href} className="inline-block bg-white font-bold px-5 py-2.5 rounded-full text-sm" style={{ color: "#111827" }}>
        {o.boton} →
      </Link>
    </aside>
  );
}
