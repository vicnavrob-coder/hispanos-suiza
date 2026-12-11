/**
 * Artículos duplicados que ahora redirigen (301, en next.config.ts) a la página que los sustituye.
 * Se quitan de la lista para que no salgan en el blog, el sitemap ni los enlaces internos.
 */
export const POSTS_REDIRIGIDOS: Record<string, string> = {
  "vivir-en-basilea-espanoles-hispanohablantes": "/ciudades/basilea",
  "vivir-en-basilea-guia-hispanohablantes": "/ciudades/basilea",
  "vivir-en-berna-espanoles-hispanohablantes": "/ciudades/berna",
  "vivir-en-berna-guia-hispanohablantes": "/ciudades/berna",
  "vivir-en-lausana-espanoles-hispanohablantes": "/ciudades/lausana",
  "vivir-en-lausana-guia-hispanohablantes": "/ciudades/lausana",
  "vivir-en-zug-espanoles-hispanohablantes": "/ciudades/zug",
  "vivir-en-zug-guia-hispanohablantes": "/ciudades/zug",
  "vivir-en-zurich-espanoles-hispanohablantes": "/ciudades/zurich",
  "vivir-en-ginebra-espanoles-hispanohablantes": "/ciudades/ginebra",
  "vivir-en-lugano-espanoles-hispanohablantes": "/ciudades/lugano",
  "vivir-en-lucerna-guia-hispanohablantes": "/ciudades/lucerna",
  "permiso-residencia-suiza-espanoles-latinoamericanos-2026": "/blog/permiso-residencia-suiza-tipos-tramites",
  "impuesto-fuente-suiza-espanoles-extranjeros": "/blog/quellensteuer-impuesto-fuente-suiza-guia",
  "sistema-sanitario-suiza-como-funciona": "/blog/sistema-salud-suiza-como-funciona-extranjeros",
};
