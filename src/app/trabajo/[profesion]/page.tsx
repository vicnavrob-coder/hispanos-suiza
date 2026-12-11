import { Metadata } from "next";
import { descripcionSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JOB_CATEGORIES, PORTALES_EMPLEO_BUSQUEDA, AGENCIAS_ETT, buildUrl } from "@/lib/buscador";

// Datos extendidos por profesión
const PROFESION_DATA: Record<string, {
  titleEs: string;
  descripcionLarga: string;
  requisitos: string[];
  certificaciones: string[];
  idiomas: string;
  demanda: "muy alta" | "alta" | "media";
  tiempoEncontrar: string;
  consejo: string;
  keywords: string[];
}> = {
  informatica: {
    titleEs: "Programador / Desarrollador de Software",
    descripcionLarga: "Suiza es uno de los mejores países para trabajar en IT. Empresas como Google, Microsoft, y cientos de startups buscan constantemente desarrolladores. El inglés es suficiente en la mayoría de empresas tech, aunque el alemán abre más puertas. Zurich y Ginebra concentran la mayor demanda.",
    requisitos: ["Título universitario o experiencia equivalente", "Portfolio o GitHub activo", "Inglés B2+ (alemán es un plus)"],
    certificaciones: ["AWS/Azure/GCP certifications", "Scrum Master / PMP", "Kubernetes / Docker"],
    idiomas: "Inglés obligatorio. Alemán muy valorado.",
    demanda: "muy alta",
    tiempoEncontrar: "2-6 semanas",
    consejo: "Aplica directamente en LinkedIn y jobs.ch. Las ETT no funcionan bien para IT senior.",
    keywords: ["programador suiza", "desarrollador suiza", "software engineer switzerland", "trabajo IT suiza", "informatico suiza sueldo"],
  },
  sanidad: {
    titleEs: "Enfermero/a / Cuidador/a",
    descripcionLarga: "Suiza tiene una demanda crónica de personal sanitario. Los salarios son muy superiores a España (enfermera gana 5.800-8.000 CHF/mes). Se requiere homologación del título y nivel B2 de alemán/francés según la región. Las residencias de ancianos (Altersheim) contratan con más facilidad.",
    requisitos: ["Título de enfermería homologado (SRK)", "Alemán/Francés B2 certificado", "Experiencia mínima 2 años"],
    certificaciones: ["Homologación SRK (Cruz Roja Suiza)", "Certificado de idioma (Goethe B2 / DELF B2)"],
    idiomas: "Alemán B2 en Suiza alemana. Francés B2 en Suiza romanda.",
    demanda: "muy alta",
    tiempoEncontrar: "4-8 semanas",
    consejo: "Empieza el proceso de homologación SRK antes de mudarte. Puede tardar 3-6 meses.",
    keywords: ["enfermera suiza", "enfermero suiza sueldo", "trabajo enfermeria suiza", "auxiliar enfermeria suiza", "cuidadora suiza"],
  },
  electricidad: {
    titleEs: "Electricista",
    descripcionLarga: "Los electricistas cualificados tienen muy buena demanda en Suiza, especialmente en instalaciones industriales y domóticas. Se valora mucho la formación dual suiza, pero los electricistas españoles con experiencia encuentran trabajo a través de ETT.",
    requisitos: ["Título de electricista o FP equivalente", "Experiencia en instalaciones industriales", "Carnet de conducir B"],
    certificaciones: ["NIE (Niederspannungs-Installationen) para trabajar por cuenta propia", "Certificaciones de marca (ABB, Siemens)"],
    idiomas: "Alemán A2-B1 mínimo. Se aprende en el trabajo.",
    demanda: "alta",
    tiempoEncontrar: "2-4 semanas",
    consejo: "Las ETT como Adecco, tempoX e ICM Bau son el mejor punto de entrada.",
    keywords: ["electricista suiza", "trabajo electricista suiza", "electricista suiza sueldo", "instalador electrico suiza"],
  },
  fontaneria: {
    titleEs: "Fontanero / Técnico HVAC",
    descripcionLarga: "Fontaneros y técnicos de calefacción/climatización tienen demanda constante. Suiza invierte mucho en eficiencia energética, por lo que los técnicos de bombas de calor son muy buscados. Salarios competitivos y trabajo estable.",
    requisitos: ["Título de fontanería o climatización", "Experiencia en calefacción/aire acondicionado", "Carnet de conducir B"],
    certificaciones: ["Certificación de gases fluorados", "Formación en bombas de calor"],
    idiomas: "Alemán A2-B1 recomendado.",
    demanda: "alta",
    tiempoEncontrar: "2-4 semanas",
    consejo: "Busca en empresas de Gebäudetechnik (técnica de edificios). Pagan mejor que obra.",
    keywords: ["fontanero suiza", "trabajo fontanero suiza", "fontanero suiza sueldo", "tecnico hvac suiza", "calefaccion suiza"],
  },
  soldadura: {
    titleEs: "Soldador / Metalúrgico",
    descripcionLarga: "Los soldadores TIG/MIG certificados son muy demandados en la industria suiza. Empresas de maquinaria, construcción metálica y mantenimiento industrial buscan soldadores con experiencia. Los certificados internacionales (ISO 9606) son muy valorados.",
    requisitos: ["Certificación de soldador homologada", "Experiencia en TIG, MIG/MAG", "Capacidad para leer planos técnicos"],
    certificaciones: ["ISO 9606 (certificación europea de soldador)", "Certificaciones específicas TIG/MIG"],
    idiomas: "Alemán A2 mínimo. Se trabaja principalmente con las manos.",
    demanda: "alta",
    tiempoEncontrar: "1-3 semanas",
    consejo: "Las ETT especializadas en industria (tempoX, ICM Bau) colocan soldadores rápidamente.",
    keywords: ["soldador suiza", "trabajo soldador suiza", "soldador suiza sueldo", "soldador tig suiza", "metalurgico suiza"],
  },
  mecanica: {
    titleEs: "Mecánico de Coches / Automoción",
    descripcionLarga: "Suiza tiene una flota de coches premium y los talleres necesitan mecánicos cualificados. Se valora especialmente la experiencia en marcas alemanas (BMW, Mercedes, Audi). Los técnicos de vehículos eléctricos tienen demanda creciente.",
    requisitos: ["Título de mecánico de automoción", "Experiencia en diagnosis electrónica", "Carnet de conducir B"],
    certificaciones: ["Certificaciones de marca (BMW, Mercedes, etc.)", "Formación en vehículos eléctricos/híbridos"],
    idiomas: "Alemán A2-B1 para trato con clientes.",
    demanda: "media",
    tiempoEncontrar: "3-6 semanas",
    consejo: "Concesionarios oficiales pagan mejor pero exigen más. Talleres independientes son más accesibles.",
    keywords: ["mecanico suiza", "trabajo mecanico suiza", "mecanico suiza sueldo", "taller mecanico suiza", "mecanico coches suiza"],
  },
  construccion: {
    titleEs: "Albañil / Obrero de Construcción",
    descripcionLarga: "La construcción en Suiza paga muy bien comparado con España (peón: 4.800+ CHF, oficial: 5.500+ CHF). El trabajo es duro pero los convenios colectivos protegen bien al trabajador. Las ETT son la entrada más común.",
    requisitos: ["Experiencia demostrable en obra", "Buena forma física", "Carnet de conducir B (muy recomendable)"],
    certificaciones: ["Cursos SUVA de seguridad", "Carnet de grúa / maquinaria (si aplica)"],
    idiomas: "Alemán básico A1-A2. Se aprende en obra.",
    demanda: "muy alta",
    tiempoEncontrar: "1-2 semanas",
    consejo: "Inscríbete en ICM Bau y tempoX. Pueden colocarte en días.",
    keywords: ["albanil suiza", "trabajo construccion suiza", "peon suiza sueldo", "obrero suiza", "enconfrador suiza"],
  },
  logistica: {
    titleEs: "Conductor / Carretillero / Mozo de Almacén",
    descripcionLarga: "La logística es un sector fuerte en Suiza. Los conductores con carnet C/CE y ADR ganan muy bien. Los carretilleros y mozos de almacén también tienen buena demanda, especialmente cerca de los grandes centros logísticos.",
    requisitos: ["Carnet C/CE para camión (o B para furgoneta)", "Carnet de carretillero", "Disponibilidad para turnos"],
    certificaciones: ["ADR (mercancías peligrosas)", "CPC (Conductor profesional)", "Carnet carretillera suizo"],
    idiomas: "Alemán A2 mínimo para conductores. Para almacén, menos necesario.",
    demanda: "alta",
    tiempoEncontrar: "1-3 semanas",
    consejo: "Empresas como Planzer, Galliker y Camion Transport contratan directamente conductores.",
    keywords: ["conductor suiza", "camionero suiza sueldo", "trabajo logistica suiza", "carretillero suiza", "almacen suiza"],
  },
  hosteleria: {
    titleEs: "Cocinero / Camarero / Chef",
    descripcionLarga: "La hostelería suiza paga mucho mejor que en España (camarero: 4.200+ CHF, cocinero: 4.800+ CHF). Las temporadas de esquí (invierno) y verano son las mejores para encontrar trabajo. Se valora la experiencia en restaurantes de calidad.",
    requisitos: ["Experiencia en hostelería", "Disponibilidad para horarios partidos", "Buena presencia (para sala)"],
    certificaciones: ["Título de cocina (valorado)", "Certificado de manipulador de alimentos"],
    idiomas: "Alemán/Francés A2-B1 para sala. En cocina, menos necesario.",
    demanda: "alta",
    tiempoEncontrar: "2-4 semanas",
    consejo: "Alps Staffing y Adia especializan en hostelería. Las estaciones de esquí contratan en octubre.",
    keywords: ["cocinero suiza", "trabajo hosteleria suiza", "camarero suiza sueldo", "chef suiza", "hotel suiza trabajo"],
  },
  limpieza: {
    titleEs: "Limpiador/a / Personal de Mantenimiento",
    descripcionLarga: "El trabajo de limpieza en Suiza paga significativamente mejor que en España (3.800-4.800 CHF/mes). Es un punto de entrada común para recién llegados mientras mejoran el idioma. Los horarios suelen ser tempranos o nocturnos.",
    requisitos: ["Experiencia en limpieza profesional", "Disponibilidad horaria flexible", "Puntualidad y responsabilidad"],
    certificaciones: ["Ninguna obligatoria", "Cursos de productos químicos (opcional)"],
    idiomas: "Alemán A1-A2 suficiente. Se trabaja principalmente solo.",
    demanda: "muy alta",
    tiempoEncontrar: "1-2 semanas",
    consejo: "ISS, Vebego y Dussmann son grandes empresas de limpieza que contratan constantemente.",
    keywords: ["limpieza suiza", "trabajo limpieza suiza", "limpiadora suiza sueldo", "mantenimiento suiza", "conserje suiza"],
  },
  agricultura: {
    titleEs: "Agricultor / Temporero / Jardinero",
    descripcionLarga: "El trabajo agrícola en Suiza incluye viñedos, cultivos y jardinería. Los temporeros para vendimia (septiembre-octubre) y cosechas son muy demandados. Los jardineros cualificados (Landschaftsgärtner) ganan bien durante todo el año.",
    requisitos: ["Experiencia en trabajo agrícola", "Buena forma física", "Disponibilidad para trabajar al aire libre"],
    certificaciones: ["Carnet de tractor (opcional)", "Certificado fitosanitario (opcional)"],
    idiomas: "Alemán A1-A2 suficiente para trabajo de campo.",
    demanda: "media",
    tiempoEncontrar: "Variable según temporada",
    consejo: "Contacta directamente con explotaciones agrícolas. Agrimpuls es la bolsa de empleo agrícola oficial.",
    keywords: ["trabajo agricola suiza", "temporero suiza", "vendimia suiza", "jardinero suiza", "granja suiza trabajo"],
  },
};

