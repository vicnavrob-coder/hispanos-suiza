/**
 * Social Media Publishing
 * Auto-publica historias de la comunidad en Instagram y Facebook
 */

import { HistoriaComunidad } from "./historias-comunidad";
import { BASE_URL } from "./seo";
import { logger } from "./logger";

// Configuración de redes sociales (usando variables META_*)
const META_PAGE_ACCESS_TOKEN = process.env.META_PAGE_ACCESS_TOKEN ?? "";
const META_PAGE_ID = process.env.META_PAGE_ID ?? "";
const META_IG_USER_ID = process.env.META_IG_USER_ID ?? "";

// Aliases para compatibilidad
const INSTAGRAM_ACCESS_TOKEN = META_PAGE_ACCESS_TOKEN;
const INSTAGRAM_BUSINESS_ACCOUNT_ID = META_IG_USER_ID;
const FACEBOOK_ACCESS_TOKEN = META_PAGE_ACCESS_TOKEN;
const FACEBOOK_PAGE_ID = META_PAGE_ID;

interface SocialPost {
  platform: "instagram" | "facebook";
  postId: string;
  url: string;
  publishedAt: string;
}

/**
 * Genera el texto optimizado para RRSS a partir de una historia
 */
export function generateSocialCaption(historia: HistoriaComunidad): string {
  const { titulo, contenido, autorNombre, autorPais, ciudadSuiza, tema } = historia;

  // Extracto del contenido (primeras 150 caracteres)
  const excerpt = contenido.slice(0, 150).trim() + (contenido.length > 150 ? "..." : "");

  // Metadata
  const location = ciudadSuiza ? `📍 ${ciudadSuiza}` : "";
  const origin = autorPais ? `${autorPais} → Suiza` : "";

  // Hashtags estratégicos
  const hashtags = [
    "#HispanosSuiza",
    "#VivirEnSuiza",
    "#EmigraraSwiss",
  ];

  // Agregar hashtags según el tema
  if (tema === "trabajo") hashtags.push("#TrabajarEnSuiza");
  if (tema === "vivienda") hashtags.push("#ViviendaSuiza");
  if (tema === "llegada") hashtags.push("#EmigracionSuiza");
  if (ciudadSuiza === "Zúrich") hashtags.push("#Zurich");
  if (ciudadSuiza === "Ginebra") hashtags.push("#Geneva");

  // Si es latinoamericano, agregar hashtag específico
  const latinCountries = ["México", "Argentina", "Colombia", "Chile", "Perú", "Venezuela"];
  if (autorPais && latinCountries.includes(autorPais)) {
    hashtags.push("#LatamEnSuiza");
  }

  const caption = `✨ Nueva historia de nuestra comunidad

"${titulo}"

${excerpt}

${location}
${origin ? `🌎 ${origin}` : ""}

Lee la historia completa en el link de nuestra bio 👆

${hashtags.join(" ")}

---
¿Tienes tu propia historia? Compártela en HispanosEnSuiza.ch 🇨🇭`;

  return caption;
}

/**
 * Publica en Instagram (requiere Facebook Graph API)
 * https://developers.facebook.com/docs/instagram-api/guides/content-publishing
 */
/** Espera a que Instagram termine de procesar el contenedor (status_code FINISHED). Máx. ~40 s. */
async function esperarContenedorIG(creationId: string): Promise<boolean> {
  for (let i = 0; i < 20; i++) {
    try {
      const r = await fetch(`https://graph.facebook.com/v18.0/${creationId}?fields=status_code&access_token=${INSTAGRAM_ACCESS_TOKEN}`);
      const j = await r.json();
      if (j.status_code === "FINISHED") return true;
      if (j.status_code === "ERROR" || j.status_code === "EXPIRED") return false;
    } catch {}
    await new Promise((res) => setTimeout(res, 2000));
  }
  return false;
}
/** Enlace real del post de Instagram (la API lo da con el campo permalink). */
async function permalinkInstagram(mediaId: string, fallback: string): Promise<string> {
  try {
    const r = await fetch(`https://graph.facebook.com/v18.0/${mediaId}?fields=permalink&access_token=${INSTAGRAM_ACCESS_TOKEN}`);
    const j = await r.json();
    return typeof j.permalink === "string" ? j.permalink : fallback;
  } catch {
    return fallback;
  }
}

