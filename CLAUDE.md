@AGENTS.md

# HispanosEnSuiza - Guía de Desarrollo

## Despliegue

**Siempre hacer commit y push automáticamente** cuando el usuario pida cambios. El deploy es automático en Vercel al hacer push a `main`.

```bash
git add . && git commit -m "mensaje" && git push origin main
```

---

## Cron Jobs (vercel.json)

| Endpoint | Schedule | Descripción |
|----------|----------|-------------|
| `/api/cron/weekly-newsletter` | `0 9 * * 4` | Newsletter semanal (Jueves 9:00 AM) |
| `/api/cron/welcome-sequence` | `0 10 * * *` | Secuencia bienvenida (Diario 10:00 AM) |

### Secuencia de Bienvenida
- **Email 1:** Bienvenida (inmediato al suscribirse)
- **Email 2:** Coste de vida (día 3)
- **Email 3:** Herramientas (día 7)
- **Email 4:** Ciudades (día 14)
- **Email 5:** Impuestos y ahorro (día 21)

---

## Sistemas Críticos

### Emails
- **Templates:** `src/lib/email-templates.ts` (9 plantillas)
- **Subscribers:** `src/lib/subscribers.ts` (GitHub Gist)
- **Newsletter API:** `src/app/api/newsletter/route.ts`
- **Gmail:** Usar App Password, no contraseña normal

### SEO
- **Metadata:** `src/components/SEOHead.tsx`
- **Sitemap:** `src/app/sitemap.ts`
- **Robots:** `src/app/robots.ts`

### Pagos
- **Stripe:** Modo LIVE activo
- **Webhook:** `src/app/api/stripe/webhook/route.ts`

### Base de Datos
- **Almacenamiento:** GitHub Gist privado
- **Gist ID:** `7313e3a55b8f6b3c74d19427fb1f30a2`
- **Cache:** 2 minutos TTL

---

## Variables de Entorno Requeridas

```env
# Gmail (emails)
NEWSLETTER_GMAIL_USER=
NEWSLETTER_GMAIL_PASS=

# GitHub (base de datos)
GITHUB_TOKEN=

# Stripe (pagos)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=

# Seguridad
CRON_SECRET=
ADMIN_TOKEN=
```

---

## Comandos Útiles

```bash
# Desarrollo
npm run dev

# Verificar estado de sistemas
npm run status

# Generar contenido
npm run blog:generate -- --topic salarios
npm run social:generate -- --count 10
```

---

## URLs de Producción

- **Web:** https://hispanosensuiza.ch
- **Vercel Dashboard:** https://vercel.com/vicnavrob-coder/hispanos-suiza
- **GitHub:** https://github.com/vicnavrob-coder/hispanos-suiza

---

*Última actualización: 29 Nov 2026*
