/**
 * Feed global de comentarios de redes sociales
 * Trae los comentarios de las últimas publicaciones de la página de Facebook
 * y de la cuenta de Instagram (sean o no historias) y los guarda en el Gist
 * (archivo: social-comments.json).
 */

const GIST_ID = process.env.GIST_ID ?? "7313e3a55b8f6b3c74d19427fb1f30a2";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const FILE_NAME = "social-comments.json";
export const FEED_TAG = "social-feed";

const META_PAGE_ACCESS_TOKEN = process.env.META_PAGE_ACCESS_TOKEN ?? "";
const META_PAGE_ID = process.env.META_PAGE_ID ?? "";
const META_IG_USER_ID = process.env.META_IG_USER_ID ?? "";

const GRAPH = "https://graph.facebook.com/v18.0";
const MAX_STORED = 200;

export interface FeedComment {
  id: string;
  platform: "facebook" | "instagram";
  postId: string;
  postUrl?: string;
  postExcerpt?: string;
  authorName: string;
  message: string;
  createdAt: string;
  syncedAt: string;
}

interface FeedData {
  comments: FeedComment[];
  lastSynced: string;
}

function excerpt(text?: string): string | undefined {
  if (!text) return undefined;
  const firstLine = text.split("\n").map(l => l.trim()).find(l => l.length > 0) ?? "";
  return firstLine.length > 80 ? firstLine.slice(0, 77) + "..." : firstLine;
}

// ─────────────────────────────────────────────────────────────
// Meta Graph API
// ─────────────────────────────────────────────────────────────

export async function fetchFacebookPageComments(): Promise<{ comments: FeedComment[]; error?: unknown }> {
  if (!META_PAGE_ACCESS_TOKEN || !META_PAGE_ID) {
    return { comments: [], error: "META_PAGE_ACCESS_TOKEN / META_PAGE_ID no configurados" };
  }
  const fields = "id,message,permalink_url,created_time,comments.limit(50){id,message,created_time,from}";
  const res = await fetch(
    `${GRAPH}/${META_PAGE_ID}/posts?fields=${encodeURIComponent(fields)}&limit=25&access_token=${META_PAGE_ACCESS_TOKEN}`,
    { cache: "no-store" }
  );
  const data = await res.json();
  if (!res.ok) return { comments: [], error: data?.error ?? data };

  const now = new Date().toISOString();
  const comments: FeedComment[] = [];
  for (const post of data.data ?? []) {
    for (const c of post.comments?.data ?? []) {
      if (!c.message) continue;
      comments.push({
        id: `fb_${c.id}`,
        platform: "facebook",
        postId: post.id,
        postUrl: post.permalink_url,
        postExcerpt: excerpt(post.message),
        authorName: c.from?.name ?? "Usuario de Facebook",
        message: c.message,
        createdAt: c.created_time,
        syncedAt: now,
      });
    }
  }
  return { comments };
}

export async function fetchInstagramComments(): Promise<{ comments: FeedComment[]; error?: unknown }> {
  if (!META_PAGE_ACCESS_TOKEN || !META_IG_USER_ID) {
    return { comments: [], error: "META_PAGE_ACCESS_TOKEN / META_IG_USER_ID no configurados" };
  }
  const fields = "id,caption,permalink,timestamp,comments.limit(50){id,text,timestamp,username}";
  const res = await fetch(
    `${GRAPH}/${META_IG_USER_ID}/media?fields=${encodeURIComponent(fields)}&limit=25&access_token=${META_PAGE_ACCESS_TOKEN}`,
    { cache: "no-store" }
  );
  const data = await res.json();
  if (!res.ok) return { comments: [], error: data?.error ?? data };

  const now = new Date().toISOString();
  const comments: FeedComment[] = [];
  for (const media of data.data ?? []) {
    for (const c of media.comments?.data ?? []) {
      if (!c.text) continue;
      comments.push({
        id: `ig_${c.id}`,
        platform: "instagram",
        postId: media.id,
        postUrl: media.permalink,
        postExcerpt: excerpt(media.caption),
        authorName: c.username ? `@${c.username}` : "Usuario de Instagram",
        message: c.text,
        createdAt: c.timestamp,
        syncedAt: now,
      });
    }
  }
  return { comments };
}

// ─────────────────────────────────────────────────────────────
// Almacenamiento (Gist)
// ─────────────────────────────────────────────────────────────

export async function getFeedComments(): Promise<FeedComment[]> {
  if (!GITHUB_TOKEN) return [];
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: {
        Authorization: `token ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github.v3+json",
      },
      next: { revalidate: 300, tags: [FEED_TAG] },
    });
    if (!res.ok) return [];
    const gist = await res.json();
    const content = gist.files?.[FILE_NAME]?.content;
    if (!content) return [];
    return (JSON.parse(content) as FeedData).comments ?? [];
  } catch (e) {
    console.error("[social-feed] Error reading Gist:", e);
    return [];
  }
}

async function saveFeedComments(comments: FeedComment[]): Promise<boolean> {
  if (!GITHUB_TOKEN) return false;
  const data: FeedData = { comments, lastSynced: new Date().toISOString() };
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: "PATCH",
    headers: {
      Authorization: `token ${GITHUB_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/vnd.github.v3+json",
    },
    body: JSON.stringify({ files: { [FILE_NAME]: { content: JSON.stringify(data, null, 2) } } }),
  });
  return res.ok;
}

/**
 * Trae comentarios de FB + IG y los fusiona con los guardados.
 * Los comentarios que ya no existen en la red se conservan (histórico).
 */
export async function syncFeedComments() {
  const [fb, ig] = await Promise.all([fetchFacebookPageComments(), fetchInstagramComments()]);
  const fetched = [...fb.comments, ...ig.comments];

  const existing = await getFeedComments();
  const byId = new Map(existing.map(c => [c.id, c]));
  let added = 0;
  for (const c of fetched) {
    if (!byId.has(c.id)) added++;
    byId.set(c.id, c);
  }

  const merged = [...byId.values()]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, MAX_STORED);

  const saved = fetched.length > 0 ? await saveFeedComments(merged) : true;

  return {
    facebook: { fetched: fb.comments.length, error: fb.error },
    instagram: { fetched: ig.comments.length, error: ig.error },
    added,
    total: merged.length,
    saved,
  };
}

/**
 * Sincroniza si la última vez fue hace más de `minutos` (por defecto 30).
 * Se llama en segundo plano al regenerar las páginas de historias, para no depender
 * solo del cron diario (el plan Hobby de Vercel no permite crons más frecuentes).
 */
let sincronizando: Promise<unknown> | null = null;
export async function sincronizarSiHaceFalta(minutos = 30): Promise<boolean> {
  if (!GITHUB_TOKEN || !META_PAGE_ACCESS_TOKEN || sincronizando) return false;
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: { Authorization: `token ${GITHUB_TOKEN}`, Accept: "application/vnd.github.v3+json" },
      cache: "no-store",
    });
    if (!res.ok) return false;
    const content = (await res.json()).files?.[FILE_NAME]?.content;
    const ultimo = content ? (JSON.parse(content) as FeedData).lastSynced : null;
    if (ultimo && Date.now() - new Date(ultimo).getTime() < minutos * 60_000) return false;
    sincronizando = syncFeedComments();
    const r = await sincronizando;
    console.log("[social-feed] sincronización automática", r);
    return true;
  } catch (e) {
    console.error("[social-feed] sincronización automática", e);
    return false;
  } finally {
    sincronizando = null;
  }
}