import { BASE_URL, breadcrumbSchema, faqSchema } from "@/lib/seo";

// FAQs para featured snippets en Google
const FAQ_DATA = [
  {
    pregunta: "¿Puedo trabajar en Suiza siendo español?",
    respuesta: "Sí, los ciudadanos españoles (UE) tienen libre circulación en Suiza. Solo necesitas un contrato de trabajo y solicitar el permiso B (residencia) o L (temporal) una vez llegues. No necesitas visa previa ni autorización especial para buscar empleo."
  },
  {
    pregunta: "¿Cuánto se gana trabajando en Suiza?",
    respuesta: "Los salarios en Suiza son los más altos de Europa. Un profesional IT gana entre 90.000-140.000 CHF/año, sanidad 80.000-120.000 CHF, finanzas 100.000-180.000 CHF, hostelería 50.000-70.000 CHF. El salario mínimo varía por cantón, siendo Ginebra el más alto con ~24 CHF/hora."
  },
  {
    pregunta: "¿Necesito hablar alemán para trabajar en Suiza?",
    respuesta: "Depende del sector y la región. En Ginebra y Lausana se habla francés. En el Ticino, italiano. En Zúrich y la mayoría del país, alemán/suizo-alemán. En IT, finanzas y multinacionales, el inglés suele ser suficiente. En hostelería y comercio local, el idioma regional es casi imprescindible."
  },
  {
    pregunta: "¿Qué permiso de trabajo necesito en Suiza?",
    respuesta: "Ciudadanos UE/AELC: Permiso L (hasta 1 año, renovable) o Permiso B (5 años, renovable). Después de 5 años puedes solicitar el Permiso C (residencia permanente). Latinoamericanos necesitan que la empresa demuestre que no encontró candidatos UE/CH, generalmente para puestos de alta cualificación."
  },
  {
    pregunta: "¿Cuáles son los mejores portales de empleo en Suiza?",
    respuesta: "Los principales portales de empleo en Suiza son: jobs.ch (el más grande), Indeed Suiza, LinkedIn, Jobup.ch (Suiza francesa), monster.ch y las webs de las empresas directamente. Para IT y tech, también funcionan bien SwissDevJobs y Stack Overflow Jobs."
  },
  {
    pregunta: "¿Puedo trabajar en Suiza como latinoamericano?",
    respuesta: "Sí, pero es más difícil que para ciudadanos UE. La empresa debe demostrar que no encontró candidatos suizos o europeos. Generalmente se consigue para puestos de alta cualificación: IT, medicina, finanzas, ingenierías o directivos. También hay opciones con visas de estudio o trabajo temporal en hostelería de montaña."
  },
  {
    pregunta: "¿Cuántos impuestos se pagan en Suiza?",
    respuesta: "Los impuestos varían por cantón y situación familiar. En general, un soltero paga entre 15-25% de su salario bruto en impuestos federales, cantonales y comunales combinados. Los extranjeros con permiso B pagan el 'impuesto en la fuente' (quellensteuer) que se descuenta directamente de la nómina."
  },
  {
    pregunta: "¿Cómo hacer un CV para Suiza?",
    respuesta: "El CV suizo tiene formato específico: foto profesional obligatoria, datos personales completos (incluida nacionalidad y fecha de nacimiento), máximo 2 páginas, experiencia en orden cronológico inverso, certificados de trabajo (Arbeitszeugnisse) y referencias. Es diferente al CV español o europeo estándar."
  }
];

// Schema de WebPage optimizado para SEO
const WEBPAGE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Trabajar en Suiza 2026: Guía Completa para Españoles y Latinoamericanos",
  description: "Todo lo que necesitas saber para trabajar en Suiza: requisitos, salarios, permisos, mejores sectores y portales de empleo verificados.",
  url: `${BASE_URL}/trabajar-en-suiza`,
  inLanguage: "es",
  isPartOf: {
    "@type": "WebSite",
    name: "HispanosEnSuiza",
    url: BASE_URL
  },
  about: [
    { "@type": "Thing", name: "Empleo en Suiza" },
    { "@type": "Thing", name: "Permisos de trabajo" },
    { "@type": "Thing", name: "Salarios en Suiza" }
  ],
  audience: {
    "@type": "Audience",
    audienceType: "Hispanohablantes buscando trabajo en Suiza"
  },
  mainEntity: {
    "@type": "HowTo",
    name: "Cómo trabajar en Suiza siendo hispanohablante",
    description: "Guía paso a paso para encontrar trabajo en Suiza",
    totalTime: "P30D",
    supply: [
      { "@type": "HowToSupply", name: "Pasaporte UE o visa de trabajo" },
      { "@type": "HowToSupply", name: "CV en formato suizo" },
      { "@type": "HowToSupply", name: "Certificados académicos apostillados" }
    ],
    step: [
      {
        "@type": "HowToStep",
        name: "Preparar documentación",
        text: "Prepara tu CV en formato suizo con foto, certificados académicos y referencias de trabajos anteriores."
      },
      {
        "@type": "HowToStep",
        name: "Buscar empleo",
        text: "Utiliza portales como jobs.ch, LinkedIn e Indeed Suiza para encontrar ofertas en tu sector."
      },
      {
        "@type": "HowToStep",
        name: "Postular y entrevistar",
        text: "Envía aplicaciones personalizadas y prepárate para entrevistas en inglés, alemán o francés según la región."
      },
      {
        "@type": "HowToStep",
        name: "Obtener contrato",
        text: "Una vez recibas una oferta, negocia el salario y firma el contrato de trabajo."
      },
      {
        "@type": "HowToStep",
        name: "Solicitar permiso",
        text: "Con el contrato firmado, solicita tu permiso de trabajo B o L en la oficina de migración cantonal."
      }
    ]
  }
};

// Schema de servicios de empleo
const JOB_POSTING_AGGREGATOR_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Guía de Trabajo en Suiza - HispanosEnSuiza",
  applicationCategory: "Job Search Guide",
  operatingSystem: "Web",
  description: "Guía completa con herramientas para buscar trabajo en Suiza: calculadora de salarios, generador de CV suizo, buscador de empleo y más.",
  url: `${BASE_URL}/trabajar-en-suiza`,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "CHF"
  },
  featureList: [
    "Calculadora de salario neto",
    "Generador de CV formato suizo",
    "Buscador de empleo agregado",
    "Guía de permisos de trabajo"
  ]
};

export default function TrabajarEnSuizaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const schemas = [
    breadcrumbSchema([
      { name: "Inicio", url: BASE_URL },
      { name: "Trabajar en Suiza", url: `${BASE_URL}/trabajar-en-suiza` },
    ]),
    WEBPAGE_SCHEMA,
    JOB_POSTING_AGGREGATOR_SCHEMA,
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
