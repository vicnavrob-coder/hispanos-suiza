import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import CVGeneratorClient from "./client";
import GuiaHerramienta from "@/components/GuiaHerramienta";
import { GUIAS } from "@/lib/guias-herramientas";

export const metadata: Metadata = buildMetadata({
  title: "Generador de CV suizo con foto",
  description: "Crea tu currículum en el formato que se usa en Suiza: con foto, datos personales y estructura que esperan las empresas suizas. El primero es gratis.",
  path: "/herramientas/generador-cv",
  keywords: ["cv suizo", "curriculum suiza", "formato cv suiza", "cv suizo con foto", "plantilla cv suiza", "cv para trabajar en suiza"],
});

export default function CVGeneratorPage() {
  return (
    <>
      <CVGeneratorClient />
      <GuiaHerramienta {...GUIAS["generador-cv"]} conSchema />
    </>
  );
}
