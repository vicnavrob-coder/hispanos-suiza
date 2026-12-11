/** Ficha detallada de ciudad (src/data/ciudades/<slug>.json). Los campos que no se pudieron comprobar van a null. */
type Dato<T> = { valor: T; año?: number | null; fuente?: string | null } | null;
type Enlace = { nombre: string; web?: string | null };

export type CiudadDetalle = {
  slug: string;
  nombre: string;
  canton: string;
  idioma: string;
  poblacion: Dato<number>;
  extranjerosPct: Dato<number>;
  hispanos: { texto: string; fuente?: string | null } | null;
  resumen: string;
  descripcionLarga: string;
  alquiler: {
    "2.5hab"?: string | null;
    "3.5hab"?: string | null;
    "4.5hab"?: string | null;
    habitacionCompartida?: string | null;
    notas?: string | null;
    fuente?: string | null;
  } | null;
  barrios: { nombre: string; perfil: string; paraQuien?: string | null; alquiler3_5?: string | null; transporte?: string | null }[];
  registro: { oficina: string; direccion?: string | null; web?: string | null; plazo?: string | null; documentos?: string[] | null; coste?: string | null } | null;
  transporte: { red: string; abonoMensual?: string | null; abonoJoven?: string | null; fuente?: string | null; notas?: string | null } | null;
  seguroMedico: { regionPrimas?: string | null; primaAdulto?: string | null; primaMasBarataAprox?: string | null; fuente?: string | null } | null;
  impuestos: { coeficienteMunicipal?: string | null; comparacion?: string | null; fuente?: string | null } | null;
  trabajo: {
    sectores?: string[] | null;
    empleadores?: { nombre: string; sector?: string | null }[] | null;
    paro?: { valor: string; fecha?: string | null; ambito?: string | null; fuente?: string | null } | null;
    salarioMediano?: { valor: string; ambito?: string | null; año?: number | null; fuente?: string | null } | null;
    consejos?: string[] | null;
  } | null;
  comunidad: {
    consuladoEspana?: { nombre: string; direccion?: string | null; web?: string | null; nota?: string | null } | null;
    consuladosLatam?: { pais: string; tipo?: string | null; ciudad?: string | null; web?: string | null }[] | null;
    misionCatolicaEspanol?: { nombre: string; direccion?: string | null; web?: string | null } | null;
    alce?: string | null;
    asociaciones?: (Enlace & { que?: string | null })[] | null;
    tiendas?: (Enlace & { direccion?: string | null; que?: string | null })[] | null;
  } | null;
  colegios: { publico?: string | null; internacionales?: Enlace[] | null } | null;
  costeMensual: {
    personaSola?: Record<string, number> | null;
    familia4?: Record<string, number> | null;
    notas?: string | null;
  } | null;
  clima?: string | null;
  ocio?: string[] | null;
  erroresTipicos?: string[] | null;
  pros?: string[] | null;
  contras?: string[] | null;
  faqs?: { q: string; a: string }[] | null;
  fuentes?: string[] | null;
};
