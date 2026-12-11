import type { Metadata } from "next";
import GuiaHerramienta from "@/components/GuiaHerramienta";
import { GUIAS } from "@/lib/guias-herramientas";
import { buildMetadata, BASE_URL, webAppSchema, breadcrumbSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Comparador de ciudades en Suiza 2026 — Dónde vivir mejor",
  description:
    "Compara ciudades suizas: coste de vida, alquiler, transporte, salarios e impuestos. Encuentra la mejor ciudad para vivir en Suiza según tu situación.",
  path: "/herramientas/comparador-ciudades",
  ogImage: "propia",
  keywords: [
    "comparador ciudades suiza",
    "coste de vida suiza",
    "mejor ciudad suiza",
    "donde vivir en suiza",
    "zurich vs ginebra",
    "alquiler ciudades suiza",
    "impuestos por canton",
    "ciudad mas barata suiza",
  ],
});

const G = GUIAS["comparador-ciudades"];

export default function ComparadorCiudadesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Herramientas", url: `${BASE_URL}/herramientas` },
      { name: "Comparador de ciudades", url: `${BASE_URL}/herramientas/comparador-ciudades` },
    ]),
    {
      ...webAppSchema({
        name: "Comparador de ciudades suizas",
        description: "Compara coste de vida, alquileres, salarios e impuestos entre 11 ciudades de Suiza.",
        path: "/herramientas/comparador-ciudades",
        applicationCategory: "LifestyleApplication",
      }),
    },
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
