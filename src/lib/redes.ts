/**
 * Redes sociales y correo oficiales de HispanosEnSuiza (una sola fuente para toda la web).
 * Comprobado el 09-dic-2026: Facebook e Instagram vía API de Meta (correo de la página: hispanosensuiza@gmail.com);
 * TikTok @hispanosensuiza existe. YouTube: canal @hispanosensuizach (el antiguo @hispanosensuiza no se usa).
 * El dominio hispanosensuiza.ch NO tiene correo (sin MX): no usar soporte@ / info@ @hispanosensuiza.ch.
 */
export const CORREO_PROYECTO = "hispanosensuiza@gmail.com";

export interface Red {
  id: "facebook" | "instagram" | "tiktok" | "youtube";
  nombre: string;
  usuario: string;
  url: string;
}

export const REDES: Red[] = [
  { id: "facebook", nombre: "Facebook", usuario: "Hispanos en Suiza", url: "https://www.facebook.com/1264239076783291" },
  { id: "instagram", nombre: "Instagram", usuario: "@hispanosensuiza", url: "https://www.instagram.com/hispanosensuiza" },
  { id: "tiktok", nombre: "TikTok", usuario: "@hispanosensuiza", url: "https://www.tiktok.com/@hispanosensuiza" },
  { id: "youtube", nombre: "YouTube", usuario: "@hispanosensuizach", url: "https://www.youtube.com/@hispanosensuizach" },
];

export const URL_RED = Object.fromEntries(REDES.map((r) => [r.id, r.url])) as Record<Red["id"], string>;

/** Para los datos estructurados (schema.org sameAs). */
export const SAME_AS = REDES.map((r) => r.url);
