/**
 * Registro ANÓNIMO de uso de las herramientas (recuentos por evento y día, sin datos personales).
 * Archivo del Gist principal: herramientas-uso.json
 */
const GIST_ID = process.env.GIST_ID ?? "7313e3a55b8f6b3c74d19427fb1f30a2";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const FILE_NAME = "herramientas-uso.json";
const DIAS_GUARDADOS = 120;

/** Herramientas y eventos que se pueden registrar (lo demás se ignora). */
export const EVENTOS: Record<string, string[]> = {
  "generador-cv": ["generado-gratis", "generado-premium", "generado-tras-pago", "limite-alcanzado", "pago-iniciado"],
};

export interface UsoHerramienta {
  total: number;
  eventos: Record<string, number>;
  porDia: Record<string, Record<string, number>>;
  ultimo?: string;
}
export interface UsoHerramientas {
  herramientas: Record<string, UsoHerramienta>;
  actualizado?: string;
}

export async function leerUso(): Promise<UsoHerramientas> {
  if (!GITHUB_TOKEN) return { herramientas: {} };
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: { Authorization: `token ${GITHUB_TOKEN}`, Accept: "application/vnd.github.v3+json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Gist ${res.status}`);
  const gist = await res.json();
  const content = gist.files?.[FILE_NAME]?.content;
  return content ? (JSON.parse(content) as UsoHerramientas) : { herramientas: {} };
}

/** Suma un evento. Nunca lanza: el registro no debe romper la herramienta. */
export async function registrarUso(herramienta: string, evento: string): Promise<boolean> {
  if (!GITHUB_TOKEN || !EVENTOS[herramienta]?.includes(evento)) return false;
  try {
    const data = await leerUso();
    const ahora = new Date();
    const dia = ahora.toISOString().slice(0, 10);
    const h = (data.herramientas[herramienta] ??= { total: 0, eventos: {}, porDia: {} });
    h.total++;
    h.eventos[evento] = (h.eventos[evento] ?? 0) + 1;
    (h.porDia[dia] ??= {})[evento] = (h.porDia[dia][evento] ?? 0) + 1;
    h.ultimo = ahora.toISOString();
    // Conservar solo los últimos DIAS_GUARDADOS días del detalle diario
    const limite = new Date(ahora.getTime() - DIAS_GUARDADOS * 86_400_000).toISOString().slice(0, 10);
    for (const d of Object.keys(h.porDia)) if (d < limite) delete h.porDia[d];
    data.actualizado = ahora.toISOString();

    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: "PATCH",
      headers: { Authorization: `token ${GITHUB_TOKEN}`, "Content-Type": "application/json", Accept: "application/vnd.github.v3+json" },
      body: JSON.stringify({ files: { [FILE_NAME]: { content: JSON.stringify(data, null, 2) } } }),
    });
    return res.ok;
  } catch (e) {
    console.error("[uso-herramientas]", e);
    return false;
  }
}
