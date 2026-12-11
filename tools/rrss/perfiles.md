# Perfiles de Hispanos en Suiza en redes (textos para poner)

Preparado el 11-dic-2026. Con los permisos actuales ninguna API deja cambiar los perfiles: hay que ponerlos a mano desde la app o la web de cada red (o que Nexus añada los permisos de abajo).
Criterio: tono de persona, sin frases de anuncio ni rayas largas, mismo nombre en todas («Hispanos en Suiza») y una sola web: hispanosensuiza.ch.

## Instagram (@hispanosensuiza)
- **Nombre** (sale en las búsquedas): `Hispanos en Suiza 🇨🇭` (ahora pone «hispanosensuiza.ch»)
- **Biografía** (112 de 150):
  ```
  Desde Suiza y en español: trabajo, pisos, seguro médico, impuestos y el día a día.
  Guías y calculadoras gratis 👇
  ```
- **Enlace**: https://hispanosensuiza.ch (ya está)
- **Categoría**: Sitio web de noticias y medios (o «Educación»)
- Historias destacadas sugeridas: Trabajo · Pisos · Seguros · Impuestos · Herramientas

## TikTok (@hispanosensuiza)
- **Nombre**: `Hispanos en Suiza` (ya está)
- **Biografía** (75 de 80):
  ```
  Vivir y trabajar en Suiza, en español 🇨🇭
  Guías gratis en hispanosensuiza.ch
  ```
  (Ahora pone «IG/FB/YT: hispanosensuiza», pero el YouTube es @hispanosensuizach.)
- El enlace clicable en el perfil lo da TikTok con 1.000 seguidores.

## Facebook (página «Hispanos en Suiza»)
- **Descripción breve / Introducción** (188 de 255), ahora está vacía:
  ```
  Información práctica en español para quien vive en Suiza o está pensando en venir: trabajo, vivienda, seguro médico, impuestos y permisos. Guías y calculadoras gratis en hispanosensuiza.ch
  ```
- **Sitio web**: solo `https://hispanosensuiza.ch`. Ahora el campo tiene cuatro direcciones juntas separadas por comas, y Facebook no lo trata como enlace.
- **Redes sociales** (apartado propio de la página): Instagram hispanosensuiza · TikTok hispanosensuiza · YouTube hispanosensuizach
- **Categorías**: quitar «Centro de información turística» (da a entender que es turismo). Dejar «Sitio web» y añadir «Medio de comunicación/noticias» o «Comunidad».
- **Ubicación**: Suiza (sin dirección).
- **Botón**: «Más información» → https://hispanosensuiza.ch

## YouTube (@hispanosensuizach)
- **Descripción del canal** (sustituir la actual, que suena a texto generado: «la guía real», «sin rodeos», la raya larga):
  ```
  Vídeos cortos en español para quien vive en Suiza o está pensando en venir.

  Trabajo, pisos, seguro médico, impuestos, permisos y el día a día: lo que nos habría gustado saber antes de llegar.

  Guías y calculadoras gratis: https://hispanosensuiza.ch
  Instagram: https://www.instagram.com/hispanosensuiza
  Facebook: https://www.facebook.com/61594988676964
  TikTok: https://www.tiktok.com/@hispanosensuiza

  Algunos vídeos se hacen con ayuda de inteligencia artificial.
  ```
- **País**: Suiza · **Idioma**: español
- **Palabras clave**: `Suiza, vivir en Suiza, trabajar en Suiza, emigrar a Suiza, españoles en Suiza, latinos en Suiza, Zúrich, Ginebra, Basilea, Lucerna`
- **Enlaces del canal** (Personalización → Información básica → Enlaces): Web hispanosensuiza.ch, Instagram, TikTok, Facebook.
- Hacer públicos los 9 vídeos privados (lista en el dashboard, sección «Publicar en redes»).

## Cuándo decir que es IA
- **En el perfil**: solo en YouTube (la línea final de la descripción). En las biografías cortas no hace falta.
- **En cada vídeo**, solo cuando la IA crea algo que parece real: personas, sitios o escenas que no existen, o una voz clonada de una persona real:
  - YouTube: casilla «Contenido alterado o sintético» al subir (por API: `containsSyntheticMedia`).
  - TikTok: etiqueta «Contenido generado por IA» (por API: `is_aigc`).
  - Instagram y Facebook: etiqueta «Información de IA».
- No hace falta etiquetar textos, subtítulos, montaje, voz en off genérica ni fotos y vídeos de archivo reales.

## Permisos que harían falta para hacerlo por API (para Nexus)
- **Facebook**: `pages_manage_metadata` en el token de la página (descripción, web, categorías, botón).
- **YouTube**: permiso `youtube` (o `youtube.force-ssl`) en el token de Hispanos (descripción, palabras clave, enlaces y **hacer públicos los vídeos privados**).
- **Instagram y TikTok**: sus APIs no permiten cambiar la biografía; siempre a mano.
