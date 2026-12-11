// Generado por tools/fotos/elegir.py — no editar a mano.
// Fotos de Wikimedia Commons con licencia libre: hay que mostrar autor y licencia (componente <Foto>).
export interface FotoInfo { src: string; srcPeq: string; alt: string; autor: string; licencia: string; fuente: string; ancho: number; alto: number }
export const FOTOS = {
  "basilea": {"src": "/fotos/basilea.webp", "srcPeq": "/fotos/basilea-800.webp", "alt": "Basilea: la catedral (Münster) sobre el Rin", "autor": "Gerd Eichmann", "licencia": "CC BY-SA 4.0", "fuente": "https://commons.wikimedia.org/wiki/File:Basel-Muenster-06-gje.jpg", "ancho": 1600, "alto": 1067},
  "berna": {"src": "/fotos/berna.webp", "srcPeq": "/fotos/berna-800.webp", "alt": "Berna: tejados del casco antiguo y la catedral", "autor": "Dghosal", "licencia": "CC BY-SA 4.0", "fuente": "https://commons.wikimedia.org/wiki/File:The_Swiss_Capital.jpg", "ancho": 1600, "alto": 1200},
  "ginebra": {"src": "/fotos/ginebra.webp", "srcPeq": "/fotos/ginebra-800.webp", "alt": "Ginebra: el Jet d'eau en el lago Lemán", "autor": "Andrei Kazarov", "licencia": "CC BY-SA 4.0", "fuente": "https://commons.wikimedia.org/wiki/File:Jet_d%27Eau_and_steam_boat.jpg", "ancho": 1600, "alto": 1066},
  "lausana": {"src": "/fotos/lausana.webp", "srcPeq": "/fotos/lausana-800.webp", "alt": "Lausana: el castillo de Ouchy a orillas del lago Lemán", "autor": "Raphaël Thiémard", "licencia": "CC BY 2.0", "fuente": "https://commons.wikimedia.org/wiki/File:Ouchy_vu_du_lac.jpg", "ancho": 1600, "alto": 1071},
  "lugano": {"src": "/fotos/lugano.webp", "srcPeq": "/fotos/lugano-800.webp", "alt": "Lugano: el paseo del lago con barcas", "autor": "Visem", "licencia": "CC BY-SA 4.0", "fuente": "https://commons.wikimedia.org/wiki/File:Lake_Lugano_in_Lugano_city_16.jpg", "ancho": 1600, "alto": 1200},
  "zurich": {"src": "/fotos/zurich.webp", "srcPeq": "/fotos/zurich-800.webp", "alt": "Zúrich: el río Limmat y el Grossmünster", "autor": "Ank kumar", "licencia": "CC BY-SA 4.0", "fuente": "https://commons.wikimedia.org/wiki/File:Grossmunster_Zurich_(Ank_Kumar,_Infosys)_05.jpg", "ancho": 1600, "alto": 1200},
} satisfies Record<string, FotoInfo>;

export type ClaveFoto = keyof typeof FOTOS;
