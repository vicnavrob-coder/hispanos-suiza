/**
 * PDF de texto (A4) del informe o de la carta a partir de su Markdown.
 * Solo en el navegador. Texto real (seleccionable), tablas con jspdf-autotable.
 */
type RGB = [number, number, number];
const NEGRO: RGB = [17, 24, 39];
const GRIS: RGB = [107, 114, 128];

/** Quita el formato Markdown/HTML y los caracteres que la fuente estándar del PDF no tiene (emojis). */
function limpiar(s: string): string {
  return s
    .replace(/<\/?(small|summary|details)[^>]*>/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/(^|[\s(])[*_](?!\s)(.+?)[*_](?=[\s).,;:!?]|$)/g, "$1$2")
    .replace(/→/g, "->")
    .replace(/✅/g, "Sí")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF€–—‘’‚“”„•…‰]/g, "")
    .trim();
}

const celdas = (fila: string) => fila.trim().replace(/^\||\|$/g, "").split("|").map((c) => limpiar(c.trim()));

export async function descargarPdfMarkdown(md: string, archivo: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 16;
  const ANCHO = 210 - 2 * M;
  const ALTO = 297;
  let y = M;

  const salto = (h: number) => {
    if (y + h > ALTO - M) {
      doc.addPage();
      y = M;
    }
  };
  const texto = (s: string, o: { size?: number; bold?: boolean; italic?: boolean; color?: RGB; antes?: number; despues?: number; sangria?: number } = {}) => {
    const { size = 10, bold = false, italic = false, color = NEGRO, antes = 0, despues = 1.2, sangria = 0 } = o;
    if (!s) return;
    y += antes;
    doc.setFont("helvetica", bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const alto = size * 0.3528 * 1.35;
    for (const linea of doc.splitTextToSize(s, ANCHO - sangria) as string[]) {
      salto(alto);
      doc.text(linea, M + sangria, y + alto * 0.78);
      y += alto;
    }
    y += despues;
  };

  const lineas = md.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lineas.length; i++) {
    const t = lineas[i].trim();
    if (!t || t === "</details>") continue;

    const h = /^(#{1,4})\s+(.*)$/.exec(t);
    if (h) {
      const n = h[1].length;
      texto(limpiar(h[2]), { size: n === 1 ? 16 : n === 2 ? 13 : 11, bold: true, antes: n === 1 ? 0 : 4, despues: 2 });
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) {
      salto(6);
      y += 2;
      doc.setDrawColor(229, 231, 235);
      doc.line(M, y, M + ANCHO, y);
      y += 4;
      continue;
    }
    if (t.startsWith("<details>")) {
      const sum = /<summary>(.*?)<\/summary>/.exec(t);
      if (sum) texto(limpiar(sum[1]), { bold: true, antes: 3 });
      continue;
    }

    // Tabla
    if (t.startsWith("|") && i + 1 < lineas.length && /^\|?\s*:?-{2,}/.test(lineas[i + 1].trim())) {
      const derecha = celdas(lineas[i + 1]).map((c, j) => (lineas[i + 1].trim().replace(/^\||\|$/g, "").split("|")[j]?.trim().endsWith(":") ? j : -1)).filter((j) => j >= 0);
      const cab = celdas(t);
      const filas: string[][] = [];
      i += 2;
      while (i < lineas.length && lineas[i].trim().startsWith("|")) filas.push(celdas(lineas[i++]));
      i--;
      autoTable(doc, {
        startY: y + 1,
        head: [cab],
        body: filas,
        margin: { left: M, right: M },
        theme: "grid",
        styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.8, textColor: NEGRO, lineColor: [229, 231, 235], lineWidth: 0.2 },
        headStyles: { fillColor: [249, 250, 251], textColor: NEGRO, fontStyle: "bold" },
        columnStyles: Object.fromEntries(derecha.map((j) => [j, { halign: "right" as const }])),
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;
      continue;
    }

    // Listas
    const li = /^([-*]|\d+[.)])\s+(.*)$/.exec(t);
    if (li) {
      const marca = /\d/.test(li[1][0]) ? li[1] : "•";
      const ancho = 5;
      const yAntes = y;
      texto(limpiar(li[2]), { sangria: ancho, despues: 0.8 });
      if (y > yAntes) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(...NEGRO);
        doc.text(marca, M + 1, yAntes + 10 * 0.3528 * 1.35 * 0.78);
      }
      continue;
    }

    // Párrafos (cada línea por separado: el informe usa saltos de línea con sentido)
    if (/^<small>/.test(t)) texto(limpiar(t), { size: 8, color: GRIS });
    else if (/^\*\*[^*]+\*\*$/.test(t)) texto(limpiar(t), { bold: true, antes: 2 });
    else if (/^\*[^*].*\*$/.test(t)) texto(limpiar(t), { italic: true, color: GRIS, size: 9 });
    else texto(limpiar(t));
  }

  doc.save(archivo);
}
