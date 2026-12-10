/**
 * Registro interno ANÓNIMO de casos del revisor (control de uso y pagos).
 * Sin nombres, emails, empresas ni datos de salud: solo id, fecha, nº de documentos e importes totales.
 * Archivo del Gist: revisor-casos.json
 */
const GIST_ID = process.env.GIST_ID ?? "7313e3a55b8f6b3c74d19427fb1f30a2";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const FILE_NAME = "revisor-casos.json";
const MAX_CASOS = 1000;

export interface RegistroCaso {
  id: string;
  creado: string;
  documentos: Record<string, number>;
  reclamableNeto: number;
  pendienteNeto: number;
  puntos: number;
  pagado: boolean;
  pagadoEn?: string;
  importe?: number;
  carta?: boolean;
  /** Ya se envió el email con el informe / con la carta (para no repetirlos). */
  emailInforme?: boolean;
  emailCarta?: boolean;
}

/** Todos los casos del registro (para el panel de administración). */
export async function leerRegistro(): Promise<RegistroCaso[]> {
  return leer();
}

async function leer(): Promise<RegistroCaso[]> {
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: { Authorization: `token ${GITHUB_TOKEN}`, Accept: "application/vnd.github.v3+json" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Gist ${res.status}`);
  const gist = await res.json();
  const content = gist.files?.[FILE_NAME]?.content;
  return content ? ((JSON.parse(content).casos ?? []) as RegistroCaso[]) : [];
}

async function guardar(casos: RegistroCaso[]) {
  await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: "PATCH",
    headers: { Authorization: `token ${GITHUB_TOKEN}`, "Content-Type": "application/json", Accept: "application/vnd.github.v3+json" },
    body: JSON.stringify({ files: { [FILE_NAME]: { content: JSON.stringify({ casos: casos.slice(-MAX_CASOS) }, null, 2) } } }),
  });
}

/**
 * ¿Ya se generó la carta de este caso? (una carta por revisión/compra).
 * Si el registro no se puede leer, devuelve false para no bloquear el servicio.
 */
export async function cartaYaGenerada(id: string): Promise<boolean> {
  if (!GITHUB_TOKEN) return false;
  try {
    return (await leer()).some((c) => c.id === id && c.carta === true);
  } catch (e) {
    console.error("[revisor/registro] lectura", e);
    return false;
  }
}

/** Datos de un caso del registro (null si no está o no se puede leer). */
export async function leerCaso(id: string): Promise<RegistroCaso | null> {
  if (!GITHUB_TOKEN) return null;
  try {
    return (await leer()).find((c) => c.id === id) ?? null;
  } catch {
    return null;
  }
}

/** Crea o actualiza un caso del registro. Nunca lanza: el registro no debe romper el servicio. */
export async function registrar(id: string, cambios: Partial<RegistroCaso>) {
  if (!GITHUB_TOKEN) return;
  try {
    const casos = await leer();
    const i = casos.findIndex((c) => c.id === id);
    if (i >= 0) casos[i] = { ...casos[i], ...cambios };
    else
      casos.push({
        id,
        creado: new Date().toISOString(),
        documentos: {},
        reclamableNeto: 0,
        pendienteNeto: 0,
        puntos: 0,
        pagado: false,
        ...cambios,
      });
    await guardar(casos);
  } catch (e) {
    console.error("[revisor/registro]", e);
  }
}
