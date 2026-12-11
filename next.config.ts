import type { NextConfig } from "next";

// Updated: 2026-11-19 06:05 CET - FORCE CACHE BYPASS (Critical deployment)
const nextConfig: NextConfig = {
  generateBuildId: async () => {
    // Force unique build ID to bypass all caching
    return `build-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  },
  // Archivos de pago: fuera de public/, solo los sirve /api/descargas/template tras comprobar el pago
  outputFileTracingIncludes: {
    "/api/descargas/template": ["./descargas/template-emigrar-suiza-v1.0.zip"],
  },
  async redirects() {
    return [
      // Swiss Starter Pack retirado (no hay archivo que entregar): se ofrece la plantilla
      { source: "/productos/swiss-starter-pack/:path*", destination: "/productos/template-emigrar-suiza", permanent: false },
      { source: "/productos/swiss-starter-pack", destination: "/productos/template-emigrar-suiza", permanent: false },
      // Páginas duplicadas
      { source: "/servicios-premium", destination: "/premium", permanent: true },
      { source: "/suiza-starter-pack/terminos", destination: "/starter-pack-vip/terminos", permanent: true },
      { source: "/suiza-starter-pack", destination: "/starter-pack-vip", permanent: true },
      // Direcciones antiguas que dan 404
      { source: "/tienda/:path*", destination: "/herramientas", permanent: true },
      { source: "/tienda", destination: "/herramientas", permanent: true },
      { source: "/suscripcion", destination: "/planes", permanent: true },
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
