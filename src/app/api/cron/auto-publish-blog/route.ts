import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import nodemailer from "nodemailer";
import { getActiveSubscribers, canSendEmail, markEmailSent } from "@/lib/subscribers";
import { emailNuevoArticulo, generateBlogArticleSubject } from "@/lib/email-templates";
import { publishBlogArticleToAllSocials } from "@/lib/social-media";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 minutes max

const CRON_SECRET = process.env.CRON_SECRET ?? "";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY ?? "";
const GMAIL_USER = process.env.NEWSLETTER_GMAIL_USER ?? "";
const GMAIL_PASS = process.env.NEWSLETTER_GMAIL_PASS ?? "";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN ?? "";
const GITHUB_REPO = "vicnavrob-coder/hispanos-suiza";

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
 * Lee la cola de temas desde GitHub
 */
async function getTopicsQueue(): Promise<TopicQueueItem[]> {
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/scripts/topics-queue.json`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!response.ok) {
    console.error("[auto-publish] Failed to fetch topics queue from GitHub");
    return [];
  }

  const data = await response.json();
  const content = Buffer.from(data.content, "base64").toString("utf-8");
  return JSON.parse(content);
}

/**
 * Guarda la cola de temas actualizada en GitHub
 */
async function saveTopicsQueue(topics: TopicQueueItem[]): Promise<boolean> {
  // Primero obtener el SHA actual del archivo
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/scripts/topics-queue.json`;

  const getResponse = await fetch(url, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!getResponse.ok) {
    console.error("[auto-publish] Failed to get topics queue SHA");
    return false;
  }

  const fileData = await getResponse.json();
  const sha = fileData.sha;

  // Actualizar el archivo
  const content = Buffer.from(JSON.stringify(topics, null, 2)).toString("base64");

  const updateResponse = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: mark topic as published (auto-publish-blog)`,
      content,
      sha,
    }),
  });

  return updateResponse.ok;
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
 * Guarda el artículo en GitHub
 */
async function saveArticleToGitHub(topic: TopicQueueItem, article: GeneratedArticle): Promise<boolean> {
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

  const filePath = `src/app/blog/(posts)/${topic.slug}/page.mdx`;
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`;
  const content = Buffer.from(mdxContent).toString("base64");

  const response = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `feat: nuevo artículo "${article.title}"

Generado automáticamente por auto-publish-blog
Categoría: ${topic.categoria}`,
      content,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error("[auto-publish] Failed to create article on GitHub:", error);
    return false;
  }

  console.log(`[auto-publish] ✅ Artículo guardado en GitHub: ${filePath}`);
  return true;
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

  if (!GITHUB_TOKEN) {
    return NextResponse.json({ error: "GITHUB_TOKEN not configured" }, { status: 500 });
  }

  try {
    // ── 1. Obtener siguiente tema a publicar ──
    const topics = await getTopicsQueue();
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

    // ── 3. Guardar artículo en GitHub ──
    const saved = await saveArticleToGitHub(nextTopic, article);
    if (!saved) {
      return NextResponse.json({
        error: "Failed to save article to GitHub",
      }, { status: 500 });
    }

    // ── 4. Marcar como publicado en la cola ──
    const topicIndex = topics.findIndex(t => t.slug === nextTopic.slug);
    if (topicIndex !== -1) {
      topics[topicIndex].published = true;
      topics[topicIndex].publishedAt = new Date().toISOString();
      await saveTopicsQueue(topics);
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
