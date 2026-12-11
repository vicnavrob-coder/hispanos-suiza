/**
 * SEO utility — HispanosEnSuiza
 * Centraliza metadata, schemas JSON-LD y helpers SEO.
 * Usar en todas las páginas para consistencia automática.
 */

import type { Metadata } from "next";
import { SAME_AS, CORREO_PROYECTO } from "@/lib/redes";

export const BASE_URL = "https://hispanosensuiza.ch";
export const SITE_NAME = "HispanosEnSuiza";
export const DEFAULT_OG_IMAGE = `${BASE_URL}/opengraph-image`;
export const TWITTER_HANDLE = "@hispanosensuiza";

// ─────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────

export interface SeoOptions {
  title: string;
  description: string;
  path: string;                        // e.g. "/blog/mi-articulo"
  ogImage?: string;
  ogType?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  keywords?: string[];
  noIndex?: boolean;
  extraLanguages?: Record<string, string>; // e.g. { "es-VE": url }
}

// ─────────────────────────────────────────────
// buildMetadata — genera Metadata de Next.js completo
// ─────────────────────────────────────────────

/** Título para Google: sin la marca repetida y, si con « | HispanosEnSuiza» pasa de 60 caracteres, sin la marca. */
function tituloSeo(t: string): Metadata["title"] {
  const limpio = t.replace(/\s*[|—–-]\s*HispanosEnSuiza\s*$/i, "").replace(/\s*[|—–-]\s*HispanosEnSuiza\s*$/i, "").trim();
  if ((limpio + " | " + SITE_NAME).length <= 60) return limpio;
  if (limpio.length <= 60) return { absolute: limpio };
  // Demasiado largo: se queda con la parte antes de «:» o «—», que es la que lleva la búsqueda principal
  const corto = limpio.split(/\s*(?::|—|–|\|)\s+/)[0].trim();
  return { absolute: corto.length >= 20 && corto.length <= 60 ? corto : limpio };
}

/** Descripción de 160 caracteres como máximo, cortada en una palabra. */
export function descripcionSeo(d: string): string {
  if (d.length <= 160) return d;
  return d.slice(0, 157).replace(/[\s,;:.—–-]+\S*$/, "") + "…";
}

export function buildMetadata(opts: SeoOptions): Metadata {
  const url = `${BASE_URL}${opts.path}`;
  const titulo = tituloSeo(opts.title);
  const descripcion = descripcionSeo(opts.description);
  // Sin ogImage explícita: la imagen generada de la portada (/opengraph-image).
  // Las rutas con su propio opengraph-image.tsx lo indican con ogImage: "propia" y no se fija ninguna.
  const image = opts.ogImage === "propia" ? undefined : (opts.ogImage ?? DEFAULT_OG_IMAGE);

  return {
    title: titulo,
    description: descripcion,
    ...(opts.keywords?.length ? { keywords: opts.keywords } : {}),
    alternates: {
      canonical: url,
      languages: {
        "es":    url,
        "es-ES": url,
        "es-MX": url,
        "es-AR": url,
        "es-CO": url,
        "x-default": url,
        ...(opts.extraLanguages ?? {}),
      },
    },
    openGraph: {
      title: opts.title,
      description: descripcion,
      type: opts.ogType ?? "website",
      locale: "es_ES",
      alternateLocale: ["es_MX", "es_AR", "es_CO"],
      siteName: SITE_NAME,
      url,
      ...(image ? { images: [{ url: image, width: 1200, height: 630, alt: opts.title }] } : {}),
      ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
      ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      site: TWITTER_HANDLE,
      title: opts.title,
      description: descripcion,
      ...(image ? { images: [image] } : {}),
    },
    robots: opts.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  };
}

// ─────────────────────────────────────────────
// Schemas JSON-LD
// ─────────────────────────────────────────────

/** Organization — poner en homepage */
export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: BASE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${BASE_URL}/logo.svg`,
      width: 200,
      height: 200,
    },
    description: "La guía real para hispanohablantes que viven o quieren vivir en Suiza.",
    inLanguage: "es",
    sameAs: SAME_AS,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      availableLanguage: "Spanish",
    },
  };
}

/** WebSite — poner en homepage, habilita sitelinks search box */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: BASE_URL,
    description: "Guías y experiencias reales para hispanohablantes en Suiza",
    inLanguage: "es",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${BASE_URL}/blog?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** BreadcrumbList — poner en todas las páginas internas */
export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** BlogPosting — artículos de blog */
export function articleSchema(opts: {
  titulo: string;
  descripcion: string;
  slug: string;
  fecha: string;
  fechaModificada?: string;
  categoria?: string;
  tiempoLectura?: number;
  imagen?: string;
  autor?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: opts.titulo,
    description: opts.descripcion,
    datePublished: opts.fecha,
    dateModified: opts.fechaModificada ?? opts.fecha,
    inLanguage: "es",
    url: `${BASE_URL}/blog/${opts.slug}`,
    image: opts.imagen
      ? { "@type": "ImageObject", url: opts.imagen, width: 1200, height: 630 }
      : { "@type": "ImageObject", url: DEFAULT_OG_IMAGE, width: 1200, height: 630 },
    author: {
      "@type": "Person",
      name: opts.autor ?? "Equipo HispanosEnSuiza",
      url: BASE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: BASE_URL,
      logo: { "@type": "ImageObject", url: `${BASE_URL}/logo.svg` },
    },
    ...(opts.categoria ? { articleSection: opts.categoria } : {}),
    ...(opts.tiempoLectura ? { timeRequired: `PT${opts.tiempoLectura}M` } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${BASE_URL}/blog/${opts.slug}` },
  };
}

