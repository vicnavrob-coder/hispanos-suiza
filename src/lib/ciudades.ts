import { FOTOS } from "./fotos";
import type { CiudadDetalle } from "./ciudad-tipos";
import zurich from "@/data/ciudades/zurich.json";
import ginebra from "@/data/ciudades/ginebra.json";
import basilea from "@/data/ciudades/basilea.json";
import berna from "@/data/ciudades/berna.json";
import lausana from "@/data/ciudades/lausana.json";
import lugano from "@/data/ciudades/lugano.json";
import winterthur from "@/data/ciudades/winterthur.json";
import lucerna from "@/data/ciudades/lucerna.json";
import sanGalo from "@/data/ciudades/san-galo.json";
import zug from "@/data/ciudades/zug.json";
import friburgo from "@/data/ciudades/friburgo.json";
import neuchatel from "@/data/ciudades/neuchatel.json";
import bielBienne from "@/data/ciudades/biel-bienne.json";
import thun from "@/data/ciudades/thun.json";
import sion from "@/data/ciudades/sion.json";
import schaffhausen from "@/data/ciudades/schaffhausen.json";

/**
 * ciudades.ts
 * Fichas de ciudad para hispanohablantes. El contenido detallado y comprobado está en
 * src/data/ciudades/<slug>.json (cada dato con su fuente); aquí solo se añade foto y región.
 */

export type Region = "alemana" | "francesa" | "italiana" | "bilingüe";

export type Ciudad = {
  slug: string;
  nombre: string;
  canton: string;
  idioma: string;
  region: Region;
  descripcion: string;
  imagen: string;
  alquiler3hab: string | null;
  keywords: string[];
  seoDescription?: string;
  detalle: CiudadDetalle;
};

const FOTO: Record<string, string> = {
  friburgo: FOTOS["plan-friburgo"].src,
};

const REGION: Record<string, Region> = {
  zurich: "alemana", basilea: "alemana", berna: "alemana", winterthur: "alemana", lucerna: "alemana",
  "san-galo": "alemana", zug: "alemana", thun: "alemana", schaffhausen: "alemana",
  ginebra: "francesa", lausana: "francesa", neuchatel: "francesa", sion: "francesa",
  lugano: "italiana",
  friburgo: "bilingüe", "biel-bienne": "bilingüe",
};

/** Versión corta de un dato largo: el primer rango en CHF ("2.000–3.000 CHF") o el texto hasta el primer paréntesis. */
export function corto(texto?: string | null): string | null {
  if (!texto) return null;
  const rango = texto.match(/\d[\d.'’]*\s*[–-]\s*\d[\d.'’]*\s*CHF/);
  if (rango) return rango[0].replace(/\s*[–-]\s*/, "–");
  const uno = texto.match(/\d[\d.'’]*(,\d+)?\s*CHF/);
  if (uno) return uno[0];
  return texto.split(/\s*[(;.]\s/)[0].split(" (")[0];
}

function crear(d: CiudadDetalle): Ciudad {
  const foto = FOTO[d.slug] ?? (FOTOS as Record<string, { src: string }>)[d.slug]?.src;
  if (!foto) throw new Error(`Falta la foto de ${d.slug}`);
  const n = d.nombre.toLowerCase();
  return {
    slug: d.slug,
    nombre: d.nombre,
    canton: d.canton,
    idioma: corto(d.idioma) ?? d.idioma,
    region: REGION[d.slug] ?? "alemana",
    descripcion: d.resumen,
    imagen: foto,
    alquiler3hab: corto(d.alquiler?.["3.5hab"]),
    keywords: [`vivir en ${n}`, `trabajar en ${n}`, `alquiler ${n}`, `españoles en ${n}`, `latinos en ${n}`, `barrios ${n}`],
    seoDescription: d.resumen.length > 160 ? d.resumen.slice(0, 157).replace(/\s\S*$/, "") + "…" : d.resumen,
    detalle: d,
  };
}

// Ordenadas de más a menos habitantes
export const ciudades: Ciudad[] = (
  [zurich, ginebra, basilea, lausana, berna, winterthur, lucerna, sanGalo, lugano, bielBienne, thun, friburgo, schaffhausen, neuchatel, zug, sion] as unknown as CiudadDetalle[]
)
  .map(crear)
  .sort((a, b) => (b.detalle.poblacion?.valor ?? 0) - (a.detalle.poblacion?.valor ?? 0));

export function getCiudad(slug: string): Ciudad | undefined {
  return ciudades.find((c) => c.slug === slug);
}
