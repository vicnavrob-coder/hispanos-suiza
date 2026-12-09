import type { Metadata } from "next";
import Link from "next/link";

import { buildMetadata, BASE_URL, breadcrumbSchema, itemListSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Herramientas gratuitas para vivir en Suiza — Calculadoras y comparadores",
  description: "8 herramientas para hispanohablantes en Suiza: revisor de nóminas, generador CV profesional con foto, salario neto, comparador de salarios, seguros médicos, comparador de ciudades, permisos y más.",
  path: "/herramientas",
  ogImage: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1200&q=85&auto=format&fit=crop",
  keywords: [
    // General
    "herramientas suiza", "calculadora suiza gratis", "calculadora salario suiza",
    "comparador seguros suiza", "herramientas expat suiza",

    // CV Generator (nuevo destacado)
    "generador cv suizo", "cv suizo gratis", "cv profesional suiza", "cv con foto suiza",
    "plantilla cv suiza", "crear cv suizo", "cv formato suizo", "cv corporativo suiza",

    // Otras herramientas
    "calculadora impuestos suiza", "coste vida suiza calculadora",
    "salario neto suiza 2025", "comparador salarios suiza ciudad",
    "permiso trabajo suiza calculadora", "salario por profesion suiza",
    "seguro medico suiza comparador",
  ],
});

const herramientas = [
  {
    icono: "🔍",
    titulo: "Revisor de nóminas, contrato y pagos",
    descripcion: "Sube tus nóminas (y si quieres el contrato, el banco y los papeles de la baja) y te decimos si te han pagado bien y cuánto puedes reclamar. Revisión rápida GRATIS; informe completo y carta de reclamación en alemán por 49 CHF.",
    estado: "disponible",
    href: "/herramientas/revisor-nominas",
    color: "bg-rose-50 border-rose-200",
    btnColor: "bg-rose-700",
  },
  {
    icono: "📝",
    titulo: "Generador de CV Suizo Profesional",
    descripcion: "Crea tu CV en formato suizo con FOTO incluida y diseño corporativo profesional. Primera generación GRATIS, adicionales 6,99 CHF. Cumple estándares suizos. Listo para enviar a empresas.",
    estado: "disponible",
    href: "/herramientas/generador-cv",
    color: "bg-indigo-50 border-indigo-200",
    btnColor: "bg-indigo-700",
  },
  {
    icono: "💰",
    titulo: "Calculadora de salario neto suizo",
    descripcion: "Introduce tu salario bruto y calcula exactamente cuánto recibirás después de impuestos, AVS, seguro de desempleo y demás deducciones. Válido para todos los cantones.",
    estado: "disponible",
    href: "/herramientas/salario-neto",
    color: "bg-green-50 border-green-200",
    btnColor: "bg-green-700",
  },
  {
    icono: "🏙️",
    titulo: "Comparador de coste de vida por ciudad",
    descripcion: "Compara Zúrich, Ginebra, Berna, Basilea, Lausana y Lugano. Alquiler, transporte, comida y ocio. ¿Cuánto necesitas ganar en cada ciudad para vivir igual?",
    estado: "disponible",
    href: "/herramientas/comparador-ciudades",
    color: "bg-blue-50 border-blue-200",
    btnColor: "bg-blue-700",
  },
  {
    icono: "🛡️",
    titulo: "Guía seguros médicos (KVG/LAMal)",
    descripcion: "El seguro de salud es obligatorio en Suiza. Guía completa: aseguradoras, franquicias, modelos de acceso y cómo ahorrar hasta 1.200 CHF al año.",
    estado: "disponible",
    href: "/herramientas/seguros-medicos",
    color: "bg-purple-50 border-purple-200",
    btnColor: "bg-purple-700",
  },
  {
    icono: "📊",
    titulo: "Comparador de salarios por profesión",
    descripcion: "¿Cuánto gana un informático, enfermero o electricista en Zúrich vs Ginebra? Compara salarios por sector y nivel de experiencia en las 6 principales ciudades suizas.",
    estado: "disponible",
    href: "/herramientas/comparador-salarios",
    color: "bg-red-50 border-red-200",
    btnColor: "bg-[#C0392B]",
  },
  {
    icono: "🛂",
    titulo: "Calculadora de permiso de trabajo",
    descripcion: "¿Qué permiso te corresponde? Ciudadano UE o latinoamericano, contrato indefinido o temporal, trabajador fronterizo. Resultado inmediato con documentación necesaria.",
    estado: "disponible",
    href: "/herramientas/permiso-trabajo",
    color: "bg-yellow-50 border-yellow-200",
    btnColor: "bg-yellow-700",
  },
  {
    icono: "📋",
    titulo: "Calculadora impuesto a la fuente",
    descripcion: "Calcula el Quellensteuer según tu cantón, estado civil, número de hijos y salario bruto. Para extranjeros sin permiso C en Suiza.",
    estado: "disponible",
    href: "/herramientas/impuesto-fuente",
    color: "bg-orange-50 border-orange-200",
    btnColor: "bg-orange-700",
  },
];

export default function HerramientasPage() {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Herramientas", url: `${BASE_URL}/herramientas` },
    ]),
    itemListSchema(
      herramientas
        .filter(h => h.estado === "disponible")
        .map(h => ({
          name: h.titulo,
          url: `${BASE_URL}${h.href}`,
          description: h.descripcion,
        }))
    ),
    faqSchema([
      {
        pregunta: "¿Las herramientas de HispanosEnSuiza son gratuitas?",
        respuesta: "Sí, todas nuestras calculadoras y comparadores son 100% gratuitas. Incluyen: calculadora de salario neto, comparador de ciudades, calculadora de impuestos, comparador de seguros médicos, y más. El generador de CV tiene una primera generación gratis."
      },
      {
        pregunta: "¿Cómo funciona la calculadora de salario neto suizo?",
        respuesta: "Introduces tu salario bruto mensual o precio por hora, seleccionas el cantón de residencia, y la calculadora descuenta automáticamente: AVS (5.3%), seguro desempleo (1.1%), accidentes (~1%), BVG (~7%) e impuesto a la fuente según cantón. Te muestra el neto mensual, por hora y por día."
      },
      {
        pregunta: "¿Los datos de las herramientas están actualizados para 2026?",
        respuesta: "Sí, todas las herramientas usan datos actualizados de 2026: tasas impositivas por cantón, primas de seguros médicos, salarios medios por sector, y coste de vida por ciudad. Actualizamos la información trimestralmente."
      },
    ]),
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Herramientas gratuitas</h1>
        <p className="text-gray-500">
          Calculadoras y comparadores que no existen en español para ayudarte a tomar las mejores decisiones en Suiza.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {herramientas.map((h) => (
          <div key={h.titulo} className={`border rounded-2xl p-6 ${h.color}`}>
            <div className="text-3xl mb-3">{h.icono}</div>
            <div className="flex items-center gap-2 mb-2">
              <h2 className="font-bold text-gray-800">{h.titulo}</h2>
              {h.estado === "próximamente" && (
                <span className="text-xs bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">Pronto</span>
              )}
            </div>
            <p className="text-gray-600 text-sm leading-relaxed mb-4">{h.descripcion}</p>
            {h.estado === "disponible" ? (
              <Link
                href={h.href}
                className={`inline-block ${h.btnColor} text-white text-sm font-semibold px-4 py-2 rounded-full hover:opacity-90 transition-opacity`}
              >
                Usar herramienta →
              </Link>
            ) : (
              <span className="inline-block bg-gray-200 text-gray-400 text-sm px-4 py-2 rounded-full cursor-not-allowed">
                Próximamente
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