/** FAQPage — genera featured snippets en Google. Incluir en artículos con preguntas frecuentes */
export function faqSchema(faqs: { pregunta: string; respuesta: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.pregunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.respuesta,
      },
    })),
  };
}

/** ItemList — listas de artículos (blog, categorías) */
export function itemListSchema(items: { name: string; url: string; description?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: item.url,
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

/** WebApplication — herramientas/calculadoras */
export function webAppSchema(opts: {
  name: string;
  description: string;
  path: string;
  applicationCategory?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    applicationCategory: opts.applicationCategory ?? "FinanceApplication",
    inLanguage: "es",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "CHF" },
    operatingSystem: "Web Browser",
    creator: { "@type": "Organization", name: SITE_NAME, url: BASE_URL },
  };
}

/** HowTo — guías paso a paso */
export function howToSchema(opts: {
  name: string;
  description: string;
  steps: { name: string; text: string }[];
  totalTime?: string;       // ISO 8601, e.g. "PT2H"
}) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: opts.name,
    description: opts.description,
    inLanguage: "es",
    ...(opts.totalTime ? { totalTime: opts.totalTime } : {}),
    step: opts.steps.map((step, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

/** Service — servicios ofrecidos */
export function serviceSchema(opts: {
  name: string;
  description: string;
  provider: string;
  areaServed?: string;
  serviceType?: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: opts.name,
    description: opts.description,
    provider: {
      "@type": "Organization",
      name: opts.provider,
      url: BASE_URL,
    },
    areaServed: opts.areaServed ?? "Switzerland",
    serviceType: opts.serviceType ?? "Consulting",
    url: opts.url,
    isRelatedTo: {
      "@type": "Organization",
      name: "UNIA Suiza",
      url: "https://www.unia.ch",
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CHF",
      description: "Servicio gratuito de coordinación de citas",
    },
  };
}

/** Product — productos digitales */
export function productSchema(opts: {
  name: string;
  description: string;
  price: number;
  currency: string;
  url: string;
  image?: string;
  sku?: string;
  brand?: string;
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  };
  offers?: {
    availability: string;
    priceValidUntil?: string;
  };
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    image: opts.image ?? DEFAULT_OG_IMAGE,
    brand: {
      "@type": "Organization",
      name: opts.brand ?? SITE_NAME,
      url: BASE_URL,
    },
    ...(opts.sku ? { sku: opts.sku } : {}),
    ...(opts.aggregateRating ? {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: opts.aggregateRating.ratingValue,
        reviewCount: opts.aggregateRating.reviewCount,
      }
    } : {}),
    offers: {
      "@type": "Offer",
      price: opts.price.toString(),
      priceCurrency: opts.currency,
      availability: opts.offers?.availability ?? "https://schema.org/InStock",
      url: opts.url,
      ...(opts.offers?.priceValidUntil ? { priceValidUntil: opts.offers.priceValidUntil } : {}),
    },
  };
}

/** LocalBusiness — negocio local/regional (homepage, SEO local) */
export function localBusinessSchema(opts?: {
  name?: string;
  description?: string;
  areaServed?: string[];
  priceRange?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": BASE_URL,
    name: opts?.name ?? SITE_NAME,
    description: opts?.description ?? "Guías, herramientas y recursos en español para hispanohablantes que viven o quieren emigrar a Suiza. Información verificada sobre trabajo, vivienda, seguros, banca y trámites.",
    url: BASE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${BASE_URL}/logo.svg`,
      width: 200,
      height: 200,
    },
    image: DEFAULT_OG_IMAGE,
    inLanguage: ["es", "es-ES", "es-MX", "es-AR", "es-CO"],
    areaServed: opts?.areaServed?.map(area => ({
      "@type": "Country",
      name: area,
    })) ?? [
      { "@type": "Country", name: "Switzerland" },
      { "@type": "Country", name: "Spain" },
      { "@type": "Country", name: "Mexico" },
      { "@type": "Country", name: "Argentina" },
      { "@type": "Country", name: "Colombia" },
      { "@type": "Country", name: "Venezuela" },
    ],
    priceRange: opts?.priceRange ?? "CHF 0-19",
    sameAs: SAME_AS,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      availableLanguage: ["Spanish", "English"],
      email: CORREO_PROYECTO,
    },
    knowsAbout: [
      "Emigrar a Suiza",
      "Trabajar en Suiza",
      "Vivir en Suiza",
      "Seguros médicos en Suiza",
      "Alquiler de vivienda en Suiza",
      "Permisos de trabajo en Suiza",
      "Sistema fiscal suizo",
      "Salarios en Suiza",
    ],
  };
}

/** SoftwareApplication — calculadoras y apps web */
export function softwareAppSchema(opts: {
  name: string;
  description: string;
  path: string;
  applicationCategory?: string;
  aggregateRating?: { ratingValue: number; reviewCount: number };
  screenshot?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: opts.name,
    description: opts.description,
    url: `${BASE_URL}${opts.path}`,
    applicationCategory: opts.applicationCategory ?? "FinanceApplication",
    operatingSystem: "Web Browser",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CHF",
    },
    creator: {
      "@type": "Organization",
      name: SITE_NAME,
      url: BASE_URL,
    },
    inLanguage: "es",
    ...(opts.aggregateRating ? {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: opts.aggregateRating.ratingValue,
        reviewCount: opts.aggregateRating.reviewCount,
        bestRating: 5,
        worstRating: 1,
      }
    } : {}),
    ...(opts.screenshot ? { screenshot: opts.screenshot } : {}),
  };
}

/** Review — testimonios y reseñas */
export function reviewSchema(opts: {
  itemReviewed: { name: string; url: string };
  author: string;
  reviewBody: string;
  ratingValue: number;
  datePublished?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "WebSite",
      name: opts.itemReviewed.name,
      url: opts.itemReviewed.url,
    },
    author: {
      "@type": "Person",
      name: opts.author,
    },
    reviewBody: opts.reviewBody,
    reviewRating: {
      "@type": "Rating",
      ratingValue: opts.ratingValue,
      bestRating: 5,
      worstRating: 1,
    },
    datePublished: opts.datePublished ?? new Date().toISOString().split("T")[0],
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: BASE_URL,
    },
  };
}

/** Event — para página de eventos */
export function eventSchema(opts: {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  location: string;
  url: string;
  image?: string;
  organizer?: string;
  eventAttendanceMode?: "offline" | "online" | "mixed";
}) {
  const attendanceMode = {
    offline: "https://schema.org/OfflineEventAttendanceMode",
    online: "https://schema.org/OnlineEventAttendanceMode",
    mixed: "https://schema.org/MixedEventAttendanceMode",
  };

  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: opts.name,
    description: opts.description,
    startDate: opts.startDate,
    ...(opts.endDate ? { endDate: opts.endDate } : {}),
    location: {
      "@type": "Place",
      name: opts.location,
      address: {
        "@type": "PostalAddress",
        addressCountry: "CH",
      },
    },
    url: opts.url,
    image: opts.image ?? DEFAULT_OG_IMAGE,
    organizer: {
      "@type": "Organization",
      name: opts.organizer ?? SITE_NAME,
      url: BASE_URL,
    },
    eventAttendanceMode: attendanceMode[opts.eventAttendanceMode ?? "offline"],
    eventStatus: "https://schema.org/EventScheduled",
    inLanguage: "es",
  };
}

/** JobPosting — ofertas de trabajo */
export function jobPostingSchema(opts: {
  title: string;
  description: string;
  company: string;
  location: string;
  salary?: { min: number; max: number; currency: string };
  employmentType?: string;
  datePosted: string;
  validThrough?: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: opts.title,
    description: opts.description,
    hiringOrganization: {
      "@type": "Organization",
      name: opts.company,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: opts.location,
        addressCountry: "CH",
      },
    },
    ...(opts.salary ? {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: opts.salary.currency,
        value: {
          "@type": "QuantitativeValue",
          minValue: opts.salary.min,
          maxValue: opts.salary.max,
          unitText: "YEAR",
        },
      },
    } : {}),
    employmentType: opts.employmentType ?? "FULL_TIME",
    datePosted: opts.datePosted,
    validThrough: opts.validThrough ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    url: opts.url,
  };
}

// ─────────────────────────────────────────────
// Helper — renderiza múltiples schemas en un <script>
// ─────────────────────────────────────────────

export function jsonLdScripts(schemas: object[]) {
  return schemas.map((s) => JSON.stringify(s));
}
