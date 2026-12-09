/**
 * Reparación automática de publicaciones en redes: historias recientes a las que les falta
 * el post de Facebook o de Instagram (porque falló al publicarse o no se guardó el enlace).
 * Antes de publicar busca si el post ya existe (por el título) para no duplicarlo.
 */
import { getHistorias, updateSocialPosts, type HistoriaComunidad } from "@/lib/historias-comunidad";
import { publishToFacebook, publishToInstagram } from "@/lib/social-media";

const TOKEN = process.env.META_PAGE_ACCESS_TOKEN || process.env.FACEBOOK_ACCESS_TOKEN || "";
const PAGE_ID = process.env.META_PAGE_ID || process.env.FACEBOOK_PAGE_ID || "";
const IG_ID = process.env.META_IG_USER_ID || process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || "";
const GRAPH = "https://graph.facebook.com/v18.0";
const DIAS = 7;
const MAX_PUBLICACIONES = 2;

interface PostRed { id: string; texto: string; url: string }

async function postsRecientes(): Promise<{ fb: PostRed[]; ig: PostRed[] }> {
  const get = async (url: string) => {
    try {
      const r = await fetch(url, { cache: "no-store" });
      return r.ok ? ((await r.json()).data ?? []) : [];
    } catch {
      return [];
    }
  };
  const [fb, ig] = await Promise.all([
    PAGE_ID ? get(`${GRAPH}/${PAGE_ID}/posts?fields=id,message,permalink_url&limit=50&access_token=${TOKEN}`) : [],
    IG_ID ? get(`${GRAPH}/${IG_ID}/media?fields=id,caption,permalink&limit=50&access_token=${TOKEN}`) : [],
  ]);
  return {
    fb: fb.map((p: { id: string; message?: string; permalink_url?: string }) => ({ id: p.id, texto: p.message ?? "", url: p.permalink_url ?? `https://facebook.com/${p.id}` })),
    ig: ig.map((m: { id: string; caption?: string; permalink?: string }) => ({ id: m.id, texto: m.caption ?? "", url: m.permalink ?? "" })),
  };
}

const esDeLaHistoria = (p: PostRed, h: HistoriaComunidad) => p.texto.includes(`"${h.titulo}"`);

let enCurso = false;

export async function repararPublicacionesPendientes() {
  if (!TOKEN || enCurso) return { revisadas: 0, enlazadas: 0, publicadas: 0 };
  enCurso = true;
  const resumen = { revisadas: 0, enlazadas: 0, publicadas: 0, errores: [] as string[] };
  try {
    const limite = Date.now() - DIAS * 86_400_000;
    const historias = ((await getHistorias({ fresh: true })) ?? []).filter(
      (h) => h.createdAt && new Date(h.createdAt).getTime() >= limite && (!h.socialPosts?.facebook || !h.socialPosts?.instagram)
    );
    if (!historias.length) return resumen;
    const recientes = await postsRecientes();
    let publicadas = 0;

    for (const h of historias) {
      resumen.revisadas++;
      const nuevos: NonNullable<HistoriaComunidad["socialPosts"]> = {};

      for (const red of ["facebook", "instagram"] as const) {
        if (h.socialPosts?.[red]) continue;
        const existente = (red === "facebook" ? recientes.fb : recientes.ig).find((p) => esDeLaHistoria(p, h));
        if (existente) {
          nuevos[red] = { postId: existente.id, url: existente.url };
          resumen.enlazadas++;
          continue;
        }
        if (publicadas >= MAX_PUBLICACIONES) continue;
        const post = red === "facebook" ? await publishToFacebook(h) : await publishToInstagram(h);
        publicadas++;
        if (post) {
          nuevos[red] = { postId: post.postId, url: post.url };
          resumen.publicadas++;
        } else {
          resumen.errores.push(`${red}: ${h.slug}`);
        }
      }

      if (nuevos.facebook || nuevos.instagram) await updateSocialPosts(h.id, nuevos);
    }
    return resumen;
  } catch (e) {
    console.error("[rrss-reparar]", e);
    resumen.errores.push(String(e));
    return resumen;
  } finally {
    enCurso = false;
  }
}
