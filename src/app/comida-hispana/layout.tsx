import type { Metadata } from "next";
import { buildMetadata, BASE_URL, breadcrumbSchema, faqSchema } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Comida española y latina en Suiza: dónde encontrarla",
  description:
    "Cómo encontrar restaurantes españoles, mexicanos, argentinos, peruanos y colombianos en Zúrich, Ginebra, Basilea, Berna, Lausana y Lugano, y dónde comprar productos de casa.",
  path: "/comida-hispana",
  keywords: ["restaurante español zurich", "restaurante mexicano ginebra", "comida latina suiza", "tapas suiza", "productos españoles suiza"],
});

const FAQ_DATA = [
  {
    pregunta: "¿Dónde encuentro restaurantes españoles o latinos en Suiza?",
    respuesta:
      "En las ciudades grandes (Zúrich, Ginebra, Basilea, Lausana) hay restaurantes españoles, mexicanos, argentinos y peruanos. La forma más fiable de encontrarlos con horarios y opiniones actualizadas es buscar en Google Maps por ciudad y tipo de cocina.",
  },
  {
    pregunta: "¿Dónde compro productos españoles o latinoamericanos?",
    respuesta:
      "Los supermercados grandes (Migros, Coop, Manor) tienen una sección internacional con algunos productos. Para más variedad hay tiendas latinas y españolas en las ciudades grandes, y tiendas online que envían a toda Suiza.",
  },
  {
    pregunta: "¿Es caro comer fuera en Suiza?",
    respuesta:
      "Sí: un menú del día suele costar entre 20 y 30 CHF y una cena en un restaurante medio, entre 40 y 70 CHF por persona sin vino. Al mediodía los menús son más baratos que por la noche.",
  },
];

export default function ComidaHispanaLayout({ children }: { children: React.ReactNode }) {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Comida hispana", url: `${BASE_URL}/comida-hispana` },
    ]),
    faqSchema(FAQ_DATA),
  ];
  return (
    <>
      {schemas.map((s, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />
      ))}
      {children}
    </>
  );
}
