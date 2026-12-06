# Campaña Meta Ads - Captación Suscriptores

**Fecha:** 5 diciembre 2026
**Presupuesto recomendado:** 5-10€/día (150-300€/mes)
**Objetivo:** Conseguir 100-300 suscriptores/mes

---

## CONFIGURACIÓN CAMPAÑA

### Objetivo de Campaña
**Leads** (formulario de Meta) o **Tráfico** (a landing page)

> Recomendado: **Tráfico** a `/recursos/checklist-emigrar` - convierte mejor porque ven el valor antes de dar el email.

### Presupuesto
| Nivel | Diario | Mensual | Suscriptores estimados |
|-------|--------|---------|------------------------|
| Mínimo | 5€ | 150€ | 50-100 |
| Recomendado | 10€ | 300€ | 100-200 |
| Agresivo | 20€ | 600€ | 200-400 |

**Coste por lead estimado:** 0.75-1.50€

---

## AUDIENCIAS

### Audiencia Principal (Core)
```
Ubicación: España + Latinoamérica (México, Colombia, Argentina, Chile, Perú, Venezuela)
Edad: 25-45
Idioma: Español

Intereses (OR):
- Emigración
- Expatriados
- Suiza
- Trabajar en el extranjero
- Vivir en Europa
- LinkedIn (profesionales)

Comportamientos:
- Viajeros frecuentes
- Compradores online
```

### Audiencia Secundaria (Lookalike)
```
Lookalike 1% de:
- Visitantes web (pixel)
- Suscriptores newsletter actuales
- Seguidores Instagram
```

### Audiencia Retargeting
```
- Visitantes web últimos 30 días
- Engagement Instagram últimos 90 días
- Video viewers 50%+
```

---

## CREATIVOS

### Anuncio 1: Imagen estática

**Imagen:** Paisaje Suiza con texto overlay

```
TEXTO OVERLAY:
"¿Emigrar a Suiza en 2027?
Checklist GRATIS
47 trámites que debes hacer"
```

**Copy principal:**
```
¿Pensando en mudarte a Suiza?

Los primeros 14 días son críticos. El gobierno suizo te da 2 semanas para completar 47 trámites obligatorios.

Olvidar uno = multas de hasta 5.000 CHF.

📥 Descarga GRATIS la checklist completa:
✅ Todos los trámites en orden
✅ Plazos legales
✅ Links directos a cada oficina
✅ Tips de alguien que ya lo hizo

👇 Haz clic y empieza preparado
```

**Headline:** Checklist Emigrar a Suiza - GRATIS
**CTA:** Descargar

---

### Anuncio 2: Video/Reel

**Usar el Reel "5 Errores"** del contenido orgánico

**Copy:**
```
5 errores que cuestan +10.000 CHF a los españoles en Suiza 🇨🇭

El #3 es el que más duele...

📥 Evítalos todos con la checklist gratuita 👇
```

---

### Anuncio 3: Carrusel

**Usar el carrusel "5 Errores"** adaptado a formato ad

**Copy:**
```
Después de ayudar a +50 hispanohablantes a mudarse a Suiza...

Estos son los 5 errores más caros que veo (y cómo evitarlos).

📥 Descarga la checklist gratuita y empieza con buen pie 👇
```

---

## LANDING PAGE

**URL:** `hispanosensuiza.ch/recursos/checklist-emigrar`

**Elementos clave que ya tiene:**
- ✅ Formulario nombre + email
- ✅ Beneficios claros
- ✅ Descarga inmediata del PDF
- ✅ Auto-suscripción a newsletter

**Mejoras sugeridas:**
- Añadir "Usado por +100 hispanohablantes" (social proof)
- Añadir countdown falso "Oferta limitada"
- Añadir testimonios si los hay

---

## TRACKING

### Pixel de Meta
Verificar que esté instalado en:
- Landing page `/recursos/checklist-emigrar`
- Página de éxito (después de suscribirse)

### Eventos a trackear
```javascript
// En landing page
fbq('track', 'ViewContent', {
  content_name: 'Checklist Emigrar'
});

// Al enviar formulario
fbq('track', 'Lead', {
  content_name: 'Checklist Emigrar'
});
```

---

## ESTRUCTURA CAMPAÑA

```
📁 Campaña: "Captación Newsletter - Checklist"
├── Conjunto 1: España (Core)
│   ├── Anuncio: Imagen estática
│   ├── Anuncio: Video 5 errores
│   └── Anuncio: Carrusel
│
├── Conjunto 2: LATAM (Core)
│   ├── Anuncio: Imagen estática
│   └── Anuncio: Video 5 errores
│
└── Conjunto 3: Retargeting
    └── Anuncio: Imagen estática (diferente)
```

---

## PRESUPUESTO DISTRIBUCIÓN

| Conjunto | % Presupuesto | Motivo |
|----------|---------------|--------|
| España | 50% | Público principal, mayor poder adquisitivo |
| LATAM | 30% | Volumen, CPL más bajo |
| Retargeting | 20% | Alta conversión |

---

## CRONOGRAMA

### Semana 1 (Testeo)
- Día 1-3: Lanzar con 5€/día
- Día 4-7: Analizar resultados, pausar anuncios malos

### Semana 2+ (Escalar)
- Subir a 10€/día los anuncios ganadores
- Crear variaciones de los mejores
- Añadir audiencia Lookalike

---

## KPIs OBJETIVO

| Métrica | Objetivo |
|---------|----------|
| CPM (coste por 1000 impresiones) | <8€ |
| CTR (clic) | >1.5% |
| CPC (coste por clic) | <0.30€ |
| Conversión landing | >15% |
| **CPL (coste por lead)** | **<1.50€** |

---

## PASOS PARA LANZAR

1. **Verificar Pixel Meta** en la web
2. **Crear campaña** en Meta Ads Manager
3. **Subir creativos** (imagen + video + carrusel)
4. **Configurar audiencias** (3 conjuntos)
5. **Establecer presupuesto** (5€/día inicial)
6. **Lanzar y esperar 48h** antes de optimizar

---

## NOTAS IMPORTANTES

- **No tocar la campaña** en las primeras 48h (fase de aprendizaje)
- **Excluir suscriptores actuales** (subir lista Brevo a Meta)
- **Responder comentarios** en los anuncios
- **A/B test**: Probar diferentes copies y creativos

---

## ACCESO META ADS

La cuenta está configurada en:
- App ID: 1058794563829832 (hispanos)
- Negocio: oscar
- Página: Hispanos en Suiza (1264239076783291)

**Ver tokens en:** `~/agente-personal/.env` (META_PAGE_ACCESS_TOKEN)
