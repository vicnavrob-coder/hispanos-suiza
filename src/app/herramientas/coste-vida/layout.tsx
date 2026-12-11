import { Metadata } from "next";
import GuiaHerramienta from "@/components/GuiaHerramienta";
import { GUIAS } from "@/lib/guias-herramientas";

export const metadata: Metadata = {
  title: { absolute: "Calculadora de coste de vida en Suiza (2026)" },
  description:
    "💰 Calcula cuánto necesitas para vivir en Suiza. Compara costes entre Zürich, Ginebra, Basilea, Berna. Alquiler, supermercado, transporte, seguro médico. Personaliza tus gastos.",
  keywords: [
    "coste de vida suiza",
    "cuanto cuesta vivir en suiza",
    "gastos mensuales suiza",
    "presupuesto suiza",
    "alquiler zurich",
    "alquiler ginebra",
    "supermercado suiza precios",
    "coste vida zurich",
    "coste vida ginebra",
    "coste vida basilea",
    "coste vida berna",
    "vivir en suiza cuanto dinero",
    "presupuesto mensual suiza",
    "gastos suiza español",
    "calculadora gastos suiza",
    "cuanto necesito para vivir en suiza",
    "coste de vida suiza vs españa",
    "suiza caro vivir",
    "precio alquiler suiza",
    "seguro medico suiza precio",
  ],
  alternates: {
    canonical: "https://hispanosensuiza.ch/herramientas/coste-vida",
  },
  openGraph: {
    title: "Calculadora Coste de Vida Suiza 2026 | ¿Cuánto Necesitas?",
    description:
      "💰 Calcula cuánto necesitas para vivir en Suiza. Compara costes entre ciudades. Personaliza tus gastos.",
    url: "https://hispanosensuiza.ch/herramientas/coste-vida",
    type: "website",
  },
};

const G = GUIAS["coste-vida"];

export default function CosteVidaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <GuiaHerramienta {...G} conSchema />
    </>
  );
}
