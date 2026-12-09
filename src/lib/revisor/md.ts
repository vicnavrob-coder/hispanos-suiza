/**
 * Markdown → HTML mínimo para el informe y la carta del revisor
 * (títulos, tablas, listas, negrita, cursiva, separadores, <small> y <details>).
 * Escapa todo el HTML salvo esas etiquetas.
 */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function enLinea(s: string): string {
  return esc(s)
    .replace(/&lt;(\/?)(small|summary)&gt;/g, "<$1$2>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/(^|[\s(])_(?!\s)(.+?)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
}

const celdas = (fila: string) => fila.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function mdAHtml(md: string): string {
  const lineas = md.replace(/\r/g, "").split("\n");
  const out: string[] = [];
  let parrafo: string[] = [];
  const cerrarParrafo = () => {
    if (parrafo.length) out.push(`<p>${parrafo.map(enLinea).join("<br/>")}</p>`);
    parrafo = [];
  };

  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    const t = l.trim();
    if (!t) { cerrarParrafo(); continue; }

    const h = /^(#{1,4})\s+(.*)$/.exec(t);
    if (h) { cerrarParrafo(); const n = h[1].length; out.push(`<h${n}>${enLinea(h[2])}</h${n}>`); continue; }

    if (/^(-{3,}|\*{3,})$/.test(t)) { cerrarParrafo(); out.push("<hr/>"); continue; }

    if (/^<details>/.test(t)) {
      cerrarParrafo();
      const sum = /<summary>(.*?)<\/summary>/.exec(t);
      out.push(`<details>${sum ? `<summary>${enLinea(sum[1])}</summary>` : ""}`);
      continue;
    }
    if (t === "</details>") { cerrarParrafo(); out.push("</details>"); continue; }

    // Tabla: fila con | seguida de separador |---|
    if (t.startsWith("|") && i + 1 < lineas.length && /^\|?\s*:?-{2,}/.test(lineas[i + 1].trim())) {
      cerrarParrafo();
      const alin = celdas(lineas[i + 1]).map((c) => (c.endsWith(":") ? ' style="text-align:right"' : ""));
      const cab = celdas(t);
      let html = `<div class="tabla"><table><thead><tr>${cab.map((c, j) => `<th${alin[j] ?? ""}>${enLinea(c)}</th>`).join("")}</tr></thead><tbody>`;
      i += 2;
      while (i < lineas.length && lineas[i].trim().startsWith("|")) {
        html += `<tr>${celdas(lineas[i]).map((c, j) => `<td${alin[j] ?? ""}>${enLinea(c)}</td>`).join("")}</tr>`;
        i++;
      }
      i--;
      out.push(html + "</tbody></table></div>");
      continue;
    }

    const li = /^([-*]|\d+[.)])\s+(.*)$/.exec(t);
    if (li) {
      cerrarParrafo();
      const ordenada = /\d/.test(li[1][0]);
      const items: string[] = [];
      while (i < lineas.length) {
        const m = /^([-*]|\d+[.)])\s+(.*)$/.exec(lineas[i].trim());
        if (!m) break;
        items.push(`<li>${enLinea(m[2])}</li>`);
        i++;
      }
      i--;
      out.push(ordenada ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    parrafo.push(t);
  }
  cerrarParrafo();
  return out.join("\n");
}