export async function publishToInstagram(
  historia: HistoriaComunidad
): Promise<SocialPost | null> {
  if (!INSTAGRAM_ACCESS_TOKEN || !INSTAGRAM_BUSINESS_ACCOUNT_ID) {
    console.warn("[RRSS] ⚠️ Instagram credentials not configured");
    logger.warn("Instagram credentials not configured");
    return null;
  }

  try {
    const caption = generateSocialCaption(historia);
    const storyUrl = `${BASE_URL}/historias-reales/${historia.slug}`;
    const imageUrl = generateSocialImageUrl(historia);

    console.log(`[RRSS] 📸 Intentando publicar en Instagram: "${historia.titulo}"`);

    // Paso 1: Crear container de media
    const containerResponse = await fetch(
      `https://graph.facebook.com/v18.0/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption,
          image_url: imageUrl,
          access_token: INSTAGRAM_ACCESS_TOKEN,
        }),
      }
    );

    if (!containerResponse.ok) {
      const error = await containerResponse.json();
      console.error("[RRSS] ❌ Instagram media container failed:", error);
      logger.social("Instagram", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: creationId } = await containerResponse.json();

    // Instagram procesa la imagen en segundo plano: publicar antes de que termine falla (error 9007)
    if (!(await esperarContenedorIG(creationId))) {
      console.error("[RRSS] ❌ Instagram: el contenedor no quedó listo", creationId);
      logger.social("Instagram", undefined, false, new Error("Contenedor no listo: " + creationId));
      return null;
    }

    // Paso 2: Publicar el container
    const publishResponse = await fetch(
      `https://graph.facebook.com/v18.0/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: INSTAGRAM_ACCESS_TOKEN,
        }),
      }
    );

    if (!publishResponse.ok) {
      const error = await publishResponse.json();
      console.error("[RRSS] ❌ Instagram media publish failed:", error);
      logger.social("Instagram", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: postId } = await publishResponse.json();
    console.log(`[RRSS] ✅ Instagram publicado exitosamente - Post ID: ${postId}`);
    logger.social("Instagram", postId, true);

    return {
      platform: "instagram",
      postId,
      url: await permalinkInstagram(postId, storyUrl),
      publishedAt: new Date().toISOString(),
    };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("[RRSS] ❌ Instagram error inesperado:", err);
    logger.social("Instagram", undefined, false, err);
    return null;
  }
}

/**
 * Publica en Facebook Page
 * https://developers.facebook.com/docs/pages/publishing
 */
export async function publishToFacebook(
  historia: HistoriaComunidad
): Promise<SocialPost | null> {
  if (!FACEBOOK_ACCESS_TOKEN || !FACEBOOK_PAGE_ID) {
    console.warn("[RRSS] ⚠️ Facebook credentials not configured");
    logger.warn("Facebook credentials not configured");
    return null;
  }

  try {
    const caption = generateSocialCaption(historia);
    const storyUrl = `${BASE_URL}/historias-reales/${historia.slug}`;

    console.log(`[RRSS] 📘 Intentando publicar en Facebook: "${historia.titulo}"`);

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${FACEBOOK_PAGE_ID}/feed`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: caption,
          link: storyUrl,
          access_token: FACEBOOK_ACCESS_TOKEN,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("[RRSS] ❌ Facebook post failed:", error);
      logger.social("Facebook", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: postId } = await response.json();
    console.log(`[RRSS] ✅ Facebook publicado exitosamente - Post ID: ${postId}`);
    logger.social("Facebook", postId, true);

    return {
      platform: "facebook",
      postId,
      url: `https://facebook.com/${postId}`,
      publishedAt: new Date().toISOString(),
    };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("[RRSS] ❌ Facebook error inesperado:", err);
    logger.social("Facebook", undefined, false, err);
    return null;
  }
}

/**
 * Publica en todas las redes sociales configuradas
 */
export async function publishToAllSocials(
  historia: HistoriaComunidad
): Promise<{ facebook?: SocialPost; instagram?: SocialPost }> {
  const results = await Promise.allSettled([
    publishToFacebook(historia),
    publishToInstagram(historia),
  ]);

  return {
    facebook: results[0].status === "fulfilled" ? results[0].value ?? undefined : undefined,
    instagram: results[1].status === "fulfilled" ? results[1].value ?? undefined : undefined,
  };
}

/**
 * Genera imagen social (Open Graph) para una historia
 * Usa el endpoint /api/og-image para generar imágenes dinámicas
 */
export function generateSocialImageUrl(historia: HistoriaComunidad): string {
  // TEMPORAL: Usar imagen externa hasta el próximo deploy
  // Después del deploy, cambiar a: return `${BASE_URL}/og-default.jpg`;
  // O mejor aún, usar el endpoint dinámico /api/og-image
  return "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop&q=80";
}

// ─────────────────────────────────────────────────────────────
// PUBLICACIÓN DE ARTÍCULOS DEL BLOG EN REDES SOCIALES
// ─────────────────────────────────────────────────────────────

interface BlogArticle {
  titulo: string;
  slug: string;
  descripcion: string;
  categoria: string;
  palabrasClave?: string[];
}

