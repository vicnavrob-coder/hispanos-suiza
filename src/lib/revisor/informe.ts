/** Informe en español para el usuario, generado con código (sin modelo): las cifras son exactamente las del motor. */
import type { Hallazgo, Resultado, Expediente } from "./schema";

const chf = (n: number) => n.toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const CONF: Record<Hallazgo["confianza"], string> = { alta: "seguro", media: "probable", baja: "dudoso" };
const QUIEN: Record<NonNullable<Hallazgo["aQuien"]>, string> = {
  empresa: "la empresa",
  aseguradora: "la aseguradora",
  hacienda: "Hacienda",
  sindicato: "el sindicato",
};

function seccion(titulo: string, hs: Hallazgo[], conImporte: boolean): string {
  if (!hs.length) return "";
  let s = `\n## ${titulo}\n\n`;
  if (conImporte) {
    s += `| Concepto | Bruto | Neto aprox. | ¿Es seguro? | A quién |\n|---|---:|---:|---|---|\n`;
    for (const h of hs)
      s += `| ${h.titulo} | ${h.importeBruto != null ? chf(h.importeBruto) : "—"} | ${h.importeNeto != null ? chf(h.importeNeto) : "—"} | ${CONF[h.confianza]} | ${h.aQuien ? QUIEN[h.aQuien] : "—"} |\n`;
    s += "\n";
  }
  for (const h of hs) {
    s += `**${h.titulo}**\n${h.explicacion}\n`;
    if (h.accion) s += `→ ${h.accion}\n`;
    if (h.baseLegal.length) s += `<small>Base legal: ${h.baseLegal.join(" · ")}</small>\n`;
    s += "\n";
  }
  return s;
}

export function informeMarkdown(exp: Expediente, r: Resultado, dudas: string[] = []): string {
  const by = (t: Hallazgo["tipo"]) => r.hallazgos.filter((h) => h.tipo === t);
  const t = r.totales;
  let s = `# Revisión de tus nóminas y pagos\n\n`;
  if (exp.contrato) s += `${exp.contrato.trabajador} · ${exp.contrato.empleador}${exp.accidente ? ` · accidente del ${exp.accidente.fecha.split("-").reverse().join(".")}` : ""}\n\n`;
  s += `| | CHF netos |\n|---|---:|\n`;
  s += `| Ya cobrado | ${chf(t.cobradoNeto)} |\n`;
  s += `| Te llega solo (pendiente) | ${chf(t.pendienteNeto)} |\n`;
  s += `| **Puedes reclamar** | **${chf(t.reclamableNeto)}** |\n\n`;

  s += seccion("Lo que te deben (hay que reclamarlo)", by("debe"), true);
  s += seccion("Lo que te llega solo", by("pendiente"), true);
  s += seccion("Para preguntar o comprobar", by("revisar"), false);
  const ok = by("ok");
  if (ok.length) s += `\n## Lo que está bien\n\n${ok.map((h) => `- **${h.titulo}.** ${h.explicacion}`).join("\n")}\n`;

  if (r.tarifa?.pagada) {
    s += `\n<details><summary>Cómo he comprobado la tarifa diaria</summary>\n\n| Cálculo | Tarifa | ¿Coincide con ${chf(r.tarifa.pagada)}? |\n|---|---:|---|\n`;
    for (const x of r.tarifa.hipotesis) s += `| ${x.nombre} | ${chf(x.tarifa)} | ${x.coincide ? "✅" : ""} |\n`;
    s += `\n</details>\n`;
  }
  if (dudas.length) s += `\n## Datos que no he podido leer bien\n\n${dudas.map((d) => `- ${d}`).join("\n")}\n`;
  s += `\n---\n*Revisión orientativa hecha con tus documentos y la ley suiza vigente. No es asesoramiento jurídico. Si la empresa o la aseguradora no te dan la razón, consulta con tu sindicato (Unia, Syna) o con un abogado.*\n`;
  return s;
}
