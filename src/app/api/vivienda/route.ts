import { NextResponse } from "next/server";

export type ViviendaItem = {
  title: string;
  price: number | null;
  rooms: number | null;
  size: number | null;
  location: string;
  url: string;
  thumbnail: string | null;
  source: string;
};

export type PortalInfo = {
  nombre: string;
  url: string;
  logo: string;
  desc: string;
};

// Mapeo ciudad UI → query que flatfox y portales entienden
const CITY_QUERY: Record<string, string> = {
  "Zürich":     "Zürich",
  "Geneva":     "Genf",
  "Basel":      "Basel",
  "Bern":       "Bern",
  "Lausanne":   "Lausanne",
  "Lugano":     "Lugano",
  "Winterthur": "Winterthur",
  "St. Gallen": "St. Gallen",
  "Lucerne":    "Luzern",
  "Zug":        "Zug",
};

// Mapeo ciudad UI → query para portales en español/inglés
const CITY_PORTALS: Record<string, string> = {
  "Toda Suiza":  "Schweiz",
  "Zürich":      "Zürich",
  "Geneva":      "Genf",
  "Basel":       "Basel",
  "Bern":        "Bern",
  "Lausanne":    "Lausanne",
  "Lugano":      "Lugano",
  "Winterthur":  "Winterthur",
  "St. Gallen":  "St. Gallen",
  "Lucerne":     "Luzern",
  "Zug":         "Zug",
};

// tipo → filtros de habitaciones en flatfox
const ROOMS_MAP: Record<string, { min?: number; max?: number }> = {
  "estudio":        { max: 1.5 },
  "1-habitacion":   { min: 1.5, max: 2.5 },
  "2-habitaciones": { min: 2.5, max: 3.5 },
  "wg-habitacion":  { max: 2 },
  "3-habitaciones": { min: 3 },
};

// tipo → referencia de precio máximo para flatfox (CHF/mes)
const PRICE_MAX_MAP: Record<string, number> = {
  "estudio":        2500,
  "1-habitacion":   3200,
  "2-habitaciones": 4000,
  "wg-habitacion":  1600,
  "3-habitaciones": 5500,
};

const PORTALES_VIVIENDA = [
  { nombre: "Homegate",     logo: "🏠", desc: "Mayor portal inmobiliario suizo",
    url: (city: string) => `https://www.homegate.ch/mieten/immobilien?q=${encodeURIComponent(city)}` },
  { nombre: "ImmoScout24",  logo: "🔍", desc: "Gran selección en toda Suiza",
    url: (city: string) => `https://www.immoscout24.ch/de/wohnen/mieten?q=${encodeURIComponent(city)}` },
  { nombre: "Comparis",     logo: "📊", desc: "Agrega varios portales a la vez",
    url: (city: string) => `https://www.comparis.ch/immobilien/suche?q=${encodeURIComponent(city)}` },
  { nombre: "Flatfox",      logo: "🟣", desc: "Propietarios directos — suele ser más barato",
    url: (city: string) => `https://flatfox.ch/de/search/?query=${encodeURIComponent(city)}` },
  { nombre: "Anibis",       logo: "📋", desc: "Clasificados locales, toda Suiza",
    url: (city: string) => `https://www.anibis.ch/de/immobilien--c16?q=${encodeURIComponent(city)}` },
  { nombre: "Ricardo.ch",   logo: "🟠", desc: "Clasificados populares — muchos pisos",
    url: (city: string) => `https://www.ricardo.ch/de/s/immobilien/?q=${encodeURIComponent(city)}` },
];

const PORTALES_WG = [
  { nombre: "WGzimmer.ch",  logo: "🏡", desc: "El más popular para pisos compartidos en Suiza",
    url: (city: string) => {
      // WGzimmer usa slug de ciudad, no query
      const slugs: Record<string, string> = {
        "Zürich": "zuerich", "Geneva": "genf", "Basel": "basel",
        "Bern": "bern", "Lausanne": "lausanne", "Lugano": "lugano",
        "Winterthur": "winterthur", "St. Gallen": "st-gallen",
        "Lucerne": "luzern", "Zug": "zug", "Toda Suiza": "ch",
      };
      const slug = slugs[city] ?? "ch";
      return `https://www.wgzimmer.ch/wohnungssuche/${slug}.html`;
    }
  },
  { nombre: "WG-Gesucht",   logo: "🔵", desc: "Muy activo en ciudades de habla alemana",
    url: (city: string) => {
      if (city === "Toda Suiza") return "https://www.wg-gesucht.de/wg-zimmer-in-Schweiz.html";
      return `https://www.wg-gesucht.de/wg-zimmer-in-${encodeURIComponent(city.toLowerCase().replace(/ /g, "-"))}.html`;
    }
  },
  { nombre: "Flatfox WG",   logo: "🟣", desc: "Habitaciones individuales",
    url: (city: string) => `https://flatfox.ch/de/search/?query=${encodeURIComponent(CITY_PORTALS[city] ?? city)}&rooms-from=1&rooms-to=1` },
  { nombre: "Homegate WG",  logo: "🏠", desc: "Habitaciones en Homegate",
    url: (city: string) => `https://www.homegate.ch/mieten/wohngemeinschaft?q=${encodeURIComponent(CITY_PORTALS[city] ?? city)}` },
];

// Mapeo ciudad → prefijos de código postal para filtrado
const ZIPCODE_PREFIXES: Record<string, string[]> = {
  "Zürich":     ["80", "81", "82", "83", "84", "85"],
  "Geneva":     ["12"],
  "Basel":      ["40", "41", "42", "43", "44", "45", "46", "47", "48"],
  "Bern":       ["30", "31", "32"],
  "Lausanne":   ["10"],
  "Lugano":     ["65", "66", "69"],
  "Winterthur": ["83", "84", "85"],
  "St. Gallen": ["90", "91", "92", "93", "94", "95"],
  "Lucerne":    ["60", "61", "62"],
  "Zug":        ["63"],
};