/**
 * Genera el caption para un artículo del blog en redes sociales
 * Siguiendo el estilo de POST_TEMPLATES de auto-social-media.ts
 */
export function generateBlogArticleCaption(articulo: BlogArticle): string {
  const { titulo, descripcion, categoria, palabrasClave } = articulo;

  // Hashtags base siempre presentes
  const hashtags = ["#HispanosSuiza", "#VivirEnSuiza", "#EmigraraSwiss"];

  // Hashtags según categoría
  const categoryHashtags: Record<string, string[]> = {
    "vida-diaria": ["#VidaEnSuiza", "#ExpatsEnSuiza"],
    "trabajo": ["#TrabajarEnSuiza", "#EmpleoSuiza"],
    "emigrar": ["#InmigracionSuiza", "#MudarseASuiza"],
    "banca": ["#FinanzasSuiza", "#AhorroSuiza"],
    "seguros": ["#SegurosSuiza", "#SaludSuiza"],
  };

  if (categoryHashtags[categoria]) {
    hashtags.push(...categoryHashtags[categoria]);
  }

  // Agregar keywords como hashtags si existen
  if (palabrasClave && palabrasClave.length > 0) {
    const keywordHashtags = palabrasClave
      .slice(0, 3)
      .map(kw => "#" + kw.replace(/\s+/g, "").replace(/[^a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9]/g, ""));
    hashtags.push(...keywordHashtags);
  }

  const caption = `📝 NUEVO ARTÍCULO

"${titulo}"

${descripcion}

👉 Lee el artículo completo en el link de nuestra bio

${hashtags.slice(0, 10).join(" ")}

---
🇨🇭 HispanosEnSuiza.ch — La guía real para hispanohablantes en Suiza`;

  return caption;
}

/**
 * Publica un artículo del blog en Facebook
 */
export async function publishBlogArticleToFacebook(
  articulo: BlogArticle
): Promise<SocialPost | null> {
  if (!FACEBOOK_ACCESS_TOKEN || !FACEBOOK_PAGE_ID) {
    console.warn("[RRSS] ⚠️ Facebook credentials not configured for blog article");
    return null;
  }

  try {
    const caption = generateBlogArticleCaption(articulo);
    const articleUrl = `${BASE_URL}/blog/${articulo.slug}`;

    console.log(`[RRSS] 📘 Publicando artículo en Facebook: "${articulo.titulo}"`);

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${FACEBOOK_PAGE_ID}/feed`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: caption,
          link: articleUrl,
          access_token: FACEBOOK_ACCESS_TOKEN,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("[RRSS] ❌ Facebook article post failed:", error);
      logger.social("Facebook", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: postId } = await response.json();
    console.log(`[RRSS] ✅ Facebook artículo publicado - Post ID: ${postId}`);
    logger.social("Facebook", postId, true);

    return {
      platform: "facebook",
      postId,
      url: `https://facebook.com/${postId}`,
      publishedAt: new Date().toISOString(),
    };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("[RRSS] ❌ Facebook article error:", err);
    logger.social("Facebook", undefined, false, err);
    return null;
  }
}

/**
 * Publica un artículo del blog en Instagram
 */
export async function publishBlogArticleToInstagram(
  articulo: BlogArticle
): Promise<SocialPost | null> {
  if (!INSTAGRAM_ACCESS_TOKEN || !INSTAGRAM_BUSINESS_ACCOUNT_ID) {
    console.warn("[RRSS] ⚠️ Instagram credentials not configured for blog article");
    return null;
  }

  try {
    const caption = generateBlogArticleCaption(articulo);
    // Usar imagen genérica de Suiza para artículos del blog
    const imageUrl = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=630&fit=crop&q=80";

    console.log(`[RRSS] 📸 Publicando artículo en Instagram: "${articulo.titulo}"`);

    // Paso 1: Crear container de media
    const containerResponse = await fetch(
      `https://graph.facebook.com/v18.0/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption,
          image_url: imageUrl,
          access_token: INSTAGRAM_ACCESS_TOKEN,
        }),
      }
    );

    if (!containerResponse.ok) {
      const error = await containerResponse.json();
      console.error("[RRSS] ❌ Instagram article media container failed:", error);
      logger.social("Instagram", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: creationId } = await containerResponse.json();

    // Instagram procesa la imagen en segundo plano: publicar antes de que termine falla (error 9007)
    if (!(await esperarContenedorIG(creationId))) {
      console.error("[RRSS] ❌ Instagram: el contenedor no quedó listo", creationId);
      logger.social("Instagram", undefined, false, new Error("Contenedor no listo: " + creationId));
      return null;
    }

    // Paso 2: Publicar el container
    const publishResponse = await fetch(
      `https://graph.facebook.com/v18.0/${INSTAGRAM_BUSINESS_ACCOUNT_ID}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: creationId,
          access_token: INSTAGRAM_ACCESS_TOKEN,
        }),
      }
    );

    if (!publishResponse.ok) {
      const error = await publishResponse.json();
      console.error("[RRSS] ❌ Instagram article publish failed:", error);
      logger.social("Instagram", undefined, false, new Error(JSON.stringify(error)));
      return null;
    }

    const { id: postId } = await publishResponse.json();
    console.log(`[RRSS] ✅ Instagram artículo publicado - Post ID: ${postId}`);
    logger.social("Instagram", postId, true);

    return {
      platform: "instagram",
      postId,
      url: await permalinkInstagram(postId, `${BASE_URL}/blog/${articulo.slug}`),
      publishedAt: new Date().toISOString(),
    };
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error("[RRSS] ❌ Instagram article error:", err);
    logger.social("Instagram", undefined, false, err);
    return null;
  }
}

