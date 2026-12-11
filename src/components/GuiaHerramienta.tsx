import Link from "next/link";
import { faqSchema } from "@/lib/seo";
import type { ReactNode } from "react";

export type Faq = { pregunta: string; respuesta: string };

/**
 * Texto visible bajo una herramienta: cómo funciona, ejemplos y preguntas frecuentes.
 * Las mismas FAQs se usan en los datos estructurados (Google exige que se vean en la página).
 */
export default function GuiaHerramienta({
  titulo,
  secciones,
  faqs,
  relacionados = [],
  conSchema = false,
}: {
  titulo: string;
  secciones: { h: string; c: ReactNode }[];
  faqs: Faq[];
  relacionados?: { href: string; t: string }[];
  /** Añadir aquí los datos estructurados de las FAQs (si la página no los pone ya) */
  conSchema?: boolean;
}) {
  return (
    <section className="max-w-3xl mx-auto px-4 pb-16 pt-4">
      {conSchema && faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(faqs)) }} />
      )}
      <h2 className="text-2xl md:text-3xl font-bold mb-6">{titulo}</h2>
      <div className="space-y-8">
        {secciones.map((s) => (
          <div key={s.h}>
            <h3 className="text-xl font-bold mb-2">{s.h}</h3>
            <div className="text-gray-700 leading-relaxed space-y-3 text-[15px] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_table]:w-full [&_table]:text-sm [&_td]:border-b [&_td]:border-gray-100 [&_td]:py-2 [&_th]:text-left [&_th]:py-2 [&_th]:border-b">
              {s.c}
            </div>
          </div>
        ))}
      </div>

      {faqs.length > 0 && (
        <>
          <h3 className="text-xl font-bold mt-10 mb-3">Preguntas frecuentes</h3>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <details key={f.pregunta} className="bg-white border border-gray-100 rounded-xl p-4 group" open={i === 0}>
                <summary className="font-semibold cursor-pointer list-none flex justify-between gap-3">
                  {f.pregunta}
                  <span className="text-gray-400 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-sm text-gray-600 leading-relaxed mt-2">{f.respuesta}</p>
              </details>
            ))}
          </div>
        </>
      )}

      {relacionados.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-2">
          {relacionados.map((r) => (
            <Link key={r.href} href={r.href} className="text-sm font-semibold px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-700">
              {r.t} →
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
