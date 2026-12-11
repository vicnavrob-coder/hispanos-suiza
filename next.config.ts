import type { NextConfig } from "next";
import { POSTS_REDIRIGIDOS } from "./src/lib/posts-redirigidos";

// Updated: 2026-11-19 06:05 CET - FORCE CACHE BYPASS (Critical deployment)
const nextConfig: NextConfig = {
  generateBuildId: async () => {
    // Force unique build ID to bypass all caching
    return `build-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  },
  // Archivos de pago: fuera de public/, solo los sirve /api/descargas/[producto] tras comprobar el pago
  outputFileTracingIncludes: {
    "/api/descargas/*": ["./descargas/*.zip"],
  },
  async redirects() {
    return [
      // Artículos duplicados -> página que los sustituye (lista en src/lib/posts-redirigidos.ts)
      ...Object.entries(POSTS_REDIRIGIDOS).map(([slug, destino]) => ({ source: `/blog/${slug}`, destination: destino, permanent: true })),
      // Páginas duplicadas
      { source: "/servicios-premium", destination: "/premium", permanent: true },
      { source: "/suiza-starter-pack/terminos", destination: "/starter-pack-vip/terminos", permanent: true },
      { source: "/suiza-starter-pack", destination: "/starter-pack-vip", permanent: true },
      // Direcciones antiguas que dan 404
      { source: "/tienda/:path*", destination: "/herramientas", permanent: true },
      { source: "/tienda", destination: "/herramientas", permanent: true },
      { source: "/suscripcion", destination: "/planes", permanent: true },
      // El traductor de CV se sustituyó por el generador (5-nov-2026)
      { source: "/herramientas/traductor-cv", destination: "/herramientas/generador-cv", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  // Public env vars — baked into client bundle at build time.
  // These are NOT secret (they appear in the HTML source anyway).
  env: {
    NEXT_PUBLIC_GOOGLE_CLIENT_ID:
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ??
      "1078110424464-2eo6o3cu0cs5gr8kon21vtravu627a7r.apps.googleusercontent.com",
    NEXT_PUBLIC_GA_ID:
      process.env.NEXT_PUBLIC_GA_ID ?? "G-J2HJB1FRKD",
  },
};

export default nextConfig;
