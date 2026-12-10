/**
 * Emails del revisor laboral (solo a quien ha pagado, a la dirección que dio en Stripe):
 * 1. El informe completo y un enlace para recuperar la revisión en cualquier navegador.
 * 2. La carta de reclamación (alemán + español) cuando se genera.
 * El servidor no guarda los datos: el enlace lleva el caso cifrado en el fragmento (#), que no llega al servidor
 * hasta que el usuario lo abre, y caduca con el caso (30 días desde la revisión).
 */
import nodemailer from "nodemailer";
import { mdAHtml } from "./md";
import type { Carta } from "./carta";

const WEB = "https://hispanosensuiza.ch";
const PAGINA = `${WEB}/herramientas/revisor-nominas`;

function transporte() {
  const user = process.env.NEWSLETTER_GMAIL_USER;
  const pass = process.env.NEWSLETTER_GMAIL_PASS;
  if (!user || !pass) return null;
  return { user, t: nodemailer.createTransport({ service: "gmail", auth: { user, pass } }) };
}

/** Enlace que reabre la revisión pagada en cualquier navegador. */
export function enlaceRecuperar(caso: string, sessionId: string): string {
  return `${PAGINA}#caso=${encodeURIComponent(caso)}&s=${encodeURIComponent(sessionId)}`;
}

const ESTILO = `body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;line-height:1.55;margin:0;padding:0;background:#f3f4f6}
.caja{max-width:640px;margin:0 auto;background:#fff;padding:24px 20px}
h1{font-size:20px;margin:0 0 12px}h2{font-size:17px;margin:22px 0 8px}h3,h4{font-size:15px}
table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}th,td{border:1px solid #e5e7eb;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f9fafb}
small{color:#6b7280}.boton{display:inline-block;background:#dc2626;color:#fff!important;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:999px}
.aviso{background:#fef3c7;border:1px solid #fde68a;border-radius:10px;padding:10px 12px;font-size:13px}.pie{color:#6b7280;font-size:12px;margin-top:24px}`;

const html = (cuerpo: string) => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${ESTILO}</style></head><body><div class="caja">${cuerpo}<p class="pie">HispanosEnSuiza · <a href="${WEB}">hispanosensuiza.ch</a><br>Este email solo se envía a ti. No guardamos tus documentos: si lo borras, la revisión solo queda en tu navegador.</p></div></body></html>`;

/** Email 1: informe + enlace para recuperarlo. Devuelve true si se ha enviado. */
export async function enviarInforme(para: string, informeMd: string, enlace: string, hayCarta: boolean): Promise<boolean> {
  const tr = transporte();
  if (!tr) return false;
  const cuerpo =
    `<h1>Tu revisión de nóminas y pagos</h1>` +
    `<p>Gracias por tu compra. Aquí tienes el informe completo. Guarda este email: con el botón puedes volver a abrir tu revisión desde cualquier móvil u ordenador durante 30 días desde que la hiciste${hayCarta ? " y generar la carta de reclamación en alemán si todavía no lo has hecho" : ""}.</p>` +
    `<p style="text-align:center;margin:22px 0"><a class="boton" href="${enlace}">Abrir mi revisión</a></p>` +
    `<p class="aviso">No reenvíes este email: el botón da acceso a tu revisión.</p>` +
    `<hr>${mdAHtml(informeMd)}`;
  await tr.t.sendMail({ from: `HispanosEnSuiza <${tr.user}>`, to: para, subject: "Tu revisión de nóminas y pagos · HispanosEnSuiza", html: html(cuerpo) });
  return true;
}

/** Email 2: la carta de reclamación en alemán y su traducción. */
export async function enviarCarta(para: string, carta: Carta, enlace: string): Promise<boolean> {
  const tr = transporte();
  if (!tr) return false;
  const cuerpo =
    `<h1>Tu carta de reclamación</h1>` +
    `<p>Aquí tienes la carta para <strong>${carta.destinatario.replace(/[<>&]/g, "")}</strong>, en alemán (la que se envía) y su traducción al español. También puedes descargarla en PDF desde <a href="${enlace}">tu revisión</a>.</p>` +
    `<p class="aviso">Antes de enviarla, revisa tus datos, fírmala y adjunta los documentos que cita (nóminas, certificados...). Envíala por correo certificado (<em>Einschreiben</em>) o por email guardando el envío.</p>` +
    `<h2>Carta en alemán</h2>${mdAHtml(carta.cartaDe)}<hr><h2>Traducción al español</h2>${mdAHtml(carta.cartaEs)}`;
  await tr.t.sendMail({ from: `HispanosEnSuiza <${tr.user}>`, to: para, subject: `Tu carta de reclamación: ${carta.asunto}`.slice(0, 180), html: html(cuerpo) });
  return true;
}