type Props = {
  params: Promise<{ profesion: string }>;
};

export async function generateStaticParams() {
  return JOB_CATEGORIES.map((cat) => ({
    profesion: cat.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { profesion } = await params;
  const category = JOB_CATEGORIES.find((c) => c.slug === profesion);
  const data = PROFESION_DATA[profesion];

  if (!category || !data) {
    return { title: "Profesión no encontrada" };
  }

  // Título corto con la profesión principal (Google corta a ~60 caracteres)
  const principal = data.titleEs.split(" / ")[0];
  const title = { absolute: `Trabajar de ${principal} en Suiza: sueldo y requisitos` };
  const description = descripcionSeo(`Sueldo de ${data.titleEs.toLowerCase()} en Suiza: ${category.salarioMin.toLocaleString("de-CH")}–${category.salarioMax.toLocaleString("de-CH")} CHF al mes. ${data.descripcionLarga}`);

  return {
    title,
    description,
    keywords: [
      ...data.keywords,
      `${profesion} suiza`,
      `trabajo ${profesion} suiza`,
      `sueldo ${profesion} suiza`,
      "trabajar en suiza",
      "empleo suiza españoles",
    ],
    alternates: {
      canonical: `https://hispanosensuiza.ch/trabajo/${profesion}`,
    },
    openGraph: {
      title: title.absolute,
      description,
      url: `https://hispanosensuiza.ch/trabajo/${profesion}`,
      type: "article",
    },
  };
}

export default async function ProfesionPage({ params }: Props) {
  const { profesion } = await params;
  const category = JOB_CATEGORIES.find((c) => c.slug === profesion);
  const data = PROFESION_DATA[profesion];

  if (!category || !data) {
    notFound();
  }

  const fmt = (n: number) => n.toLocaleString("de-CH");
  const demandaColor = {
    "muy alta": "bg-green-100 text-green-800",
    "alta": "bg-blue-100 text-blue-800",
    "media": "bg-yellow-100 text-yellow-800",
  };

  // Filtrar ETTs relevantes
  const ettsRelevantes = AGENCIAS_ETT.filter(
    (ett) => ett.sector === "general" || ett.sector === profesion
  ).slice(0, 4);

  return (
    <main className="min-h-screen bg-[#F8F6F3]">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#0A0A0A] to-[#1a1a1a] text-white py-16">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-5xl">{category.icono}</span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${demandaColor[data.demanda]}`}>
              Demanda {data.demanda}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4" style={{ fontFamily: "var(--font-playfair)" }}>
            Trabajar de {data.titleEs} en Suiza
          </h1>
          <p className="text-lg text-gray-300 mb-6">
            {data.descripcionLarga}
          </p>

          {/* Salario destacado */}
          <div className="bg-white/10 backdrop-blur rounded-xl p-6 inline-block">
            <div className="text-sm text-gray-400 mb-1">Salario mensual bruto</div>
            <div className="text-3xl font-bold text-[#C8102E]">
              CHF {fmt(category.salarioMin)} – {fmt(category.salarioMax)}
            </div>
            <div className="text-sm text-gray-400 mt-1">
              ≈ €{fmt(Math.round(category.salarioMin * 0.95))} – €{fmt(Math.round(category.salarioMax * 0.95))}/mes
            </div>
          </div>
        </div>
      </section>

      {/* Contenido principal */}
      <section className="max-w-4xl mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Columna principal */}
          <div className="md:col-span-2 space-y-8">
            {/* Requisitos */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>📋</span> Requisitos
              </h2>
              <ul className="space-y-2">
                {data.requisitos.map((req, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-green-600 mt-1">✓</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Certificaciones */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🎓</span> Certificaciones valoradas
              </h2>
              <ul className="space-y-2">
                {data.certificaciones.map((cert, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-600 mt-1">★</span>
                    <span>{cert}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Idiomas */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🗣️</span> Idiomas necesarios
              </h2>
              <p className="text-gray-700">{data.idiomas}</p>
            </div>

            {/* Consejo */}
            <div className="bg-[#C8102E]/5 border border-[#C8102E]/20 rounded-xl p-6">
              <h2 className="text-xl font-bold mb-3 text-[#C8102E] flex items-center gap-2">
                <span>💡</span> Consejo de experto
              </h2>
              <p className="text-gray-700">{data.consejo}</p>
            </div>

            {/* Dónde buscar */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <span>🔍</span> Dónde buscar empleo
              </h2>

              <h3 className="font-semibold mb-3">Portales de empleo</h3>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {PORTALES_EMPLEO_BUSQUEDA.slice(0, 4).map((portal) => (
                  <a
                    key={portal.nombre}
                    href={buildUrl(portal.url, category.terms[0], "Zürich")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <span>{portal.logo}</span>
                    <span className="font-medium">{portal.nombre}</span>
                  </a>
                ))}
              </div>

              <h3 className="font-semibold mb-3">ETTs especializadas</h3>
              <div className="grid grid-cols-2 gap-3">
                {ettsRelevantes.map((ett) => (
                  <a
                    key={ett.nombre}
                    href={buildUrl(ett.url, category.terms[0], "Zürich")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                  >
                    <span>{ett.logo}</span>
                    <div>
                      <div className="font-medium">{ett.nombre}</div>
                      <div className="text-xs text-gray-500">{ett.desc}</div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Resumen rápido */}
            <div className="bg-white rounded-xl p-6 shadow-sm sticky top-20">
              <h3 className="font-bold mb-4">Resumen rápido</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Salario</span>
                  <span className="font-semibold">CHF {fmt(category.salarioMin)}-{fmt(category.salarioMax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Demanda</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${demandaColor[data.demanda]}`}>
                    {data.demanda}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tiempo encontrar</span>
                  <span className="font-semibold">{data.tiempoEncontrar}</span>
                </div>
              </div>

              <hr className="my-4" />

              <Link
                href="/trabajo/buscador"
                className="block w-full text-center bg-[#C8102E] text-white py-3 rounded-lg font-semibold hover:bg-[#a00d24] transition"
              >
                🔍 Buscar ofertas ahora
              </Link>

              <Link
                href="/herramientas/salario-neto"
                className="block w-full text-center border border-gray-300 py-3 rounded-lg font-semibold hover:bg-gray-50 transition mt-3"
              >
                💰 Calcular salario neto
              </Link>
            </div>

            {/* CTA Newsletter */}
            <div className="bg-gradient-to-br from-[#C8102E] to-[#8B0000] text-white rounded-xl p-6">
              <h3 className="font-bold mb-2">¿Buscas trabajo en Suiza?</h3>
              <p className="text-sm text-white/80 mb-4">
                Recibe las mejores ofertas de {category.label} cada semana.
              </p>
              <Link
                href="/recursos/checklist-emigrar"
                className="block w-full text-center bg-white text-[#C8102E] py-2 rounded-lg font-semibold hover:bg-gray-100 transition"
              >
                📥 Descargar checklist gratis
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Otras profesiones */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-6">Otras profesiones demandadas</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {JOB_CATEGORIES.filter((c) => c.slug !== profesion).slice(0, 8).map((cat) => (
              <Link
                key={cat.slug}
                href={`/trabajo/${cat.slug}`}
                className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <span className="text-2xl">{cat.icono}</span>
                <span className="font-medium text-sm">{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Schema.org */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: `Trabajar de ${data.titleEs} en Suiza: Guía Completa`,
            description: data.descripcionLarga,
            author: {
              "@type": "Organization",
              name: "HispanosEnSuiza",
            },
            publisher: {
              "@type": "Organization",
              name: "HispanosEnSuiza",
              url: "https://hispanosensuiza.ch",
            },
            mainEntityOfPage: `https://hispanosensuiza.ch/trabajo/${profesion}`,
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Occupation",
            name: data.titleEs,
            occupationLocation: {
              "@type": "Country",
              name: "Switzerland",
            },
            estimatedSalary: {
              "@type": "MonetaryAmountDistribution",
              name: "Salario mensual",
              currency: "CHF",
              minValue: category.salarioMin,
              maxValue: category.salarioMax,
              unitText: "MONTH",
            },
            skills: data.requisitos.join(", "),
          }),
        }}
      />
    </main>
  );
}