// Nombres alternativos de ciudades para matching
const CITY_ALIASES: Record<string, string[]> = {
  "Zürich":     ["Zürich", "Zurich", "Zuerich"],
  "Geneva":     ["Genève", "Geneva", "Genf", "Geneve"],
  "Basel":      ["Basel", "Bâle", "Basle"],
  "Bern":       ["Bern", "Berne"],
  "Lausanne":   ["Lausanne"],
  "Lugano":     ["Lugano"],
  "Winterthur": ["Winterthur"],
  "St. Gallen": ["St. Gallen", "Sankt Gallen", "St.Gallen", "Saint-Gall"],
  "Lucerne":    ["Luzern", "Lucerne"],
  "Zug":        ["Zug"],
};

// Fetch una página de flatfox
async function fetchFlatfoxPage(offset: number): Promise<unknown[]> {
  const params = new URLSearchParams({
    limit: "100",
    offset: String(offset),
  });

  try {
    const res = await fetch(`https://flatfox.ch/api/v1/public-listing/?${params}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        Accept: "application/json",
        Referer: "https://flatfox.ch/",
      },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = await res.json();
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

async function fetchFlatfox(city: string, tipoSlug: string, priceMax?: number): Promise<ViviendaItem[]> {
  // La API pública de flatfox no soporta filtros server-side,
  // así que traemos múltiples páginas y filtramos localmente
  // Fetch 10 páginas en paralelo (1000 anuncios) para buena cobertura
  const pages = await Promise.all([
    fetchFlatfoxPage(0),
    fetchFlatfoxPage(100),
    fetchFlatfoxPage(200),
    fetchFlatfoxPage(300),
    fetchFlatfoxPage(400),
    fetchFlatfoxPage(500),
    fetchFlatfoxPage(600),
    fetchFlatfoxPage(700),
    fetchFlatfoxPage(800),
    fetchFlatfoxPage(900),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let raw: any[] = pages.flat();

  // Filtrar por ciudad si no es "Toda Suiza"
  if (city !== "Toda Suiza") {
    const zipPrefixes = ZIPCODE_PREFIXES[city] ?? [];
    const cityNames = CITY_ALIASES[city] ?? [city, CITY_QUERY[city]];

    raw = raw.filter((item) => {
      const itemCity = (item.city ?? "").toLowerCase();
      const itemZip = String(item.zipcode ?? "");

      // Match por nombre de ciudad
      const matchesCity = cityNames.some(name =>
        itemCity.includes(name.toLowerCase())
      );

      // Match por prefijo de código postal
      const matchesZip = zipPrefixes.some(prefix =>
        itemZip.startsWith(prefix)
      );

      return matchesCity || matchesZip;
    });
  }

  // Filtrar solo apartamentos y habitaciones (excluir parking, storage, etc.)
  raw = raw.filter((item) => {
    const cat = item.object_category ?? "";
    return ["APARTMENT", "HOUSE", "SHARED", "ROOM"].includes(cat);
  });

  // Filtros de habitaciones
  const roomFilter = ROOMS_MAP[tipoSlug] ?? {};
  if (roomFilter.min !== undefined || roomFilter.max !== undefined) {
    raw = raw.filter((item) => {
      const rooms = parseFloat(item.number_of_rooms ?? "0");
      if (roomFilter.min !== undefined && rooms < roomFilter.min) return false;
      if (roomFilter.max !== undefined && rooms > roomFilter.max) return false;
      return true;
    });
  }

  // Filtro de precio
  const maxPrice = priceMax ?? PRICE_MAX_MAP[tipoSlug];
  if (maxPrice) {
    raw = raw.filter((item) => {
      const price = item.rent_gross ?? item.rent_net ?? 0;
      return price > 0 && price <= maxPrice;
    });
  }

  // Limitar a 30 resultados después de filtrar
  raw = raw.slice(0, 30);

  return raw.map((item) => ({
    title:     item.short_title ?? item.public_title ?? item.description_title ?? "Sin título",
    price:     item.rent_gross ?? item.rent_net ?? item.price_display ?? null,
    rooms:     item.number_of_rooms ? parseFloat(item.number_of_rooms) : null,
    size:      item.surface_living ?? item.space_display ?? null,
    location:  [item.street, item.city].filter(Boolean).join(", ") || item.public_address || city,
    url:       `https://flatfox.ch${item.url ?? `/de/flat/${item.slug ?? item.pk}/`}`,
    thumbnail: item.cover_image ? `https://flatfox.ch/api/v1/image/${item.cover_image}/240/` : null,
    source:    "flatfox",
  }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ciudad   = searchParams.get("city")     ?? "Zürich";
  const tipoSlug = searchParams.get("tipo")     ?? "";
  const priceMax = searchParams.get("priceMax") ? Number(searchParams.get("priceMax")) : undefined;

  const esWG         = tipoSlug === "wg-habitacion";
  const portalesBase = esWG ? PORTALES_WG : PORTALES_VIVIENDA;
  const cityLabel    = CITY_PORTALS[ciudad] ?? ciudad;

  // Listados reales de flatfox
  const listings = await fetchFlatfox(ciudad, tipoSlug, priceMax);

  // Portales con URLs pre-rellenadas
  const portales: PortalInfo[] = portalesBase.map((p) => ({
    nombre: p.nombre,
    url:    p.url(ciudad),
    logo:   p.logo,
    desc:   p.desc,
  }));

  return NextResponse.json({
    listings,
    portales,
    ciudad,
    cityLabel,
    hasRealListings: listings.length > 0,
  });
}
