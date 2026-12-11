import Link from "next/link";
import type { ReactNode } from "react";
import type { Faq } from "@/components/GuiaHerramienta";

/**
 * Texto de ayuda visible bajo cada herramienta (y FAQs para los datos estructurados).
 * Cifras de 2026 salvo que se diga otra cosa. Fuentes: AHV/IV (ahv-iv.ch), SECO, ESTV, SEM, BAG.
 */
type Guia = { titulo: string; secciones: { h: string; c: ReactNode }[]; faqs: Faq[]; relacionados: { href: string; t: string }[] };

export const GUIAS: Record<string, Guia> = {
  "impuesto-fuente": {
    titulo: "Cómo funciona el impuesto a la fuente (Quellensteuer)",
    secciones: [
      {
        h: "Quién lo paga",
        c: (
          <>
            <p>
              Si eres extranjero y no tienes el permiso C, tu empresa te descuenta el impuesto cada mes directamente de la nómina: es el
              <strong> impuesto a la fuente</strong> (Quellensteuer en alemán, impôt à la source en francés). Lo pagan quienes tienen permiso
              B, L o G. No lo pagas si estás casado con una persona suiza o con permiso C: en ese caso haces la declaración normal.
            </p>
            <p>Con el permiso C pasas al sistema ordinario: declaración anual y pago por plazos, como los suizos.</p>
          </>
        ),
      },
      {
        h: "De qué depende cuánto te retienen",
        c: (
          <>
            <p>Cada cantón publica sus tablas. El porcentaje sube con el salario y cambia según tu situación:</p>
            <ul>
              <li><strong>Tarifa A:</strong> soltero, separado o divorciado sin hijos a cargo.</li>
              <li><strong>Tarifa B:</strong> casado y solo tú tienes ingresos.</li>
              <li><strong>Tarifa C:</strong> casado y trabajáis los dos.</li>
              <li><strong>Tarifa H:</strong> vives solo con tus hijos.</li>
              <li>A cada tarifa se le añade el número de hijos (A0, B2…) y si pagas impuesto de iglesia (Y) o no (N).</li>
            </ul>
            <p>
              Por eso dos personas con el mismo sueldo pueden pagar muy distinto: un soltero en Ginebra paga bastante más que una persona
              casada con dos hijos en Zug.
            </p>
          </>
        ),
      },
      {
        h: "Cuándo te conviene hacer la declaración (y recuperar dinero)",
        c: (
          <>
            <p>Desde 2021 la regla es esta:</p>
            <ul>
              <li><strong>Si ganas 120.000 CHF brutos al año o más,</strong> tienes que hacer una declaración ordinaria posterior (NOV). El cantón te la manda.</li>
              <li><strong>Si ganas menos,</strong> puedes pedirla tú antes del 31 de marzo del año siguiente. Una vez la pides, la harás también los años siguientes.</li>
            </ul>
            <p>
              Conviene pedirla si tienes gastos que el impuesto a la fuente no tiene en cuenta: aportaciones al <Link href="/blog/pilar-3a-suiza-guia-hispanohablantes">pilar 3a</Link> (hasta
              7.258 CHF en 2026), compras de años en la caja de pensiones, gastos de guardería o intereses de deudas. Si tu salario es tu único
              ingreso y no tienes esos gastos, normalmente no ganas nada.
            </p>
          </>
        ),
      },
      {
        h: "Cómo calcula esta herramienta",
        c: (
          <p>
            Partimos de una tasa de referencia de cada cantón y la ajustamos según tu salario (el porcentaje sube cuanto más ganas), tu estado
            civil y tus hijos. Es una estimación para hacerte una idea y comparar cantones; la cifra exacta está en las tablas oficiales de
            tu cantón y en tu nómina.
          </p>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Qué es el Quellensteuer o impuesto a la fuente?", respuesta: "Es el impuesto que la empresa retiene cada mes de la nómina de los trabajadores extranjeros sin permiso C. Varía según el cantón, el salario, el estado civil, los hijos y si pagas impuesto de iglesia." },
      { pregunta: "¿Quién paga el impuesto a la fuente en Suiza?", respuesta: "Los trabajadores extranjeros con permiso B, L o G. No lo pagan quienes tienen permiso C ni quienes están casados con una persona suiza o con permiso C: esas personas hacen la declaración ordinaria." },
      { pregunta: "¿Puedo recuperar parte del impuesto a la fuente?", respuesta: "Sí, pidiendo una declaración ordinaria posterior antes del 31 de marzo del año siguiente. Sale a cuenta si tienes gastos deducibles como el pilar 3a, compras en la caja de pensiones o guardería. Si ganas 120.000 CHF o más al año, la declaración es obligatoria." },
      { pregunta: "¿Qué significa la tarifa A0N o C2Y de mi nómina?", respuesta: "La letra es tu situación (A soltero, B casado con un ingreso, C casados con dos ingresos, H monoparental), el número son los hijos a cargo y la última letra indica si pagas impuesto de iglesia (Y) o no (N)." },
      { pregunta: "¿El 13.º sueldo paga impuesto a la fuente?", respuesta: "Sí. Se suma al salario del mes en que se cobra y se aplica la tabla de ese mes, por eso ese mes la retención suele ser más alta." },
    ],
    relacionados: [
      { href: "/herramientas/salario-neto", t: "Calcular el salario neto" },
      { href: "/blog/quellensteuer-impuesto-fuente-suiza-guia", t: "Guía completa del Quellensteuer" },
      { href: "/herramientas/revisor-nominas", t: "Revisar mi nómina" },
    ],
  },

  "salario-neto": {
    titulo: "Qué te descuentan de la nómina en Suiza",
    secciones: [
      {
        h: "Los descuentos uno a uno (2026)",
        c: (
          <table>
            <thead><tr><th>Concepto</th><th>Lo que pagas tú</th></tr></thead>
            <tbody>
              <tr><td>AHV/IV/EO (pensión pública, invalidez y bajas por maternidad o servicio militar)</td><td>5,3 %</td></tr>
              <tr><td>ALV (seguro de paro)</td><td>1,1 % hasta 148.200 CHF al año</td></tr>
              <tr><td>NBU (accidentes fuera del trabajo, si trabajas 8 h o más por semana)</td><td>Depende de la empresa; suele estar entre el 0,7 y el 1,5 %</td></tr>
              <tr><td>BVG/LPP (caja de pensiones, 2.º pilar)</td><td>Solo si ganas más de 22.680 CHF al año; sube con la edad y depende del plan de la empresa</td></tr>
              <tr><td>KTG (seguro de bajas por enfermedad)</td><td>Opcional para la empresa; si lo tiene, a menudo paga una parte el trabajador</td></tr>
              <tr><td>Impuesto a la fuente</td><td>Solo sin permiso C; según cantón, sueldo y situación familiar</td></tr>
            </tbody>
          </table>
        ),
      },
      {
        h: "Lo que no se descuenta (y tienes que pagar tú)",
        c: (
          <p>
            El <strong>seguro médico</strong> no sale de la nómina: lo contratas y lo pagas tú cada mes, y es obligatorio en los 3 primeros
            meses. Según el cantón, un adulto paga de media entre 430 y 760 CHF al mes en 2027. Tenlo en cuenta al comparar ofertas de trabajo:
            300 CHF más de sueldo en Ginebra pueden irse en el seguro.
          </p>
        ),
      },
      {
        h: "Bruto anual, 12 o 13 pagas",
        c: (
          <p>
            En Suiza el sueldo se negocia en bruto anual. Muchas empresas lo pagan en 13 pagas (el 13.º sueldo llega en noviembre o diciembre),
            pero no es obligatorio por ley: mira tu contrato. Si comparas con España o Latinoamérica, compara siempre el neto anual después de
            seguro médico y alquiler.
          </p>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Cuánto se descuenta del salario bruto en Suiza?", respuesta: "Las cotizaciones sociales suman alrededor de un 10–15 % (AHV 5,3 %, paro 1,1 %, accidentes y caja de pensiones). Si no tienes permiso C, se suma el impuesto a la fuente, que va de muy poco en sueldos bajos a más del 15 % en sueldos altos según el cantón." },
      { pregunta: "¿Qué es el AHV (AVS)?", respuesta: "Es la pensión pública suiza (primer pilar). Cotizas el 5,3 % de tu salario y la empresa pone otro 5,3 %, junto con el seguro de invalidez (IV) y el de pérdida de ingresos (EO)." },
      { pregunta: "¿El seguro médico se descuenta de la nómina?", respuesta: "No. Lo contratas tú con la aseguradora que elijas y lo pagas aparte cada mes. Es obligatorio para todos los residentes." },
      { pregunta: "¿Qué cantón tiene menos impuestos?", respuesta: "Zug, Schwyz y Nidwalden están entre los que menos impuestos cobran; Ginebra, Vaud y Neuchâtel, entre los que más. La diferencia crece cuanto más ganas." },
    ],
    relacionados: [
      { href: "/herramientas/impuesto-fuente", t: "Calcular el impuesto a la fuente" },
      { href: "/herramientas/revisor-nominas", t: "Revisar mi nómina" },
      { href: "/ciudades", t: "Coste de vida por ciudad" },
    ],
  },

  "comparador-ciudades": {
    titulo: "Cómo elegir ciudad en Suiza",
    secciones: [
      {
        h: "Lo que más cambia de una ciudad a otra",
        c: (
          <ul>
            <li><strong>Alquiler:</strong> es la mayor diferencia. Un piso de 3,5 habitaciones va de unos 1.400 CHF en Biel/Bienne a más de 3.000 en Zúrich o Ginebra.</li>
            <li><strong>Seguro médico:</strong> la prima media de un adulto va de unos 430 CHF en Zug a unos 760 en Ginebra (2027).</li>
            <li><strong>Impuestos:</strong> dependen del cantón y del municipio; Zug y Schwyz cobran mucho menos que Ginebra o Vaud.</li>
            <li><strong>Idioma:</strong> en la Suiza francesa te piden francés; en la alemana, alemán (y en la calle se habla dialecto).</li>
          </ul>
        ),
      },
      {
        h: "Antes de decidir",
        c: (
          <p>
            Calcula lo que te queda después de alquiler y seguro, no solo el sueldo. Y mira las <Link href="/ciudades">fichas de cada ciudad</Link>:
            barrios con su alquiler, oficina de registro, consulado y comunidad hispana.
          </p>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Cuál es la ciudad más barata para vivir en Suiza?", respuesta: "Entre las ciudades grandes, Biel/Bienne, San Galo y Friburgo tienen alquileres bastante más bajos que Zúrich o Ginebra. Pero mira también el seguro médico y los impuestos: en Lugano, por ejemplo, el alquiler es moderado y la prima del seguro es de las más altas." },
      { pregunta: "¿Qué ciudad suiza paga mejor?", respuesta: "Zúrich, Basilea y Zug tienen los salarios medianos más altos, sobre todo en finanzas, farmacia y tecnología. También son de las más caras para vivir." },
      { pregunta: "¿Dónde hay más hispanohablantes en Suiza?", respuesta: "En Ginebra, Vaud (Lausana) y Zúrich viven las comunidades españolas y latinoamericanas más grandes. En las fichas de cada ciudad tienes la cifra oficial y dónde está el consulado." },
    ],
    relacionados: [
      { href: "/ciudades", t: "Las 16 ciudades" },
      { href: "/herramientas/salario-neto", t: "Calcular el salario neto" },
    ],
  },

  "permiso-trabajo": {
    titulo: "Qué permiso te corresponde en Suiza",
    secciones: [
      {
        h: "Si tienes pasaporte de la UE (España incluida)",
        c: (
          <>
            <p>Gracias al acuerdo de libre circulación, con un contrato de trabajo el permiso es casi un trámite:</p>
            <ul>
              <li><strong>Contrato de hasta 3 meses:</strong> no necesitas permiso. La empresa te da de alta en el procedimiento de notificación (hasta 90 días de trabajo al año).</li>
              <li><strong>Contrato de 3 a 12 meses:</strong> permiso L, por la duración del contrato.</li>
              <li><strong>Contrato de un año o indefinido:</strong> permiso B, válido 5 años.</li>
              <li><strong>Vives en un país vecino y vuelves a casa cada semana:</strong> permiso G (fronterizo).</li>
              <li><strong>Permiso C:</strong> los españoles pueden pedirlo tras 5 años seguidos de residencia, por un acuerdo entre Suiza y España.</li>
            </ul>
            <p>También puedes venir a buscar trabajo: los primeros 3 meses no necesitas permiso, solo registrarte si te alojas en un piso.</p>
          </>
        ),
      },
      {
        h: "Si eres de un país latinoamericano sin pasaporte europeo",
        c: (
          <>
            <p>Es mucho más difícil. Suiza solo da permisos de trabajo a personas de fuera de la UE si:</p>
            <ul>
              <li>son <strong>personal cualificado</strong> (normalmente con título universitario y varios años de experiencia),</li>
              <li>la empresa demuestra que no encontró a nadie adecuado en Suiza ni en la UE,</li>
              <li>el sueldo y las condiciones son los habituales del sector, y</li>
              <li>queda cupo: cada año hay un número limitado de permisos.</li>
            </ul>
            <p>
              El permiso lo pide la empresa, no tú. El B para no europeos se renueva cada año y el C suele llegar a los 10 años (antes con buena
              integración). Si tienes un abuelo español o italiano, mira si puedes conseguir esa nacionalidad: cambia por completo tus opciones.
            </p>
          </>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Necesito permiso para trabajar en Suiza siendo español?", respuesta: "Sí, salvo contratos de hasta 3 meses (basta con la notificación de la empresa). Con contrato de 3 a 12 meses te dan el permiso L, y con contrato de un año o indefinido el B, que dura 5 años." },
      { pregunta: "¿Cuántos años hacen falta para el permiso C?", respuesta: "Los españoles pueden pedirlo tras 5 años de residencia por un acuerdo bilateral. Para la mayoría de personas de fuera de la UE son 10 años, aunque se puede pedir antes con buena integración." },
      { pregunta: "¿Puede un latinoamericano trabajar en Suiza?", respuesta: "Sí, pero solo si es personal cualificado, la empresa demuestra que no encontró a nadie en Suiza ni en la UE y queda cupo. Con pasaporte español o italiano se aplican las reglas de la UE." },
      { pregunta: "¿Puedo ir a Suiza a buscar trabajo?", respuesta: "Con pasaporte de la UE, sí: los primeros 3 meses no necesitas permiso. Sin pasaporte europeo solo puedes entrar como turista y no puedes trabajar sin un permiso que pida la empresa." },
    ],
    relacionados: [
      { href: "/blog/permiso-residencia-suiza-tipos-tramites", t: "Guía de permisos L, B, C y G" },
      { href: "/latinoamericanos", t: "Emigrar desde Latinoamérica" },
      { href: "/trabajo", t: "Buscar trabajo" },
    ],
  },

  "comparador-salarios": {
    titulo: "Cómo leer los salarios suizos",
    secciones: [
      {
        h: "Bruto anual y mediana",
        c: (
          <p>
            En Suiza los sueldos se hablan en bruto anual. La mediana del país es de unos 7.000 CHF brutos al mes a jornada completa
            (Oficina Federal de Estadística, 2024): la mitad de la gente gana más y la otra mitad menos. Los sueldos más altos están en
            finanzas, farmacia y tecnología; los más bajos, en hostelería, comercio y limpieza.
          </p>
        ),
      },
      {
        h: "Convenios y salarios mínimos",
        c: (
          <p>
            Muchos sectores tienen convenio colectivo (CCT/GAV) con sueldos mínimos obligatorios: construcción, hostelería, limpieza, trabajo
            temporal… Además, cinco cantones tienen salario mínimo por ley (Ginebra, Neuchâtel, Jura, Tesino y Basilea-Ciudad). Si cobras menos
            de lo que marca tu convenio, puedes reclamar la diferencia.
          </p>
        ),
      },
      {
        h: "Para negociar",
        c: (
          <p>
            Compara tu oferta con la calculadora oficial de salarios de la Confederación (Salarium) y con estas cifras. Ten en cuenta la
            experiencia, el cantón y si el sueldo es en 12 o 13 pagas.
          </p>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Cuál es el salario medio en Suiza?", respuesta: "La mediana es de unos 7.000 CHF brutos al mes a jornada completa (2024). Varía mucho por sector, cantón y experiencia." },
      { pregunta: "¿Hay salario mínimo en Suiza?", respuesta: "No a nivel nacional. Cinco cantones tienen salario mínimo por ley (Ginebra, Neuchâtel, Jura, Tesino y Basilea-Ciudad) y muchos sectores tienen mínimos obligatorios por convenio colectivo." },
      { pregunta: "¿Cuánto gana un trabajador sin estudios en Suiza?", respuesta: "Depende del sector: en los que tienen convenio colectivo, como hostelería, limpieza o construcción, hay sueldos mínimos obligatorios que cambian según el cantón, la formación y la experiencia. Consulta el convenio de tu sector antes de firmar." },
    ],
    relacionados: [
      { href: "/herramientas/salario-neto", t: "Pasar de bruto a neto" },
      { href: "/herramientas/revisor-nominas", t: "¿Te pagan lo que toca?" },
      { href: "/blog/salarios-por-sector-suiza-2026", t: "Salarios por sector" },
    ],
  },

  "coste-vida": {
    titulo: "En qué se va el dinero en Suiza",
    secciones: [
      {
        h: "Los tres gastos grandes",
        c: (
          <ul>
            <li><strong>Alquiler:</strong> suele ser un 25–35 % del sueldo. Un piso de 3,5 habitaciones va de unos 1.400 CHF en ciudades medianas a más de 3.000 en Zúrich o Ginebra.</li>
            <li><strong>Seguro médico:</strong> obligatorio y por persona, también por cada hijo. De media, de 430 a 760 CHF al mes por adulto según el cantón (2027).</li>
            <li><strong>Impuestos:</strong> si no tienes permiso C te los descuentan de la nómina; si lo tienes, guarda dinero para pagarlos.</li>
          </ul>
        ),
      },
      {
        h: "Gastos que sorprenden al llegar",
        c: (
          <ul>
            <li>Fianza del piso: hasta 3 meses de alquiler, en una cuenta bloqueada.</li>
            <li>Canon de radio y televisión (Serafe): algo más de 300 CHF al año por hogar.</li>
            <li>Seguro de responsabilidad civil y de hogar: casi todos los caseros lo piden.</li>
            <li>Guardería: puede pasar de 2.000 CHF al mes por niño a jornada completa si no tienes ayudas.</li>
          </ul>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿Cuánto dinero necesito para vivir en Suiza?", respuesta: "Una persona sola necesita unos 3.000–4.200 CHF al mes según la ciudad, contando alquiler, seguro médico, transporte y comida. Una familia de cuatro, entre 5.000 y 7.500 CHF sin guardería." },
      { pregunta: "¿Cuánto dinero llevar para el primer mes?", respuesta: "Cuenta con la fianza del piso (hasta 3 meses de alquiler), el primer alquiler, el seguro médico y unos gastos de instalación: fácilmente entre 6.000 y 10.000 CHF." },
      { pregunta: "¿Qué ciudad suiza es más barata?", respuesta: "Entre las ciudades grandes, Biel/Bienne, San Galo, Friburgo y Thun tienen alquileres claramente más bajos que Zúrich, Ginebra o Zug." },
    ],
    relacionados: [
      { href: "/ciudades", t: "Coste por ciudad" },
      { href: "/blog/presupuesto-primer-mes-suiza-2026", t: "Presupuesto del primer mes" },
    ],
  },

  "seguros-medicos": {
    titulo: "Cómo funciona el seguro médico en Suiza",
    secciones: [
      {
        h: "Lo básico",
        c: (
          <ul>
            <li>Es <strong>obligatorio</strong> para todo el que vive en Suiza. Tienes 3 meses desde que llegas para contratarlo, y cubre desde el día de llegada.</li>
            <li>El seguro básico (LAMal/KVG) cubre lo mismo en todas las aseguradoras; solo cambia el precio y el servicio.</li>
            <li>No sale de la nómina: lo pagas tú cada mes.</li>
          </ul>
        ),
      },
      {
        h: "Cómo pagar menos",
        c: (
          <ul>
            <li><strong>Franquicia:</strong> va de 300 a 2.500 CHF al año. Cuanto más alta, más barata la cuota, pero pagas tú las primeras facturas. Si casi no vas al médico, la de 2.500 sale a cuenta.</li>
            <li><strong>Modelo:</strong> médico de familia, HMO o telemedicina son más baratos que el modelo libre, a cambio de llamar o ir primero a tu médico.</li>
            <li><strong>Accidentes:</strong> si trabajas 8 horas o más por semana, ya te cubre el seguro de accidentes de la empresa: quítalo del seguro médico.</li>
            <li><strong>Ayudas:</strong> con ingresos bajos el cantón paga parte de la cuota (reducción de primas).</li>
          </ul>
        ),
      },
      {
        h: "Cambiar de aseguradora",
        c: <p>Puedes cambiar cada año: la carta de baja tiene que llegar antes del 30 de noviembre. Las nuevas primas se publican a finales de septiembre.</p>,
      },
    ],
    faqs: [
      { pregunta: "¿Cuánto cuesta el seguro médico en Suiza?", respuesta: "Depende del cantón, la edad, la franquicia y el modelo. En 2027 la prima media de un adulto va de unos 430 CHF al mes en Zug a unos 760 en Ginebra. Con franquicia alta y modelo alternativo se paga bastante menos." },
      { pregunta: "¿Qué franquicia elijo?", respuesta: "Si vas poco al médico, la de 2.500 CHF suele salir más barata en total. Si tienes una enfermedad crónica o gastos médicos seguros, la de 300 CHF." },
      { pregunta: "¿Cuándo puedo cambiar de seguro médico?", respuesta: "Cada año, para el 1 de enero. La baja tiene que llegar a tu aseguradora antes del 30 de noviembre." },
      { pregunta: "¿El seguro complementario es obligatorio?", respuesta: "No. Solo el básico es obligatorio. El complementario (dentista, gafas, habitación privada…) es voluntario y la aseguradora puede rechazarte." },
    ],
    relacionados: [
      { href: "/seguros/asesoria", t: "Asesoría gratis en español" },
      { href: "/blog/sistema-salud-suiza-como-funciona-extranjeros", t: "Cómo funciona la sanidad" },
    ],
  },

  "generador-cv": {
    titulo: "Cómo es un CV suizo",
    secciones: [
      {
        h: "Lo que esperan las empresas suizas",
        c: (
          <ul>
            <li><strong>Foto profesional:</strong> sigue siendo lo habitual.</li>
            <li><strong>Datos personales:</strong> fecha de nacimiento, nacionalidad y tipo de permiso (o «ciudadano UE»).</li>
            <li><strong>Dos páginas como máximo,</strong> empezando por lo más reciente.</li>
            <li><strong>Idiomas con nivel europeo</strong> (A1–C2): es lo primero que miran.</li>
            <li><strong>Certificados de trabajo (Arbeitszeugnis):</strong> en Suiza se adjuntan los certificados de empresas anteriores y los títulos.</li>
          </ul>
        ),
      },
      {
        h: "El dosier completo",
        c: (
          <p>
            Una candidatura suiza es un dosier en un solo PDF: carta de motivación, CV, certificados de trabajo y títulos. La carta va en el
            idioma de la oferta (alemán, francés o italiano). El <Link href="/productos/swiss-starter-pack">Swiss Starter Pack</Link> incluye
            plantillas de carta en alemán y francés.
          </p>
        ),
      },
    ],
    faqs: [
      { pregunta: "¿El CV suizo lleva foto?", respuesta: "Sí, es lo habitual: una foto profesional, de frente y con fondo neutro." },
      { pregunta: "¿Qué datos personales pongo en un CV suizo?", respuesta: "Nombre, contacto, fecha de nacimiento, nacionalidad y permiso de trabajo. El estado civil es opcional." },
      { pregunta: "¿Cuánto debe ocupar?", respuesta: "Dos páginas como máximo. Los detalles van en los certificados de trabajo, que se adjuntan aparte." },
    ],
    relacionados: [
      { href: "/blog/cv-suizo-como-adaptar-curriculum-espanol", t: "Adaptar tu CV paso a paso" },
      { href: "/blog/carta-motivacion-suiza-ejemplos-como-escribir", t: "Carta de motivación" },
      { href: "/productos/swiss-starter-pack", t: "Swiss Starter Pack" },
    ],
  },

  "revisor-nominas": {
    titulo: "Qué revisa el revisor de nóminas",
    secciones: [
      {
        h: "Lo que comprueba",
        c: (
          <ul>
            <li>Que te descuenten bien AHV, paro, accidentes y caja de pensiones.</li>
            <li>Horas extra: si te las pagan con el recargo del 25 % que marca la ley, o si tu contrato lo excluye.</li>
            <li>Vacaciones: mínimo 4 semanas (5 si tienes menos de 20 años), y que no te las metan en el sueldo por hora si trabajas de forma regular.</li>
            <li>13.º sueldo, bajas por enfermedad y accidente, días de fiesta y salario mínimo del convenio o del cantón.</li>
          </ul>
        ),
      },
      {
        h: "Cuánto tiempo tienes para reclamar",
        c: <p>Las deudas de salario prescriben a los 5 años. Si te deben dinero, puedes reclamarlo aunque ya no trabajes en la empresa.</p>,
      },
    ],
    faqs: [],
    relacionados: [
      { href: "/trabajo/unia", t: "Sindicato UNIA en español" },
      { href: "/herramientas/salario-neto", t: "Calcular el salario neto" },
    ],
  },
};
