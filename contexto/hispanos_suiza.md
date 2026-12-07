# HispanosEnSuiza - Contexto del Proyecto

**Última actualización:** 6 diciembre 2026

---

## Estado Actual

### Métricas (diciembre 2026)
- **Usuarios/mes:** 199
- **Suscriptores newsletter:** 27 (Brevo)
- **Ingresos Stripe:** 0 CHF
- **Bounce rate:** 34.7% (excelente)
- **Páginas indexadas:** ~167 URLs

### Infraestructura
- **Dominio:** hispanosensuiza.ch
- **Hosting:** Vercel (auto-deploy en push a main)
- **Email:** Brevo (antes Sendinblue)
- **Pagos:** Stripe LIVE
- **Analytics:** GA4 + Google Search Console

---

## Cambios Recientes (6 dic 2026)

### Commit `71c19bb` - Mejoras SEO y Captación

#### 1. Páginas por Profesión (11 páginas nuevas)
Ruta dinámica: `/trabajo/[profesion]/page.tsx`

Profesiones implementadas:
- `/trabajo/informatica` - IT, desarrolladores
- `/trabajo/sanidad` - Enfermeros, médicos
- `/trabajo/electricidad` - Electricistas
- `/trabajo/fontaneria` - Fontaneros
- `/trabajo/soldadura` - Soldadores
- `/trabajo/mecanica` - Mecánicos
- `/trabajo/construccion` - Construcción
- `/trabajo/logistica` - Logística, almacén
- `/trabajo/hosteleria` - Hostelería, cocina
- `/trabajo/limpieza` - Limpieza
- `/trabajo/agricultura` - Agricultura

Cada página incluye:
- Rango salarial específico
- Requisitos y certificaciones
- Portales de empleo recomendados
- Schema.org (Occupation + Article)
- CTA a newsletter y calculadora salario

#### 2. Calculadora Coste de Vida
Ruta: `/herramientas/coste-vida/`

Características:
- 8 ciudades suizas (Zürich, Ginebra, Basilea, Berna, Lausana, Lucerna, Lugano, Winterthur)
- Personalizable: tipo vivienda, comidas fuera, gym, transporte
- Tabla comparativa entre ciudades
- 20+ keywords SEO long-tail

#### 3. Test Interactivo "¿Estás Listo para Suiza?"
Ruta: `/test/`

Características:
- 10 preguntas (idiomas, ahorros, experiencia, adaptabilidad)
- Sistema de puntuación 0-100
- 4 niveles de resultado con recomendaciones
- **Captura email al final** (integrado con `/api/newsletter`)
- Keywords: "test emigrar suiza", "quiz suiza", etc.

#### 4. Sitemap actualizado
- De 153 → 167 URLs
- Añadidas todas las nuevas páginas
- Prioridades ajustadas

### Fix Dashboard (Hispanos.app)
El script en `/Users/victornavarroroberto/Desktop/Hispanos.app` ahora ejecuta correctamente el dashboard Python:
```bash
#!/bin/bash
cd ~/agente-personal
python3 hispanos_dashboard.py > /dev/null 2>&1
open hispanos_dashboard.html
```

---

## Archivos Clave del Proyecto

### Páginas principales
- `src/app/page.tsx` - Homepage
- `src/app/trabajo/[profesion]/page.tsx` - Páginas por profesión
- `src/app/herramientas/coste-vida/page.tsx` - Calculadora coste vida
- `src/app/test/page.tsx` - Test interactivo
- `src/app/sitemap.ts` - Sitemap dinámico

### APIs
- `src/app/api/newsletter/route.ts` - Suscripción newsletter
- `src/app/api/stripe/webhook/route.ts` - Pagos Stripe

### SEO
- `src/app/sitemap.ts` - 167 URLs
- `src/app/robots.ts` - Robots.txt
- Layouts con metadata para cada sección

---

## Estrategia de Monetización

### Actual (sin ingresos)
- Afiliados pendientes (Comparis, Viator)
- Productos digitales en Stripe (Swiss Starter Pack)
- Newsletter para nurturing

### Próximos pasos
1. Aumentar tráfico orgánico con nuevas páginas SEO
2. Capturar más emails con test interactivo
3. Activar secuencia de email marketing
4. Lanzar productos cuando haya audiencia

---

## Notas Importantes

- **Node.js:** El proyecto requiere Node 20. Mac tiene Node 18 instalado. Vercel maneja la compilación correctamente.
- **Social media:** Los posts de Instagram y campañas Meta Ads se gestionan desde la conversación del PC, no desde aquí.
- **Marketing docs:** Creados en `/marketing/` pero son referencia para el PC.

---

## Pendientes

- [ ] Llamar a Comparis para programa de afiliados
- [ ] Resolver casos de soporte Viator
- [ ] Monitorear indexación de nuevas páginas en GSC
- [ ] Crear más contenido para blog (keywords long-tail)
- [ ] Configurar secuencia de email automatizada post-test

---

*Archivo de contexto para conversaciones de Claude Code sobre este proyecto.*
