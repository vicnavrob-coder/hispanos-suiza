/**
 * Sincronización entre la lista de la web (Gist, subscribers.json) y la lista de Brevo.
 *
 * - Alta en la web            → se añade también a Brevo (addSubscriber llama a brevoAlta).
 * - Cada día (cron welcome)   → sincronizarBrevo() iguala las dos listas:
 *     · suscriptores de la web que faltan en Brevo → se añaden a Brevo
 *     · contactos de Brevo que faltan en la web    → se añaden a la web SIN secuencia de bienvenida (welcomeStep 5)
 *     · bajas en Brevo → baja en la web; bajas en la web → baja en Brevo
 *     · direcciones de prueba (example.com, test.invalid, test-…) → baja en la web, no se copian
 *
 * Necesita BREVO_API_KEY en Vercel (opcional BREVO_LISTA, por defecto 2). Sin clave no hace nada.
 */

import { getSubscribers, saveSubscribers, type Subscriber } from "./subscribers";

const API = "https://api.brevo.com/v3";
const KEY = process.env.BREVO_API_KEY ?? "";
const LISTA = Number(process.env.BREVO_LISTA ?? 2);

export function esPrueba(email: string): boolean {
  const e = email.toLowerCase();
  return /@(example\.(com|org|net)|test\.invalid|test\.com|mailinator\.com)$/.test(e) || /^(test|prueba)[-_.@+]/.test(e) || e.startsWith("brevo-test");
}

async function brevo(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(API + path, {
    ...init,
    headers: { "api-key": KEY, accept: "application/json", "content-type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
  });
}

/** Añade (o actualiza) un contacto en la lista de Brevo. No lanza errores. */
export async function brevoAlta(email: string, nombre = ""): Promise<boolean> {
  if (!KEY || esPrueba(email)) return false;
  try {
    const r = await brevo("/contacts", {
      method: "POST",
      body: JSON.stringify({
        email,
        listIds: [LISTA],
        updateEnabled: true,
        ...(nombre ? { attributes: { FIRSTNAME: nombre } } : {}),
      }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

interface ContactoBrevo { email: string; emailBlacklisted: boolean; listIds: number[]; createdAt: string; attributes?: Record<string, unknown> }

async function contactosBrevo(): Promise<ContactoBrevo[]> {
  const todos: ContactoBrevo[] = [];
  for (let offset = 0; ; offset += 500) {
    const r = await brevo(`/contacts?limit=500&offset=${offset}`);
    if (!r.ok) throw new Error(`Brevo ${r.status}`);
    const d = (await r.json()) as { contacts?: ContactoBrevo[] };
    const lote = d.contacts ?? [];
    todos.push(...lote);
    if (lote.length < 500) break;
  }
  return todos;
}

export interface ResultadoSync { ok: boolean; motivo?: string; aBrevo: number; aWeb: number; bajasWeb: number; bajasBrevo: number; pruebas: number }

export async function sincronizarBrevo(): Promise<ResultadoSync> {
  const res: ResultadoSync = { ok: false, aBrevo: 0, aWeb: 0, bajasWeb: 0, bajasBrevo: 0, pruebas: 0 };
  if (!KEY) return { ...res, motivo: "Falta BREVO_API_KEY" };

  const subs = await getSubscribers(true);
  if (subs === null) return { ...res, motivo: "No se pudo leer la lista de la web" };

  let brevoTodos: ContactoBrevo[];
  try {
    brevoTodos = await contactosBrevo();
  } catch (e) {
    return { ...res, motivo: e instanceof Error ? e.message : "Error leyendo Brevo" };
  }

  const enBrevo = new Map(brevoTodos.map((c) => [c.email.toLowerCase(), c]));
  const enWeb = new Map(subs.map((s) => [s.email.toLowerCase(), s]));
  let cambiosWeb = false;

  // 1. Web → Brevo (y bajas de la web → Brevo)
  for (const s of subs) {
    const e = s.email.toLowerCase();
    if (esPrueba(e)) {
      if (!s.blacklisted) { s.blacklisted = true; cambiosWeb = true; res.pruebas++; }
      continue;
    }
    const c = enBrevo.get(e);
    if (s.blacklisted) {
      if (c && !c.emailBlacklisted) {
        const r = await brevo(`/contacts/${encodeURIComponent(e)}`, { method: "PUT", body: JSON.stringify({ emailBlacklisted: true }) });
        if (r.ok) res.bajasBrevo++;
      }
      continue;
    }
    if (c?.emailBlacklisted) {
      // 2. Baja en Brevo → baja en la web
      s.blacklisted = true; cambiosWeb = true; res.bajasWeb++;
      continue;
    }
    if (!c || !c.listIds.includes(LISTA)) {
      if (await brevoAlta(e, s.nombre)) res.aBrevo++;
    }
  }

  // 3. Brevo → web (solo contactos de la lista, activos y que no sean pruebas)
  for (const c of brevoTodos) {
    const e = c.email.toLowerCase();
    if (!c.listIds.includes(LISTA) || c.emailBlacklisted || esPrueba(e) || enWeb.has(e)) continue;
    const creado = c.createdAt ? new Date(c.createdAt) : new Date();
    const nombre = typeof c.attributes?.FIRSTNAME === "string" ? (c.attributes.FIRSTNAME as string) : "";
    const nuevo: Subscriber = {
      email: e,
      nombre,
      source: "brevo",
      welcomeStep: 5, // ya llevan tiempo suscritos: sin secuencia de bienvenida
      welcomeStart: creado.toISOString().split("T")[0],
      createdAt: creado.toISOString(),
      blacklisted: false,
    };
    subs.push(nuevo);
    enWeb.set(e, nuevo);
    cambiosWeb = true;
    res.aWeb++;
  }

  if (cambiosWeb && !(await saveSubscribers(subs))) return { ...res, motivo: "No se pudo guardar la lista de la web" };
  return { ...res, ok: true };
}
