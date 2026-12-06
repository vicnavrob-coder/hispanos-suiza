import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Test: ¿Estás Listo para Emigrar a Suiza? | Quiz Gratis",
  description:
    "🇨🇭 Descubre si estás preparado para mudarte a Suiza. Test de 10 preguntas sobre idiomas, ahorros, trabajo y adaptación. Resultado inmediato + guía personalizada.",
  keywords: [
    "test emigrar suiza",
    "quiz suiza",
    "estoy listo para emigrar",
    "preparacion emigrar suiza",
    "test mudarse suiza",
    "requisitos emigrar suiza",
    "como saber si puedo emigrar",
    "emigrar a suiza test",
    "suiza quiz",
    "evaluar emigracion suiza",
    "checklist emigrar suiza",
    "preparado para suiza",
  ],
  alternates: {
    canonical: "https://hispanosensuiza.ch/test",
  },
  openGraph: {
    title: "Test: ¿Estás Listo para Emigrar a Suiza?",
    description:
      "🇨🇭 Descubre si estás preparado para mudarte a Suiza. Test de 10 preguntas + guía personalizada.",
    url: "https://hispanosensuiza.ch/test",
    type: "website",
  },
};

export default function TestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
