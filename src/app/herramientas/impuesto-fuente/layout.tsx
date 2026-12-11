import type { Metadata } from "next";
import GuiaHerramienta from "@/components/GuiaHerramienta";
import { GUIAS } from "@/lib/guias-herramientas";
import { buildMetadata, BASE_URL, breadcrumbSchema, webAppSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Calculadora impuesto a la fuente Suiza 2026 — Quellensteuer por cantón",
  description:
    "Calcula el Quellensteuer (impuesto a la fuente) según tu cantón, estado civil, número de hijos y salario bruto. Herramienta gratuita para extranjeros sin permiso C en Suiza.",
  path: "/herramientas/impuesto-fuente",
  ogImage: "propia",
  keywords: [
    "impuesto a la fuente suiza",
    "quellensteuer calculadora",
    "calculadora quellensteuer suiza",
    "impuesto fuente extranjeros suiza",
    "quellensteuer canton zurich",
    "quellensteuer canton ginebra",
    "impuesto retencion suiza 2026",
    "quellensteuer espanoles suiza",
    "permiso b impuesto suiza",
    "calculo impuesto fuente suiza",
  ],
});

const G = GUIAS["impuesto-fuente"];

export default function Layout({ children }: { children: React.ReactNode }) {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Herramientas", url: `${BASE_URL}/herramientas` },
      { name: "Calculadora impuesto a la fuente", url: `${BASE_URL}/herramientas/impuesto-fuente` },
    ]),
    webAppSchema({
      name: "Calculadora impuesto a la fuente Suiza 2026",
      description: "Calcula el Quellensteuer según cantón, estado civil, hijos y salario bruto.",
      path: "/herramientas/impuesto-fuente",
      applicationCategory: "FinanceApplication",
    }),
    faqSchema(G.faqs),
  ];

  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      {children}
      <GuiaHerramienta {...G} />
    </>
  );
}