/**
 * Publica un artículo del blog en todas las redes sociales configuradas
 */
export async function publishBlogArticleToAllSocials(
  articulo: BlogArticle
): Promise<{ facebook?: SocialPost; instagram?: SocialPost }> {
  const results = await Promise.allSettled([
    publishBlogArticleToFacebook(articulo),
    publishBlogArticleToInstagram(articulo),
  ]);

  return {
    facebook: results[0].status === "fulfilled" ? results[0].value ?? undefined : undefined,
    instagram: results[1].status === "fulfilled" ? results[1].value ?? undefined : undefined,
  };
}

// ─────────────────────────────────────────────────────────────
// OBTENER COMENTARIOS DE REDES SOCIALES
// ─────────────────────────────────────────────────────────────

import type { SocialComment } from "./historias-comunidad";

interface FacebookComment {
  id: string;
  message: string;
  created_time: string;
  from?: {
    name: string;
    id: string;
  };
}

interface InstagramComment {
  id: string;
  text: string;
  timestamp: string;
  username: string;
}

/**
 * Obtiene comentarios de un post de Facebook
 */
export async function getFacebookComments(postId: string): Promise<SocialComment[]> {
  if (!FACEBOOK_ACCESS_TOKEN) {
    console.warn("[RRSS] ⚠️ Facebook credentials not configured for fetching comments");
    return [];
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${postId}/comments?fields=id,message,created_time,from&access_token=${FACEBOOK_ACCESS_TOKEN}`,
      {
        headers: { Accept: "application/json" },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("[RRSS] ❌ Facebook comments fetch failed:", error);
      return [];
    }

    const data = await response.json();
    const comments: FacebookComment[] = data.data ?? [];

    return comments.map((c) => ({
      id: `fb_${c.id}`,
      platform: "facebook" as const,
      postId,
      authorName: c.from?.name ?? "Usuario de Facebook",
      message: c.message,
      createdAt: c.created_time,
      syncedAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.error("[RRSS] ❌ Facebook comments error:", error);
    return [];
  }
}

/**
 * Obtiene comentarios de un post de Instagram
 */
export async function getInstagramComments(mediaId: string): Promise<SocialComment[]> {
  if (!INSTAGRAM_ACCESS_TOKEN) {
    console.warn("[RRSS] ⚠️ Instagram credentials not configured for fetching comments");
    return [];
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${mediaId}/comments?fields=id,text,timestamp,username&access_token=${INSTAGRAM_ACCESS_TOKEN}`,
      {
        headers: { Accept: "application/json" },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("[RRSS] ❌ Instagram comments fetch failed:", error);
      return [];
    }

    const data = await response.json();
    const comments: InstagramComment[] = data.data ?? [];

    return comments.map((c) => ({
      id: `ig_${c.id}`,
      platform: "instagram" as const,
      postId: mediaId,
      authorName: `@${c.username}`,
      message: c.text,
      createdAt: c.timestamp,
      syncedAt: new Date().toISOString(),
    }));
  } catch (error) {
    console.error("[RRSS] ❌ Instagram comments error:", error);
    return [];
  }
}

/**
 * Obtiene todos los comentarios de una historia (Facebook + Instagram)
 */
export async function getAllSocialComments(
  socialPosts: { facebook?: { postId: string }; instagram?: { postId: string } }
): Promise<SocialComment[]> {
  const comments: SocialComment[] = [];

  if (socialPosts.facebook?.postId) {
    const fbComments = await getFacebookComments(socialPosts.facebook.postId);
    comments.push(...fbComments);
  }

  if (socialPosts.instagram?.postId) {
    const igComments = await getInstagramComments(socialPosts.instagram.postId);
    comments.push(...igComments);
  }

  // Ordenar por fecha más reciente
  return comments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
