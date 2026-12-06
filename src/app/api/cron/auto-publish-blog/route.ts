import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import nodemailer from "nodemailer";
import * as fs from "fs";
import * as path from "path";
import { getActiveSubscribers, canSendEmail, markEmailSent } from "@/lib/subscribers";
import { emailNuevoArticulo, generateBlogArticleSubject } from "@/lib/email-templates";
import { publishBlogArticleToAllSocials } from "@/lib/social-media";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes max

const CRON_SECRET = process.env.CRON_SECRET ?? "";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? "";
const GMAIL_USER = process.env.NEWSLETTER_GMAIL_USER ?? "";
const GMAIL_PASS = process.env.NEWSLETTER_GMAIL_PASS ?? "";

interface TopicQueueItem {
  slug: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  palabrasClave: string[];
  prioridad: number;
  published?: boolean;
  publishedAt?: string;
}

interface GeneratedArticle {
  title: string;
  description: string;
  content: string;
  keywords: string[];
}

function getTransporter() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: GMAIL_USER, pass: GMAIL_PASS },
  });
}

/**
 * Lee la cola de temas pendientes
 */
function getTopicsQueue(): TopicQueueItem[] {
  const queuePath = path.join(process.cwd(), "scripts", "topics-queue.json");
  if (!fs.existsSync(queuePath)) {
    return [];
  }
  const content = fs.readFileSync(queuePath, "utf-8");
  return JSON.parse(content);
}

/**
 * Guarda la cola de temas actualizada
 */
function saveTopicsQueue(topics: TopicQueueItem[]) {
  const queuePath = path.join(process.cwd(), "scripts", "topics-queue.json");
  fs.writeFileSync(queuePath, JSON.stringify(topics, null, 2), "utf-8");
}

/**
 * Obtiene el siguiente tema a publicar (el de mayor prioridad no publicado)
 */
function getNextTopic(topics: TopicQueueItem[]): TopicQueueItem | null {
  const unpublished = topics.filter(t => !t.published);
  if (unpublished.length === 0) return null;

  // Ordenar por prioridad (menor número = mayor prioridad)
  unpublished.sort((a, b) => a.prioridad - b.prioridad);
  return unpublished[0];
}

/**
 * Genera el contenido del artículo usando Claude
 */
