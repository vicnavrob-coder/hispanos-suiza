import type { Metadata } from "next";
import GuiaHerramienta from "@/components/GuiaHerramienta";
import { GUIAS } from "@/lib/guias-herramientas";
import { buildMetadata, BASE_URL, breadcrumbSchema, webAppSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Revisor de nóminas, contrato y pagos en Suiza — ¿Te deben dinero?",
  description:
    "Sube tu contrato, tus nóminas (Lohnabrechnung) y los ingresos del banco: comprobamos si te han pagado bien, qué te llega solo y qué puedes reclamar. Revisión rápida gratis; informe completo y carta de reclamación en alemán por 49 CHF.",
  path: "/herramientas/revisor-nominas",
  keywords: [
    "revisar nómina suiza",
    "lohnabrechnung prüfen",
    "me deben dinero empresa suiza",
    "reclamar salario suiza",
    "nómina suiza errores",
    "taggeld suva cálculo",
    "baja accidente suiza cobrar",
    "carta reclamación alemán empresa",
    "derechos laborales suiza",
    "revisar contrato trabajo suiza",
  ],
});

const FAQS = [
      {
        pregunta: "¿Qué documentos necesito para revisar mis nóminas?",
        respuesta: "Las nóminas (Lohnabrechnung) es lo único imprescindible. Con el contrato, los ingresos del banco, los certificados médicos y los documentos de la Suva o del seguro de accidentes, la revisión es mucho más completa.",
      },
      {
        pregunta: "¿Guardáis mis documentos?",
        respuesta: "No. Los documentos se leen y se descartan en el momento. El resultado viaja cifrado y solo se guarda en tu navegador, que lo borra a los 30 días. Nosotros solo guardamos un registro anónimo, sin nombres ni datos de salud.",
      },
      {
        pregunta: "¿En qué se basa la revisión?",
        respuesta: "En tus propios documentos y en la ley suiza vigente: cada punto está fundamentado y contrastado con bases legales (Código de Obligaciones, ley del seguro de accidentes UVG, ATSG...).",
      },
    ];

const G = GUIAS["revisor-nominas"];

export default function Layout({ children }: { children: React.ReactNode }) {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Herramientas", url: `${BASE_URL}/herramientas` },
      { name: "Revisor de nóminas", url: `${BASE_URL}/herramientas/revisor-nominas` },
    ]),
    webAppSchema({
      name: "Revisor de nóminas, contrato y pagos (Suiza)",
      description: "Comprueba tus nóminas, contrato y pagos y calcula lo que te falta por cobrar.",
      path: "/herramientas/revisor-nominas",
      applicationCategory: "FinanceApplication",
    }),
    faqSchema(FAQS),
  ];

  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      {children}
      <GuiaHerramienta {...G} faqs={FAQS} />
    </>
  );
}
