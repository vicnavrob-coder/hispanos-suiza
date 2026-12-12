# Traspaso al PC de Óscar (12-dic-2026)

Léelo al empezar en este ordenador. Lo escribió la sesión de Claude Code del PC de Víctor. El repo es **público**: aquí no hay claves ni datos privados.

## Cómo quiere Víctor que trabajes
- Respuestas cortas y concretas. Comprueba antes de afirmar, da cifras exactas y separa lo hecho de lo pendiente.
- No crees ni lances nada (agentes, scripts nuevos, tareas) que no haya pedido de forma explícita.
- Lo largo, en segundo plano. Nunca teclees sus contraseñas.
- Después de cada cambio: commit y push a `main` (Vercel despliega solo). Al empezar: `git pull`.
- No trabajéis a la vez en el mismo proyecto desde dos ordenadores.
- Todo cambio web se adapta y se comprueba en móvil.
- Objetivo: que la web y las RRSS ganen dinero. Piensa en SEO y conversión en cada cambio.
- Las altas y peticiones a terceros las hace Nexus; aquí solo se programa.
- RRSS: se publica por API, nunca con el navegador. FB/IG con `META_PAGE_ACCESS_TOKEN` de `.env.local` (no está en git: hay que traerlo con `vercel env pull` o pedírselo a Víctor). YouTube y TikTok: `D:/nexus_tools/credenciales/hispanos/` (si existe en este PC). No copies claves al repo ni al chat.
- No cambies el precio del revisor (49 CHF, `REVISOR_GRATIS=false`) sin que Víctor lo pida.
- Build en Windows: `$env:TURBOPACK="0"; npx next build` (`npm run build` no funciona en Windows).

## Hecho hace poco (10-12 dic)
- Lote de SEO y monetización (0f47bf4, 1f35199, a60873a).
- Repaso de móvil de 15 páginas y arreglos (09524ec): tablas de alquiler de ciudades, comparador de ciudades, coste de vida, pasos de /trabajo.
- Pagos comprobados en producción: plantilla 19 CHF, Starter Pack 67 CHF, premium, CV único/premium y revisor 49 CHF. Todos crean el checkout de Stripe. Stripe suma el IVA del 8,1 % al precio (67 → 72,43 CHF).
- **Primer caso de éxito del revisor de nóminas** (2d1ccc5): Víctor recuperó 1.500 CHF de su empresa tras un accidente laboral.
  - Artículo: `/blog/caso-real-recupere-1500-chf-baja-accidente-suiza`.
  - Aviso verde en `/herramientas/revisor-nominas` y mención en la tarjeta de la portada.
  - Publicado por API en Facebook e Instagram (11-dic). Imagen: `public/fotos/caso-revisor-1500.jpg`.
  - **No se publica el nombre de la empresa.**
- Después, otra sesión hizo cambios en el script de RRSS (27115e9, af85001, 731a8c3).

## Pendiente
1. **IVA — falta la respuesta de Víctor:** ¿precios con el IVA incluido (67/49/19 CHF finales, `tax_behavior: "inclusive"`) o mantener el IVA sumado al pagar? No cambies precios sin su respuesta.
2. **El repo de GitHub es público** y los zip de pago (`descargas/`) se pueden bajar gratis. Víctor tiene que ponerlo en privado: Settings → Change visibility.
3. Ofrecido y sin respuesta: un Reel/TikTok del caso de 1.500 CHF.
4. Antiguo:
   - Enriquecer `/trabajo/<profesion>`.
   - Lista de afiliados para Nexus (Wise, Yuh/neon, GetYourGuide/Booking, Babbel/Preply), a la espera del OK de Víctor.
   - Plan de tráfico en RRSS.
   - Meter las ciudades nuevas en el comparador.
   - Acortar 11 títulos largos.
5. Planes de cv-generator sin price ID (cv-single, cv-monthly, cv-yearly): la web no los usa, así que no se han tocado.