async function generateArticleContent(topic: TopicQueueItem): Promise<GeneratedArticle> {
  const anthropic = new Anthropic({
    apiKey: ANTHROPIC_API_KEY,
  });

  const prompt = `Eres un experto en emigración a Suiza y escribes para HispanosEnSuiza.ch, un blog para hispanohablantes.

Escribe un artículo completo sobre: "${topic.titulo}"

Descripción base: ${topic.descripcion}
Categoría: ${topic.categoria}
Keywords objetivo: ${topic.palabrasClave.join(", ")}

Requisitos:
- Título atractivo y SEO-friendly (máximo 65 caracteres)
- Descripción meta (máximo 160 caracteres)
- Artículo completo de 1500-2500 palabras
- Tono cercano pero profesional
- Información práctica y actualizada (2026)
- Incluir datos concretos, números, ejemplos reales
- Formato Markdown con encabezados (##, ###)
- Incluir secciones: introducción, desarrollo con subtemas, consejos prácticos, conclusión
- Lenguaje dirigido a hispanohablantes (españoles, mexicanos, colombianos, argentinos, etc.)
- Evitar clickbait, ser honesto y útil
- Incluir llamadas a acción a herramientas de hispanosensuiza.ch cuando sea relevante:
  - /herramientas/salario-neto (calculadora de salario)
  - /herramientas/comparador-ciudades (comparar ciudades)
  - /herramientas/impuesto-fuente (calculadora de impuestos)
  - /herramientas/generador-cv (generador de CV suizo)

Responde SOLO con este JSON (sin markdown code blocks):
{
  "title": "título del artículo",
  "description": "descripción meta SEO",
  "content": "contenido completo en markdown",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const textContent = response.content.find((c) => c.type === "text");
  if (!textContent || textContent.type !== "text") {
    throw new Error("No text content in Claude response");
  }

  // Extraer JSON del response (puede venir con markdown code blocks)
  let jsonText = textContent.text;
  const jsonMatch = jsonText.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
  if (jsonMatch) {
    jsonText = jsonMatch[1];
  }

  // Limpiar el JSON
  jsonText = jsonText.trim();

  return JSON.parse(jsonText) as GeneratedArticle;
}

/**
 * Guarda el artículo en el sistema de archivos
 */
function saveArticle(topic: TopicQueueItem, article: GeneratedArticle) {
  // Crear directorio del post si no existe
  const postDir = path.join(process.cwd(), "src", "app", "blog", "(posts)", topic.slug);
  if (!fs.existsSync(postDir)) {
    fs.mkdirSync(postDir, { recursive: true });
  }

  // Crear archivo MDX
  const mdxContent = `---
title: "${article.title}"
description: "${article.description}"
publishedAt: "${new Date().toISOString().split("T")[0]}"
author: "HispanosEnSuiza"
category: "${topic.categoria}"
keywords: ${JSON.stringify([...article.keywords, ...topic.palabrasClave])}
---

${article.content}
`;

  const filePath = path.join(postDir, "page.mdx");
  fs.writeFileSync(filePath, mdxContent, "utf-8");
  console.log(`[auto-publish] ✅ Artículo guardado: ${filePath}`);

  // Guardar también en posts-auto.ts (append)
  const postsAutoPath = path.join(process.cwd(), "scripts", "generated-posts");
  if (!fs.existsSync(postsAutoPath)) {
    fs.mkdirSync(postsAutoPath, { recursive: true });
  }

  const metadataPath = path.join(postsAutoPath, `${topic.slug}-${Date.now()}.json`);
  fs.writeFileSync(metadataPath, JSON.stringify({
    ...topic,
    generatedTitle: article.title,
    generatedDescription: article.description,
    keywords: article.keywords,
    publishedAt: new Date().toISOString(),
  }, null, 2), "utf-8");
}

/**
 * Envía emails a todos los suscriptores notificando el nuevo artículo
 */
async function notifySubscribers(topic: TopicQueueItem, article: GeneratedArticle): Promise<{ sent: number; errors: string[] }> {
  if (!GMAIL_USER || !GMAIL_PASS) {
    console.warn("[auto-publish] Gmail credentials not configured, skipping email notifications");
    return { sent: 0, errors: ["Gmail not configured"] };
  }

  const subs = await getActiveSubscribers();
  if (subs === null || subs.length === 0) {
    return { sent: 0, errors: [] };
  }

  // Filtrar suscriptores que pueden recibir email (rate limit 20h)
  const eligible = subs.filter(sub => canSendEmail(sub));
  if (eligible.length === 0) {
    return { sent: 0, errors: [] };
  }

  const transporter = getTransporter();
  const subject = generateBlogArticleSubject(article.title);

  let sent = 0;
  const errors: string[] = [];

  // Enviar en chunks para evitar timeout
  const chunkSize = 50;
  for (let i = 0; i < eligible.length; i += chunkSize) {
    const chunk = eligible.slice(i, i + chunkSize);

    await Promise.all(chunk.map(async (sub) => {
      try {
        const html = emailNuevoArticulo(sub.nombre, {
          titulo: article.title,
          slug: topic.slug,
          descripcion: article.description,
          categoria: topic.categoria,
        });

        await transporter.sendMail({
          from: `"HispanosEnSuiza" <${GMAIL_USER}>`,
          to: sub.email,
          subject,
          html,
        });

        await markEmailSent(sub.email, sub.welcomeStep);
        sent++;
      } catch (e) {
        errors.push(`${sub.email}: ${String(e)}`);
      }
    }));

    // Delay entre chunks
    if (i + chunkSize < eligible.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return { sent, errors };
}

export async function GET(req: NextRequest) {
  // ── Authentication ──
  const authHeader = req.headers.get("authorization");
  const secretParam = req.nextUrl.searchParams.get("secret");
  const isAuthorized =
    (authHeader === `Bearer ${CRON_SECRET}`) ||
    (secretParam && secretParam === CRON_SECRET);

  if (!CRON_SECRET || !isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 500 });
  }

  try {
    // ── 1. Obtener siguiente tema a publicar ──
    const topics = getTopicsQueue();
    const nextTopic = getNextTopic(topics);

    if (!nextTopic) {
      return NextResponse.json({
        success: false,
        message: "No hay temas pendientes en la cola",
      });
    }

    console.log(`[auto-publish] 📝 Generando artículo: "${nextTopic.titulo}"`);

    // ── 2. Generar contenido con Claude ──
    const article = await generateArticleContent(nextTopic);
    console.log(`[auto-publish] ✅ Contenido generado: "${article.title}"`);

    // ── 3. Guardar artículo ──
    saveArticle(nextTopic, article);

    // ── 4. Marcar como publicado en la cola ──
    const topicIndex = topics.findIndex(t => t.slug === nextTopic.slug);
    if (topicIndex !== -1) {
      topics[topicIndex].published = true;
      topics[topicIndex].publishedAt = new Date().toISOString();
      saveTopicsQueue(topics);
    }

    // ── 5. Notificar a suscriptores por email ──
    const emailResult = await notifySubscribers(nextTopic, article);
    console.log(`[auto-publish] 📧 Emails enviados: ${emailResult.sent}`);

    // ── 6. Publicar en redes sociales ──
    const socialResult = await publishBlogArticleToAllSocials({
      titulo: article.title,
      slug: nextTopic.slug,
      descripcion: article.description,
      categoria: nextTopic.categoria,
      palabrasClave: nextTopic.palabrasClave,
    });
    console.log(`[auto-publish] 📱 Publicado en RRSS:`, {
      facebook: !!socialResult.facebook,
      instagram: !!socialResult.instagram,
    });

    return NextResponse.json({
      success: true,
      article: {
        slug: nextTopic.slug,
        title: article.title,
        category: nextTopic.categoria,
      },
      notifications: {
        emailsSent: emailResult.sent,
        emailErrors: emailResult.errors.length,
        facebook: !!socialResult.facebook,
        instagram: !!socialResult.instagram,
      },
      remainingTopics: topics.filter(t => !t.published).length,
    });

  } catch (error) {
    console.error("[auto-publish] ❌ Error:", error);
    return NextResponse.json({
      error: "Failed to publish article",
      details: String(error),
    }, { status: 500 });
  }
}
