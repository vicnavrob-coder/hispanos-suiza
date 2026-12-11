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
};
