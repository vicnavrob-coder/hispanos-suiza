"""
Vista HTML del dashboard de HispanosEnSuiza (un único archivo autocontenido).
Gráficas en SVG propio (sin librerías externas), tema claro, menú lateral, adaptado a móvil.
"""
import html
import json
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta

ROJO = "#C8102E"
C = {"facebook": "#1877F2", "instagram": "#E1306C", "tiktok": "#111827", "youtube": "#FF0000", "web": "#C8102E", "google": "#34A853",
     "azul": "#2563EB", "verde": "#059669", "ambar": "#D97706", "morado": "#7C3AED", "gris": "#94A3B8"}
PAISES = {"Switzerland": "Suiza", "Spain": "España", "Colombia": "Colombia", "Mexico": "México", "Argentina": "Argentina",
          "Venezuela": "Venezuela", "Peru": "Perú", "Chile": "Chile", "Ecuador": "Ecuador", "United States": "EE. UU.",
          "Germany": "Alemania", "France": "Francia", "Italy": "Italia", "Bolivia": "Bolivia", "Dominican Republic": "R. Dominicana",
          "Uruguay": "Uruguay", "Portugal": "Portugal", "United Kingdom": "Reino Unido", "Cuba": "Cuba", "Paraguay": "Paraguay",
          "(not set)": "Sin datos", "Austria": "Austria", "Netherlands": "Países Bajos", "Brazil": "Brasil", "Honduras": "Honduras"}
CANALES = {"Direct": "Directo", "Organic Search": "Google (orgánico)", "Organic Social": "Redes sociales", "Referral": "Otras webs",
           "Paid Search": "Anuncios", "Email": "Email", "Unassigned": "Sin asignar", "Organic Video": "Vídeo", "Paid Social": "Redes (pago)"}


def arreglar(t):
    """Repara textos guardados con doble codificación (UTF-8 leído como Latin-1)."""
    t = str(t if t is not None else "")
    if "Ã" in t or "Â" in t:
        try:
            return t.encode("latin-1").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    return t


def e(t):
    return html.escape(arreglar(t))


def n(v, dec=0):
    if v is None:
        return "—"
    try:
        s = ("{:,.%df}" % dec).format(float(v))
    except (TypeError, ValueError):
        return e(v)
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def chf(v):
    return "CHF " + n(v, 2)


def pct(v, dec=1):
    return n((v or 0) * 100, dec) + " %"


def dt(s):
    if not s:
        return None
    try:
        d = datetime.fromisoformat(str(s).replace("Z", "+00:00").replace("+0000", "+00:00"))
        return d.astimezone().replace(tzinfo=None) if d.tzinfo else d
    except Exception:
        return None


def fecha(s, hora=True):
    d = dt(s)
    return d.strftime("%d/%m/%Y %H:%M" if hora else "%d/%m/%Y") if d else "—"


def hace(s):
    d = dt(s)
    if not d:
        return "—"
    m = (datetime.now() - d).total_seconds() / 60
    if m < 60:
        return "hace %d min" % max(1, m)
    if m < 1440:
        return "hace %d h" % (m / 60)
    return "hace %d días" % (m / 1440)


def variacion(actual, anterior, sufijo="vs periodo anterior"):
    if not anterior:
        return '<span class="var neutra">sin comparación</span>'
    p = (actual - anterior) / anterior * 100
    cls = "sube" if p > 0 else ("baja" if p < 0 else "neutra")
    return '<span class="var %s">%s%s %%</span> <span class="sub">%s</span>' % (cls, "▲ +" if p > 0 else ("▼ " if p < 0 else ""), n(p, 1), sufijo)


# ─── Componentes ─────────────────────────────────────────────────────────────

def kpi(titulo, valor, detalle="", color=ROJO, icono=""):
    return ('<div class="kpi" style="--c:%s"><div class="kpi-t">%s %s</div><div class="kpi-v">%s</div><div class="kpi-d">%s</div></div>'
            % (color, icono, titulo, valor, detalle))


def tarjeta(titulo, cuerpo, extra="", ancho=""):
    return '<section class="card %s"><div class="card-h"><h3>%s</h3>%s</div>%s</section>' % (ancho, titulo, extra, cuerpo)


def vacio(texto):
    return '<p class="vacio">%s</p>' % texto


def tabla(cabeceras, filas, alinear=None, id_=""):
    alinear = alinear or {}
    th = "".join('<th class="%s">%s</th>' % (alinear.get(i, ""), h) for i, h in enumerate(cabeceras))
    trs = "".join("<tr>%s</tr>" % "".join('<td class="%s">%s</td>' % (alinear.get(i, ""), c) for i, c in enumerate(f)) for f in filas)
    if not filas:
        trs = '<tr><td colspan="%d" class="vacio">Sin datos todavía</td></tr>' % len(cabeceras)
    return '<div class="tabla-w"><table %s><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>' % (('id="%s"' % id_) if id_ else "", th, trs)


def lista_barras(items, color=ROJO, formato=n, max_items=10):
    """items: [(etiqueta, valor)] → barras horizontales."""
    items = [i for i in items if i[1]][:max_items]
    if not items:
        return vacio("Sin datos todavía")
    mx = max(v for _, v in items) or 1
    out = ""
    for et, v in items:
        out += ('<div class="hb"><div class="hb-l"><span>%s</span><b>%s</b></div><div class="hb-t"><div style="width:%.1f%%;background:%s"></div></div></div>'
                % (et, formato(v), v / mx * 100, color))
    return out


def donut(partes, centro="", tam=150):
    """partes: [(etiqueta, valor, color)]"""
    total = sum(v for _, v, _ in partes) or 1
    r, cx, sw = 54, 75, 22
    circ = 2 * 3.14159 * r
    off, arcos, ley = 0, "", ""
    for et, v, col in partes:
        if not v:
            continue
        largo = v / total * circ
        arcos += ('<circle cx="%d" cy="%d" r="%d" fill="none" stroke="%s" stroke-width="%d" stroke-dasharray="%.2f %.2f" stroke-dashoffset="%.2f" transform="rotate(-90 %d %d)"><title>%s: %s (%s)</title></circle>'
                  % (cx, cx, r, col, sw, largo, circ - largo, -off, cx, cx, e(et), n(v), pct(v / total)))
        off += largo
        ley += '<div class="ley"><i style="background:%s"></i>%s <b>%s</b> <span class="sub">%s</span></div>' % (col, e(et), n(v), pct(v / total, 0))
    return ('<div class="donut"><svg viewBox="0 0 150 150" width="%d" height="%d">%s<text x="75" y="80" text-anchor="middle" class="donut-c">%s</text></svg><div>%s</div></div>'
            % (tam, tam, arcos, centro, ley))


def grafica_linea(series, etiquetas, alto=230, formato=n, area=True, max_etq=8, ancho=900, leyenda="media"):
    """series: [(nombre, [valores], color)] con el mismo número de puntos que etiquetas."""
    if not etiquetas or not series:
        return vacio("Sin datos todavía")
    W, H, ml, mr, mt, mb = ancho, alto, 46, 12, 12, 28
    mx = max(max(v or 0 for v in s[1]) for s in series) or 1
    paso_y = _paso(mx)
    tope = paso_y * (int(mx / paso_y) + 1)
    npts = len(etiquetas)
    x = lambda i: ml + (i * (W - ml - mr) / max(1, npts - 1))
    y = lambda v: mt + (H - mt - mb) * (1 - (v or 0) / tope)
    g = ""
    for k in range(0, int(tope / paso_y) + 1):
        vy = y(k * paso_y)
        g += '<line x1="%d" x2="%d" y1="%.1f" y2="%.1f" class="gl"/><text x="%d" y="%.1f" class="ax" text-anchor="end">%s</text>' % (ml, W - mr, vy, vy, ml - 6, vy + 4, formato(k * paso_y))
    cada = max(1, npts // max_etq)
    for i in range(0, npts, cada):
        g += '<text x="%.1f" y="%d" class="ax" text-anchor="middle">%s</text>' % (x(i), H - 8, e(etiquetas[i]))
    for nombre, vals, col in series:
        pts = " ".join("%.1f,%.1f" % (x(i), y(v)) for i, v in enumerate(vals))
        if area:
            g += '<polygon points="%.1f,%.1f %s %.1f,%.1f" fill="%s" opacity=".10"/>' % (x(0), y(0), pts, x(npts - 1), y(0), col)
        g += '<polyline points="%s" fill="none" stroke="%s" stroke-width="2.5" stroke-linejoin="round"/>' % (pts, col)
    # zonas para el tooltip (title)
    ancho = (W - ml - mr) / max(1, npts - 1)
    for i, et in enumerate(etiquetas):
        txt = et + " · " + " · ".join("%s: %s" % (s[0], formato(s[1][i])) for s in series)
        g += '<rect x="%.1f" y="%d" width="%.1f" height="%d" fill="transparent"><title>%s</title></rect>' % (x(i) - ancho / 2, mt, ancho, H - mt - mb, e(txt))
    def resumen(vals):
        vals = [v or 0 for v in vals]
        if leyenda == "suma":
            return formato(sum(vals)), "total del periodo"
        if leyenda == "ultimo":
            return formato(vals[-1]), "valor actual"
        return n(sum(vals) / len(vals), 1), "media por día"
    ley, nota = "", ""
    for sr in series:
        v, nota = resumen(sr[1])
        ley += '<div class="ley"><i style="background:%s"></i>%s <b>%s</b></div>' % (sr[2], e(sr[0]), v)
    return '<svg viewBox="0 0 %d %d" class="chart">%s</svg><div class="leyenda">%s <span class="sub">(%s)</span></div>' % (W, H, g, ley, nota)


def grafica_barras(valores, etiquetas, color=ROJO, alto=220, formato=n, max_etq=12, ancho=560):
    if not valores:
        return vacio("Sin datos todavía")
    W, H, ml, mt, mb = ancho, alto, 40, 14, 28
    mx = max(valores) or 1
    paso_y = _paso(mx)
    tope = paso_y * (int(mx / paso_y) + 1)
    nb = len(valores)
    bw = (W - ml - 10) / nb
    g = ""
    for k in range(0, int(tope / paso_y) + 1):
        vy = mt + (H - mt - mb) * (1 - k * paso_y / tope)
        g += '<line x1="%d" x2="%d" y1="%.1f" y2="%.1f" class="gl"/><text x="%d" y="%.1f" class="ax" text-anchor="end">%s</text>' % (ml, W - 10, vy, vy, ml - 6, vy + 4, formato(k * paso_y))
    cada = max(1, nb // max_etq)
    for i, v in enumerate(valores):
        h = (H - mt - mb) * (v or 0) / tope
        bx = ml + i * bw + bw * 0.15
        g += '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="3" fill="%s"><title>%s: %s</title></rect>' % (bx, H - mb - h, bw * 0.7, max(h, 0), color if v else "#E2E8F0", e(etiquetas[i]), formato(v))
        if i % cada == 0:
            g += '<text x="%.1f" y="%d" class="ax" text-anchor="middle">%s</text>' % (bx + bw * 0.35, H - 8, e(etiquetas[i]))
    return '<svg viewBox="0 0 %d %d" class="chart">%s</svg>' % (W, H, g)


def sparkline(vals, color=ROJO):
    if not vals or len(vals) < 2:
        return ""
    mx, mn = max(vals), min(vals)
    rg = (mx - mn) or 1
    pts = " ".join("%.1f,%.1f" % (i * 100 / (len(vals) - 1), 28 - (v - mn) / rg * 26) for i, v in enumerate(vals))
    return '<svg viewBox="0 0 100 30" class="spark" preserveAspectRatio="none"><polyline points="%s" fill="none" stroke="%s" stroke-width="2"/></svg>' % (pts, color)


def embudo(pasos):
    """pasos: [(etiqueta, valor, color)]"""
    mx = max(v for _, v, _ in pasos) or 1
    out, prev = "", None
    for et, v, col in pasos:
        conv = ('<span class="sub">%s del paso anterior</span>' % pct(v / prev)) if prev else ""
        out += ('<div class="emb"><div class="emb-b" style="width:%.1f%%;background:%s"><b>%s</b></div><div class="emb-l">%s %s</div></div>'
                % (max(v / mx * 100, 8), col, n(v), et, conv))
        prev = v or None
    return out


def _paso(mx):
    for p in (1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000):
        if mx / p <= 5:
            return p
    return 100000


def _serie_dias(fechas, dias=90):
    """Cuenta por día (últimos `dias`) a partir de fechas ISO."""
    hoy = datetime.now().date()
    claves = [(hoy - timedelta(days=i)) for i in range(dias - 1, -1, -1)]
    c = Counter((dt(f).date() if dt(f) else None) for f in fechas)
    return [d.strftime("%d/%m") for d in claves], [c.get(d, 0) for d in claves]


def _semanas(items, clave_fecha, valor=lambda x: 1, semanas=12):
    hoy = datetime.now()
    lunes = (hoy - timedelta(days=hoy.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    etq, vals = [], []
    for i in range(semanas - 1, -1, -1):
        ini = lunes - timedelta(weeks=i)
        fin = ini + timedelta(days=7)
        etq.append(ini.strftime("%d/%m"))
        vals.append(sum(valor(x) for x in items if dt(x.get(clave_fecha)) and ini <= dt(x.get(clave_fecha)) < fin))
    return etq, vals


# ─── Secciones ───────────────────────────────────────────────────────────────

def alertas(d):
    out = []
    for fuente, err in (d.get("errores") or {}).items():
        out.append(("error", "No se han podido leer los datos de <b>%s</b>: %s" % (e(fuente), e(err))))
    sa = d.get("salud") or {}
    for c in sa.get("comprobaciones", []):
        if not c["ok"]:
            out.append(("error", "La web falla en <b>%s</b> (%s): respuesta %s." % (e(c["nombre"]), e(c["ruta"]), c["codigo"])))
    rr = d.get("rrss") or {}
    tt = rr.get("tiktok") or {}
    if tt.get("ok") and not tt.get("videos"):
        api_tt = tt.get("api") or {}
        out.append(("aviso", "<b>TikTok @hispanosensuiza</b> todavía no tiene vídeos (%s seguidor%s). %s%s" % (n(tt.get("seguidores")), "" if tt.get("seguidores") == 1 else "es",
                    ("La API ya está conectada; la app está %s: cuando la aprueben se suben los vídeos que tienen las demás redes." % e(api_tt.get("produccion"))) if api_tt.get("conectada") else "Falta conectar la API de TikTok.",
                    "" if "hispanosensuiza.ch" in (tt.get("bio") or "").lower() else " Falta poner hispanosensuiza.ch en la biografía.")))
    elif not tt.get("ok") and rr:
        out.append(("error", "No se ha podido leer el perfil de <b>TikTok</b>: %s" % e(tt.get("error"))))
    yt = rr.get("youtube") or {}
    if yt.get("ok") and not yt.get("num_videos"):
        out.append(("aviso", "<b>YouTube @hispanosensuizach</b> está vacío: 0 vídeos%s. Los reels de Instagram se pueden subir como Shorts." % (" y sin descripción" if not yt.get("descripcion") else "")))
    elif yt.get("privados"):
        out.append(("aviso", "<b>YouTube</b>: %s de %s vídeos están en <b>privado</b> sin fecha de publicación y nadie los ve. Hay que hacerlos públicos en YouTube Studio (lista en «Publicar en redes»)." % (n(yt["privados"]), n(yt["num_videos"]))))
    if yt.get("programados"):
        prox_ = min((v["programado"] for v in yt.get("videos", []) if v.get("programado") and v.get("privacidad") != "public"), default=None)
        out.append(("info", "<b>YouTube</b>: %s vídeos programados; el próximo sale el %s." % (n(yt["programados"]), fecha(prox_))))
    if yt.get("ok") and not yt.get("descripcion"):
        out.append(("info", "El canal de <b>YouTube</b> no tiene descripción: añadir una con el enlace a hispanosensuiza.ch."))
    ig_ = d.get("igualar") or {}
    if ig_.get("faltan"):
        f_ = ig_["faltan"]
        pend = ", ".join("%s %s" % (k.capitalize(), n(v)) for k, v in f_.items() if v)
        if pend:
            out.append(("info", "Vídeos que faltan para que las 4 redes tengan lo mismo: %s. Se suben con <code>python tools/rrss/igualar.py</code> (YouTube permite unos 6 al día)." % pend))
    if (d.get("salud") or {}).get("repo_publico"):
        out.append(("error", "El repositorio de GitHub <b>vicnavrob-coder/hispanos-suiza es público</b>: cualquiera puede descargar gratis los productos de pago (plantilla y Swiss Starter Pack). Hay que hacerlo privado en GitHub → Settings → Change visibility."))
    if rr and not ((rr.get("instagram") or {}).get("permiso_vistas") or (rr.get("facebook") or {}).get("permiso_vistas")):
        out.append(("info", "Las <b>visualizaciones y el alcance</b> de publicaciones y vídeos no se pueden leer: al token de Meta le faltan los permisos <code>instagram_manage_insights</code> y <code>read_insights</code>."))
    bd = d.get("bd") or {}
    sync = dt(bd.get("ultima_sync_redes"))
    if sync and (datetime.now() - sync).total_seconds() > 26 * 3600:
        out.append(("aviso", "Los comentarios de redes no se sincronizan desde %s." % hace(bd.get("ultima_sync_redes"))))
    limite = datetime.now() - timedelta(days=7)
    for h in bd.get("historias", []):
        if dt(h.get("createdAt")) and dt(h.get("createdAt")) >= limite:
            sp = h.get("socialPosts") or {}
            if not sp.get("facebook") or not sp.get("instagram"):
                out.append(("aviso", "La historia «%s» aún no está en %s (se publica sola en la próxima revisión)." % (e(h.get("titulo")), " ni ".join(r for r in ("Facebook", "Instagram") if not sp.get(r.lower())))))
    br = d.get("brevo") or {}
    sync = _sync_newsletter(d)
    if sync and sync["solo_brevo"]:
        out.append(("aviso", "Newsletter: <b>%s</b> personas están en Brevo pero no en la lista de la web (no reciben la newsletter de los jueves). Se copian solas cuando esté la variable <code>BREVO_API_KEY</code> en Vercel." % n(sync["solo_brevo"])))
    if sync and sync["solo_web"]:
        out.append(("info", "Newsletter: <b>%s</b> suscriptores de la web todavía no están en Brevo." % n(sync["solo_web"])))
    st = d.get("stripe") or {}
    if st is not None and d.get("stripe") is not None and not st.get("pagos"):
        out.append(("info", "Stripe no registra <b>ningún pago en los últimos 90 días</b>."))
    if not out:
        out.append(("ok", "Todo en orden: no hay nada urgente que atender."))
    iconos = {"error": "⛔", "aviso": "⚠️", "info": "ℹ️", "ok": "✅"}
    return "".join('<div class="alerta %s"><span>%s</span><div>%s</div></div>' % (t, iconos[t], txt) for t, txt in out), sum(1 for t, _ in out if t in ("error", "aviso"))


def _sync_newsletter(d):
    bd, br = d.get("bd") or {}, d.get("brevo") or {}
    if not bd or not br or "correos" not in br:
        return None
    prueba = lambda c: bool(re.search(r"@(example\.(com|org|net)|test\.invalid|test\.com)$", c) or re.match(r"^(test|prueba)[-_.@+]", c) or c.startswith("brevo-test"))
    web = {(x.get("email") or "").lower() for x in bd.get("suscriptores", []) if not x.get("blacklisted")}
    web = {c for c in web if c and not prueba(c)}
    brevo = {c for c in br.get("correos", []) if not prueba(c)}
    return {"web": len(web), "brevo": len(brevo), "en_ambas": len(web & brevo), "solo_web": len(web - brevo), "solo_brevo": len(brevo - web)}


def sec_resumen(d):
    w, g, bd, br, rr, st = d.get("web") or {}, d.get("google") or {}, d.get("bd") or {}, d.get("brevo") or {}, d.get("rrss") or {}, d.get("stripe") or {}
    seg = sum((rr.get(r) or {}).get("seguidores", 0) for r in ("facebook", "instagram", "tiktok")) + ((rr.get("youtube") or {}).get("suscriptores") or 0)
    usuarios = bd.get("usuarios", [])
    reg30 = sum(1 for u in usuarios if dt(u.get("createdAt")) and dt(u.get("createdAt")) >= datetime.now() - timedelta(days=30))
    ingresos90 = sum(p["importe"] for p in st.get("pagos", []))
    revisor = bd.get("revisor", [])
    cv_uso = ((bd.get("uso_herramientas") or {}).get("generador-cv") or {}).get("eventos", {})
    cv_gen = sum(v for k, v in cv_uso.items() if k.startswith("generado"))
    diario = w.get("diario", [])
    al, n_al = alertas(d)

    kpis = "".join([
        kpi("Visitantes (28 días)", n(w.get("usuarios_28")), variacion(w.get("usuarios_28", 0), w.get("usuarios_28_prev", 0)) + sparkline([x["activeUsers"] for x in diario[-28:]]), C["web"], "👀"),
        kpi("Visitantes totales", n(w.get("usuarios_total")), "desde el lanzamiento (01/10/2026)", C["azul"], "🌍"),
        kpi("Usuarios registrados", n(len(usuarios)), "+%s en 30 días" % n(reg30), C["verde"], "👤"),
        kpi("Suscriptores newsletter", n(br.get("total")), "%s en la base de datos de la web" % n(len(bd.get("suscriptores", []))), C["morado"], "✉️"),
        kpi("Seguidores en redes", n(seg), "FB %s · IG %s · TikTok %s · YouTube %s" % (tuple(n((rr.get(r) or {}).get("seguidores", 0)) for r in ("facebook", "instagram", "tiktok")) + (n((rr.get("youtube") or {}).get("suscriptores") or 0),)), C["facebook"], "📱"),
        kpi("Clics desde Google", n(g.get("clics")), variacion(g.get("clics", 0), g.get("clics_prev", 0)), C["google"], "🔍"),
        kpi("Ingresos (90 días)", chf(ingresos90), "MRR %s · %s suscripciones" % (chf(st.get("mrr", 0)), n(st.get("suscripciones", 0))), C["ambar"], "💰"),
        kpi("Uso de herramientas", n(len(revisor) + cv_gen), "%s revisiones de nómina · %s CV generados" % (n(len(revisor)), n(cv_gen)), C["morado"], "🧰"),
    ])
    etq = [datetime.strptime(x["date"], "%Y%m%d").strftime("%d/%m") for x in diario]
    graf = grafica_linea([("Visitantes", [x["activeUsers"] for x in diario], C["web"]), ("Nuevos", [x["newUsers"] for x in diario], C["azul"])], etq)
    emb = embudo([
        ("Visitantes de la web (total)", w.get("usuarios_total", 0), C["web"]),
        ("Usuarios registrados", len(usuarios), C["verde"]),
        ("Usaron una herramienta (revisor o CV)", len(revisor) + cv_gen, C["morado"]),
        ("Clientes de pago (90 días)", len(st.get("pagos", [])), C["ambar"]),
    ])
    return ('<div class="kpis">%s</div>' % kpis
            + '<div class="grid g2">%s%s</div>' % (tarjeta("📈 Visitantes de la web · 90 días", graf, ancho="span2"), "")
            + '<div class="grid g2">%s%s</div>' % (tarjeta("🎯 Embudo del proyecto", emb), tarjeta("🔔 Qué hay que atender (%d)" % n_al, al)))


def sec_web(d):
    w = d.get("web")
    if not w:
        return vacio("No hay datos de Google Analytics: %s" % e((d.get("errores") or {}).get("web") or (d.get("errores") or {}).get("google")))
    diario = w.get("diario", [])
    etq = [datetime.strptime(x["date"], "%Y%m%d").strftime("%d/%m") for x in diario]
    kpis = "".join([
        kpi("Visitantes (28 días)", n(w["usuarios_28"]), variacion(w["usuarios_28"], w["usuarios_28_prev"]), C["web"]),
        kpi("Visitantes (7 días)", n(w["usuarios_7"]), variacion(w["usuarios_7"], w["usuarios_7_prev"], "vs semana anterior"), C["azul"]),
        kpi("Sesiones (28 días)", n(w["sesiones_28"]), variacion(w["sesiones_28"], w["sesiones_28_prev"]), C["morado"]),
        kpi("Páginas vistas (28 días)", n(w["vistas_28"]), variacion(w["vistas_28"], w["vistas_28_prev"]), C["verde"]),
        kpi("Interacción", pct(w.get("engagement")), "rebote %s · %s min por sesión" % (pct(w.get("rebote")), n((w.get("duracion") or 0) / 60, 1)), C["ambar"]),
        kpi("Ahora mismo", n(w.get("tiempo_real")), "personas en la web", C["verde"]),
    ])
    nvr = {x["newVsReturning"]: x["activeUsers"] for x in w.get("nuevos_vs_recurrentes", [])}
    disp = [(x["deviceCategory"], x["activeUsers"]) for x in w.get("dispositivos", [])]
    nombres_disp = {"mobile": "Móvil", "desktop": "Ordenador", "tablet": "Tablet"}
    cols = [C["web"], C["azul"], C["ambar"], C["gris"]]
    paginas = [[('<a href="https://hispanosensuiza.ch%s" target="_blank">%s</a>' % (e(p["pagePath"]), e(p["pagePath"][:70]))), n(p["screenPageViews"]), n(p["activeUsers"]), n((p.get("averageSessionDuration") or 0) / 60, 1) + " min"] for p in w.get("paginas", [])]
    eventos = [(e(x["eventName"]), x["eventCount"]) for x in w.get("eventos", []) if x["eventName"] not in ("page_view", "session_start", "first_visit", "user_engagement", "scroll")]
    return ('<div class="kpis">%s</div>' % kpis
            + tarjeta("📈 Visitas diarias · 90 días", grafica_linea([("Visitantes", [x["activeUsers"] for x in diario], C["web"]), ("Sesiones", [x["sessions"] for x in diario], C["morado"]), ("Páginas vistas", [x["screenPageViews"] for x in diario], C["gris"])], etq, alto=260))
            + '<div class="grid g3">%s%s%s</div>' % (
                tarjeta("🚪 De dónde vienen", lista_barras([(CANALES.get(x["sessionDefaultChannelGroup"], x["sessionDefaultChannelGroup"]), x["sessions"]) for x in w.get("fuentes", [])], C["web"])),
                tarjeta("🌍 Países", lista_barras([(PAISES.get(x["country"], x["country"]), x["activeUsers"]) for x in w.get("paises", [])], C["azul"])),
                tarjeta("📱 Dispositivos y fidelidad", donut([(nombres_disp.get(k, k), v, cols[i % 4]) for i, (k, v) in enumerate(disp)], "28 días")
                        + "<hr>" + donut([("Nuevos", nvr.get("new", 0), C["azul"]), ("Recurrentes", nvr.get("returning", 0), C["verde"])], "visitantes")))
            + '<div class="grid g3">%s%s%s</div>' % (
                tarjeta("🔗 Webs y redes que envían visitas", lista_barras([(x["sessionSource"], x["sessions"]) for x in w.get("referentes", [])], C["morado"])),
                tarjeta("🏙️ Ciudades", lista_barras([(x["city"] if x["city"] != "(not set)" else "Sin datos", x["activeUsers"]) for x in w.get("ciudades", [])], C["verde"])),
                tarjeta("⚡ Acciones en la web (eventos)", lista_barras(eventos, C["ambar"])))
            + tarjeta("📄 Páginas más vistas · 28 días", tabla(["Página", "Vistas", "Visitantes", "Tiempo medio"], paginas, {1: "num", 2: "num", 3: "num"})))


def sec_google(d):
    g = d.get("google")
    if not g:
        return vacio("No hay datos de Search Console.")
    diario = g.get("diario", [])
    etq = [datetime.strptime(r["keys"][0], "%Y-%m-%d").strftime("%d/%m") for r in diario]
    kpis = "".join([
        kpi("Clics desde Google (28 días)", n(g["clics"]), variacion(g["clics"], g["clics_prev"]), C["google"]),
        kpi("Impresiones", n(g["impresiones"]), variacion(g["impresiones"], g["impresiones_prev"]), C["azul"]),
        kpi("CTR medio", pct(g["ctr"], 2), "clics / impresiones", C["ambar"]),
        kpi("Posición media", n(g["posicion"], 1), "en los resultados de Google", C["morado"]),
    ])
    cons = [[e(r["keys"][0]), n(r["clicks"]), n(r["impressions"]), pct(r["ctr"]), n(r["position"], 1)] for r in g.get("consultas", [])]
    pags = [['<a href="%s" target="_blank">%s</a>' % (e(r["keys"][0]), e(r["keys"][0].replace("https://hispanosensuiza.ch", "")[:70] or "/")), n(r["clicks"]), n(r["impressions"]), pct(r["ctr"]), n(r["position"], 1)] for r in g.get("paginas", [])]
    return ('<div class="kpis">%s</div>' % kpis
            + tarjeta("📈 Clics e impresiones diarios · 90 días", grafica_linea([("Clics", [r["clicks"] for r in diario], C["google"])], etq, leyenda="suma")
                      + grafica_linea([("Impresiones", [r["impressions"] for r in diario], C["azul"])], etq, alto=170, leyenda="suma"))
            + '<div class="grid g2">%s%s</div>' % (
                tarjeta("🔎 Qué buscan en Google para llegar", tabla(["Búsqueda", "Clics", "Impresiones", "CTR", "Posición"], cons, {1: "num", 2: "num", 3: "num", 4: "num"})),
                tarjeta("📄 Páginas que más salen en Google", tabla(["Página", "Clics", "Impresiones", "CTR", "Posición"], pags, {1: "num", 2: "num", 3: "num", 4: "num"}))))


def sec_usuarios(d):
    bd, br = d.get("bd") or {}, d.get("brevo") or {}
    us, subs = bd.get("usuarios", []), bd.get("suscriptores", [])
    ahora = datetime.now()
    activos7 = sum(1 for u in us if dt(u.get("lastLoginAt")) and dt(u.get("lastLoginAt")) >= ahora - timedelta(days=7))
    activos30 = sum(1 for u in us if dt(u.get("lastLoginAt") or u.get("createdAt")) and dt(u.get("lastLoginAt") or u.get("createdAt")) >= ahora - timedelta(days=30))
    nuevos7 = sum(1 for u in us if dt(u.get("createdAt")) and dt(u.get("createdAt")) >= ahora - timedelta(days=7))
    nuevos30 = sum(1 for u in us if dt(u.get("createdAt")) and dt(u.get("createdAt")) >= ahora - timedelta(days=30))
    visitantes = (d.get("web") or {}).get("usuarios_total") or 0
    kpis = "".join([
        kpi("Usuarios registrados", n(len(us)), "%s de cada 100 visitantes se registran" % n(len(us) / visitantes * 100, 1) if visitantes else "", C["verde"], "👤"),
        kpi("Nuevos registros", n(nuevos7), "en 7 días · %s en 30 días" % n(nuevos30), C["azul"], "🆕"),
        kpi("Activos", n(activos7), "entraron en 7 días · %s en 30 días" % n(activos30), C["morado"], "🔥"),
        kpi("Suscriptores (web)", n(len(subs)), "%s bloqueados" % n(sum(1 for s in subs if s.get("blacklisted"))), C["ambar"], "📬"),
        kpi("Contactos en Brevo", n(br.get("total")), "%s bajas/bloqueados" % n(br.get("bloqueados")), C["web"], "✉️"),
    ])
    etq, vals = _serie_dias([u.get("createdAt") for u in us], 90)
    acum, base = [], len(us) - sum(vals)
    for v in vals:
        base += v
        acum.append(base)
    etq_s, vals_s = _serie_dias([s.get("createdAt") for s in subs], 90)
    prov = Counter(u.get("provider") or "email" for u in us)
    accesos = [u.get("loginCount") or 1 for u in us]
    frecuencia = [("Solo se registraron (1 acceso)", sum(1 for a in accesos if a == 1)), ("2 o 3 accesos", sum(1 for a in accesos if 2 <= a <= 3)), ("4 a 9 accesos", sum(1 for a in accesos if 4 <= a <= 9)), ("10 o más accesos", sum(1 for a in accesos if a >= 10))]
    fuentes = Counter((s.get("source") or "otra").split("-")[0] for s in subs)
    pasos = Counter(int(s.get("welcomeStep") or 0) for s in subs if not s.get("blacklisted"))
    nombres_pasos = {0: "Sin empezar", 1: "1 · Bienvenida", 2: "2 · Coste de vida", 3: "3 · Herramientas", 4: "4 · Ciudades", 5: "5 · Impuestos (fin)"}
    ult = sorted(us, key=lambda u: u.get("createdAt") or "", reverse=True)[:20]
    filas = [[fecha(u.get("createdAt")), e(u.get("nombre")), e(u.get("email")), "Google" if u.get("provider") == "google" else "Email", e(u.get("pais") or "—"), n(u.get("loginCount") or 1), hace(u.get("lastLoginAt") or u.get("createdAt"))] for u in ult]
    camp = [[fecha(c.get("fecha")), e(c.get("nombre")), n(c.get("enviados")), "%s (%s)" % (n(c.get("aperturas")), pct((c.get("aperturas") or 0) / c["enviados"]) if c.get("enviados") else "—"), n(c.get("clics"))] for c in br.get("campanas", [])]
    return ('<div class="kpis">%s</div>' % kpis
            + '<div class="grid g2">%s%s</div>' % (
                tarjeta("📈 Usuarios registrados (acumulado) · 90 días", grafica_linea([("Registrados", acum, C["verde"])], etq, ancho=560, leyenda="ultimo")),
                tarjeta("🆕 Registros y suscripciones por día · 90 días", grafica_linea([("Registros", vals, C["verde"]), ("Suscripciones", vals_s, C["ambar"])], etq, area=False, ancho=560, leyenda="suma")))
            + '<div class="grid g3">%s%s%s</div>' % (
                tarjeta("🔐 Cómo se registran", donut([("Google", prov.get("google", 0), C["azul"]), ("Email", prov.get("email", 0), C["verde"])], "%s cuentas" % n(len(us)))),
                tarjeta("🔁 Cuántas veces vuelven a entrar", lista_barras(frecuencia, C["azul"]) + '<p class="sub">Accesos totales: %s · media %s por usuario</p>' % (n(sum(u.get("loginCount") or 1 for u in us)), n(sum(u.get("loginCount") or 1 for u in us) / len(us), 1) if us else "—")),
                tarjeta("📬 Secuencia de bienvenida (emails)", lista_barras([(nombres_pasos.get(k, str(k)), pasos.get(k, 0)) for k in range(0, 6)], C["morado"]) + '<p class="sub">Origen de los suscriptores: %s</p>' % ", ".join("%s %s" % (e(k), n(v)) for k, v in fuentes.most_common(6))))
            + tarjeta("👤 Últimos registrados", tabla(["Fecha", "Nombre", "Email", "Método", "País", "Accesos", "Último acceso"], filas, {5: "num"}))
            + (tarjeta("🔄 Newsletter: lista de la web y Brevo", (lambda sy: lista_barras([("En las dos listas", sy["en_ambas"]), ("Solo en la web (falta en Brevo)", sy["solo_web"]), ("Solo en Brevo (no reciben la de los jueves)", sy["solo_brevo"])], C["ambar"])
                       + '<p class="sub">Sin contar direcciones de prueba. Las altas nuevas se copian solas a Brevo; cada día a las 10:00 se igualan las dos listas, siempre que la variable <code>BREVO_API_KEY</code> esté en Vercel.</p>')(_sync_newsletter(d))) if _sync_newsletter(d) else "")
            + tarjeta("📧 Campañas de email enviadas (Brevo)", tabla(["Fecha", "Campaña", "Enviados", "Aperturas", "Clics"], camp, {2: "num", 3: "num", 4: "num"})))


DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
EXPLICACIONES = {
    "facebook": [
        ("Seguidores", "personas que siguen la página y ven sus publicaciones en su muro."),
        ("Reacciones", "«Me gusta», «Me encanta», «Me divierte»… en cada publicación."),
        ("Comentarios", "respuestas escritas: es la interacción que más valora Facebook."),
        ("Compartidos", "veces que alguien publicó tu contenido en su muro o lo envió: es lo que más alcance da."),
        ("Interacciones", "reacciones + comentarios + compartidos."),
        ("Tasa de interacción", "interacciones medias por publicación ÷ seguidores. En Facebook, más de un 1 % ya es bueno y más de un 3 % es muy bueno."),
    ],
    "instagram": [
        ("Seguidores", "cuentas que siguen @hispanosensuiza."),
        ("Me gusta", "corazones en cada publicación."),
        ("Comentarios", "respuestas escritas: Instagram muestra más lo que genera conversación."),
        ("Reels", "vídeos cortos verticales: es el formato que Instagram más enseña a gente que aún no te sigue."),
        ("Interacciones", "me gusta + comentarios (los compartidos y guardados necesitan el permiso de estadísticas de Meta)."),
        ("Tasa de interacción", "interacciones medias por publicación ÷ seguidores. En Instagram, más de un 3 % es buena señal."),
    ],
}


def _inter(p):
    return (p.get("reacciones") or 0) + (p.get("comentarios") or 0) + (p.get("compartidos") or 0)


def _media(vals):
    vals = list(vals)
    return sum(vals) / len(vals) if vals else 0


def _conclusiones(red, posts, seguidores):
    """Frases en lenguaje claro sacadas de los datos."""
    out = []
    if len(posts) < 4:
        return ["Todavía hay pocas publicaciones para sacar conclusiones."]
    por_tipo = defaultdict(list)
    for p in posts:
        por_tipo[p.get("tipo") or "post"].append(_inter(p))
    medias = {t: _media(v) for t, v in por_tipo.items() if len(v) >= 2}
    if len(medias) >= 2:
        orden_t = sorted(medias, key=medias.get, reverse=True)
        mejor, peor = orden_t[0], orden_t[1]  # se compara con el segundo mejor, no con el peor
        if medias[peor] > 0 and medias[mejor] / medias[peor] >= 1.5:
            out.append("Los <b>%s</b> funcionan mejor: tienen de media <b>%s veces más interacción</b> que el siguiente formato, %s (%s frente a %s por publicación)." % (
                e(mejor + "s" if not mejor.endswith("s") else mejor), n(medias[mejor] / medias[peor], 1), e(peor + "s" if not peor.endswith("s") else peor), n(medias[mejor], 1), n(medias[peor], 1)))
        else:
            out.append("El tipo de publicación con más interacción media es <b>%s</b> (%s por publicación)." % (e(mejor), n(medias[mejor], 1)))
    por_dia = defaultdict(list)
    por_hora = defaultdict(list)
    for p in posts:
        d = dt(p["fecha"])
        if d:
            por_dia[d.weekday()].append(_inter(p))
            por_hora[d.hour].append(_inter(p))
    dias_ok = {k: _media(v) for k, v in por_dia.items() if len(v) >= 2}
    if dias_ok:
        md = max(dias_ok, key=dias_ok.get)
        out.append("El día con más interacción es el <b>%s</b> (%s de media por publicación)." % (DIAS_SEMANA[md].lower(), n(dias_ok[md], 1)))
    horas_ok = {k: _media(v) for k, v in por_hora.items() if len(v) >= 2}
    if horas_ok:
        mh = max(horas_ok, key=horas_ok.get)
        out.append("La mejor franja horaria es sobre las <b>%02d:00</b>." % mh)
    p30 = [p for p in posts if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30)]
    if p30 and seguidores:
        tasa = _media(_inter(p) for p in p30) / seguidores * 100
        ref = 1 if red == "facebook" else 3
        out.append("Tasa de interacción de los últimos 30 días: <b>%s %%</b> (%s; referencia: %s %%)." % (n(tasa, 2), "por encima de lo habitual" if tasa >= ref else "por debajo de lo habitual", ref))
    sin_coment = sum(1 for p in p30 if not p.get("comentarios"))
    if p30 and sin_coment / len(p30) > 0.7:
        out.append("El %s de las publicaciones del mes no tiene comentarios: terminar con una pregunta ayuda a abrir conversación." % pct(sin_coment / len(p30), 0))
    return out


def _explicaciones(red):
    filas = EXPLICACIONES.get(red, [])
    return '<div class="explica"><b>¿Qué significa cada dato?</b><ul>%s</ul></div>' % "".join("<li><b>%s</b>: %s</li>" % (a, b) for a, b in filas)


def _suma(serie, desde, hasta=None):
    return sum(v for f, v in serie if f >= desde and (hasta is None or f < hasta))


def _bloque_alcance(red, datos):
    """Alcance, vistas y seguidores nuevos de la cuenta (estadísticas oficiales de Meta)."""
    col = C[red]
    cta = datos.get("cuenta") or {}
    if red == "instagram" and not cta:
        return tarjeta("📊 Alcance y vistas de Instagram", vacio("Falta el permiso <b>instagram_manage_insights</b> en el token de Meta. En cuanto esté, aquí saldrán vistas, alcance, visitas al perfil, clics a la web y guardados, por cuenta y por publicación."))
    if red == "facebook":
        se = cta.get("series") or {}
        if not se:
            return ""
        hoy = datetime.now()
        d28, d56 = (hoy - timedelta(days=28)).strftime("%Y-%m-%d"), (hoy - timedelta(days=56)).strftime("%Y-%m-%d")
        t = lambda m: _suma(se.get(m, []), d28)
        a = lambda m: _suma(se.get(m, []), d56, d28)
        kp = "".join([
            kpi("Vistas (28 días)", n(t("page_media_view")), variacion(t("page_media_view"), a("page_media_view"), "vs 28 días anteriores"), col),
            kpi("Alcance diario medio", n(t("page_total_media_view_unique") / 28), "personas distintas que ven la página cada día", col),
            kpi("Reproducciones de vídeo (28 días)", n(t("page_video_views")), variacion(t("page_video_views"), a("page_video_views"), "vs 28 días anteriores"), col),
            kpi("Nuevos seguidores (28 días)", n(t("page_daily_follows_unique")), "%s visitas a la página · %s interacciones" % (n(t("page_views_total")), n(t("page_post_engagements"))), col),
        ])
        dias = [f for f, _ in se.get("page_media_view", []) if f >= d28]
        val = lambda m: dict(se.get(m, []))
        vm, va, vf = val("page_media_view"), val("page_total_media_view_unique"), val("page_daily_follows_unique")
        etq = [f[8:10] + "/" + f[5:7] for f in dias]
        return ('<div class="kpis k4">%s</div>' % kp
                + '<div class="grid g2">%s%s</div>' % (
                    tarjeta("👀 Vistas y alcance por día · 28 días", grafica_linea([("Vistas", [vm.get(f, 0) for f in dias], col), ("Alcance", [va.get(f, 0) for f in dias], C["gris"])], etq, alto=220, ancho=560, leyenda="suma")),
                    tarjeta("➕ Nuevos seguidores por día · 28 días", grafica_barras([vf.get(f, 0) for f in dias], etq, col))))
    # Instagram con permiso
    ac, an = cta.get("actual") or {}, cta.get("anterior") or {}
    v = lambda m: n(ac.get(m)) if ac.get(m) is not None else "—"
    kp = "".join([
        kpi("Vistas (28 días)", v("views"), variacion(ac.get("views") or 0, an.get("views") or 0, "vs 28 días anteriores"), col),
        kpi("Cuentas alcanzadas (28 días)", v("reach"), variacion(ac.get("reach") or 0, an.get("reach") or 0, "vs 28 días anteriores"), col),
        kpi("Visitas al perfil (28 días)", v("profile_views"), "%s clics al enlace de la web" % v("website_clicks"), col),
        kpi("Cuentas que interactúan", v("accounts_engaged"), "%s interacciones · %s guardados · %s compartidos" % (v("total_interactions"), v("saves"), v("shares")), col),
    ])
    se = cta.get("series") or {}
    graf = ""
    if se.get("reach"):
        etq = [f[8:10] + "/" + f[5:7] for f, _ in se["reach"]]
        graf += tarjeta("👀 Cuentas alcanzadas por día · 28 días", grafica_linea([("Alcance", [x for _, x in se["reach"]], col)], etq, alto=220, ancho=560, leyenda="media"))
    if se.get("follower_count"):
        etq = [f[8:10] + "/" + f[5:7] for f, _ in se["follower_count"]]
        graf += tarjeta("➕ Nuevos seguidores por día · 28 días", grafica_barras([x for _, x in se["follower_count"]], etq, col))
    return '<div class="kpis k4">%s</div>' % kp + ('<div class="grid g2">%s</div>' % graf if graf else "")


def _red_seccion(red, datos, hist):
    if not datos or not datos.get("ok"):
        return tarjeta(red.capitalize(), vacio("No se han podido leer los datos: %s" % e((datos or {}).get("error"))))
    col = C[red]
    posts = datos.get("posts", [])
    ahora = datetime.now()
    seg = datos.get("seguidores", 0)
    p30 = [p for p in posts if dt(p["fecha"]) and dt(p["fecha"]) >= ahora - timedelta(days=30)]
    p30a = [p for p in posts if dt(p["fecha"]) and ahora - timedelta(days=60) <= dt(p["fecha"]) < ahora - timedelta(days=30)]
    i30 = sum(_inter(p) for p in p30)
    i30a = sum(_inter(p) for p in p30a)
    reac = sum(p.get("reacciones") or 0 for p in p30)
    com = sum(p.get("comentarios") or 0 for p in p30)
    comp = sum(p.get("compartidos") or 0 for p in p30)
    tasa = (_media(_inter(p) for p in p30) / seg * 100) if (p30 and seg) else 0
    fechas_h = sorted(hist)
    hace7 = [f for f in fechas_h if f <= (ahora - timedelta(days=7)).strftime("%Y-%m-%d")]
    delta = (seg - (hist[hace7[-1]]["seguidores"].get(red, 0))) if hace7 else None
    nombre_reac = "Reacciones" if red == "facebook" else "Me gusta"
    kpis = "".join([
        kpi("Seguidores", n(seg), ("%s%s en 7 días" % ("+" if delta and delta > 0 else "", n(delta))) if delta is not None else "crecimiento: se mide desde el %s" % (fecha(fechas_h[0], False) if fechas_h else "hoy"), col),
        kpi("Publicaciones (30 días)", n(len(p30)), "%s por semana · %s el mes anterior" % (n(len(p30) / 4.3, 1), n(len(p30a))), col),
        kpi("Interacciones (30 días)", n(i30), variacion(i30, i30a, "vs 30 días anteriores"), col),
        kpi("Tasa de interacción", n(tasa, 2) + " %", "interacciones por publicación ÷ seguidores (ref. %s %%)" % (1 if red == "facebook" else 3), col),
        kpi(nombre_reac + " (30 días)", n(reac), "media %s por publicación" % n(reac / len(p30), 1) if p30 else "", col),
        kpi("Comentarios (30 días)", n(com), "media %s por publicación" % n(com / len(p30), 1) if p30 else "", col),
        kpi("Compartidos (30 días)" if red == "facebook" else "Vídeos (reels)", n(comp) if red == "facebook" else n(len(datos.get("videos", []))),
            ("media %s por publicación" % n(comp / len(p30), 1) if p30 else "") if red == "facebook" else "%s en total publicados" % n(datos.get("total") or len(posts)), col),
        kpi("Mejor publicación del mes", n(max((_inter(p) for p in p30), default=0)), "interacciones", col),
    ])
    concl = "".join("<li>%s</li>" % c for c in _conclusiones(red, posts, seg))
    # Rendimiento por tipo
    por_tipo = defaultdict(list)
    for p in posts:
        por_tipo[p.get("tipo") or "post"].append(_inter(p))
    filas_tipo = [[e(t.capitalize()), n(len(v)), n(_media(v), 1), n(max(v) if v else 0)] for t, v in sorted(por_tipo.items(), key=lambda x: -_media(x[1]))]
    # Día y hora
    por_dia = defaultdict(list)
    por_hora = defaultdict(list)
    for p in posts:
        d = dt(p["fecha"])
        if d:
            por_dia[d.weekday()].append(_inter(p))
            por_hora[d.hour].append(_inter(p))
    dias_vals = [round(_media(por_dia.get(i, [])), 1) for i in range(7)]
    horas = sorted(por_hora)
    etq, vals = _semanas(posts, "fecha", _inter)
    etq2, vals2 = _semanas(posts, "fecha")
    con_vistas = any(p.get("vistas") is not None for p in posts)
    nv = lambda x: n(x) if x is not None else "—"
    fila = lambda p: [fecha(p["fecha"]), '<a href="%s" target="_blank">%s</a>' % (e(p["url"]), e(p.get("texto") or "(%s sin texto)" % (p.get("tipo") or "publicación"))), e(p.get("tipo") or "post")] + ([nv(p.get("vistas"))] + ([nv(p.get("alcance"))] if red == "instagram" else []) if con_vistas else []) + [n(p.get("reacciones")), n(p.get("comentarios")), nv(p.get("compartidos"))] + ([nv(p.get("guardados"))] if red == "instagram" and con_vistas else []) + [n(_inter(p))]
    cab = ["Fecha", "Publicación", "Tipo"] + (["👀 Vistas"] + (["👥 Alcance"] if red == "instagram" else []) if con_vistas else []) + ["❤️ " + nombre_reac, "💬 Coment.", "🔁 Compart."] + (["🔖 Guard."] if red == "instagram" and con_vistas else []) + ["Total"]
    al = {i: "num" for i in range(3, len(cab))}
    top = sorted(p30, key=_inter, reverse=True)[:8]
    seg_hist = [(hist[f].get("seguidores") or {}).get(red, 0) for f in fechas_h]
    graf_seg = grafica_linea([("Seguidores", seg_hist, col)], [f[8:10] + "/" + f[5:7] for f in fechas_h], alto=200, ancho=560, leyenda="ultimo") if len(fechas_h) >= 2 else vacio("La evolución de seguidores se dibuja con una foto diaria cada vez que se abre el dashboard (desde el %s)." % (fecha(fechas_h[0], False) if fechas_h else "hoy"))
    extra = ""
    if red == "instagram":
        tags = defaultdict(list)
        for p in posts:
            for t in set(re.findall(r"#\w+", p.get("texto_completo") or p.get("texto") or "")):
                tags[t.lower()].append(_inter(p))
        filas_tags = [[e(t), n(len(v)), n(_media(v), 1)] for t, v in sorted(tags.items(), key=lambda x: -len(x[1]))[:12]]
        extra = tarjeta("#️⃣ Hashtags más usados", tabla(["Hashtag", "Veces", "Interacción media"], filas_tags, {1: "num", 2: "num"}) if filas_tags else vacio("No hay hashtags en el texto de las publicaciones leídas."))
    return ('<div class="kpis k4">%s</div>' % kpis
            + _bloque_alcance(red, datos)
            + '<div class="grid g2">%s%s</div>' % (tarjeta("💡 Conclusiones", '<ul class="concl">%s</ul>' % concl), _explicaciones(red) and tarjeta("📖 Cómo leer estos datos", _explicaciones(red)))
            + '<div class="grid g2">%s%s</div>' % (tarjeta("💬 Interacciones por semana", grafica_barras(vals, etq, col)), tarjeta("🗓️ Publicaciones por semana", grafica_barras(vals2, etq2, C["gris"])))
            + '<div class="grid g2">%s%s</div>' % (tarjeta("📅 Interacción media según el día de publicación", grafica_barras(dias_vals, [d[:3] for d in DIAS_SEMANA], col, formato=lambda v: n(v, 1))),
                                                 tarjeta("🕐 Interacción media según la hora de publicación", grafica_barras([round(_media(por_hora[h]), 1) for h in horas], ["%02d h" % h for h in horas], col, formato=lambda v: n(v, 1)) if horas else vacio("Sin datos")))
            + '<div class="grid g2">%s%s</div>' % (tarjeta("🧩 Qué tipo de publicación funciona mejor", tabla(["Tipo", "Publicaciones", "Interacción media", "Máximo"], filas_tipo, {1: "num", 2: "num", 3: "num"})), tarjeta("📈 Seguidores", graf_seg))
            + (('<div class="grid g2">%s%s</div>' % (extra, tarjeta("🏆 Top 3 del mes", lista_barras([('<a href="%s" target="_blank">%s</a>' % (e(p["url"]), e((p.get("texto") or p.get("tipo") or "")[:50])), _inter(p)) for p in top[:3]], col)))) if extra else "")
            + tarjeta("🏆 Publicaciones con más interacción · 30 días", tabla(cab, [fila(p) for p in top], al))
            + tarjeta("🕒 Últimas publicaciones (%s registradas)" % n(len(posts)), tabla(cab, [fila(p) for p in posts[:20]], al)))


def _perfil_por_empezar(red, d, pasos, info_html, extra=""):
    col = C[red]
    if not d or not d.get("ok"):
        return tarjeta(red.capitalize(), vacio("No se ha podido leer el perfil público: %s" % e((d or {}).get("error"))))
    lista = "".join("<li>%s %s</li>" % ("✅" if ok else "☐", txt) for ok, txt in pasos)
    return ('<div class="grid g2">%s%s</div>' % (tarjeta("📋 Estado de la cuenta", info_html), '<div>%s%s</div>' % (tarjeta("✅ Lo que falta para arrancar", '<ul class="pasos">%s</ul>' % lista), extra)))


def sec_redes(d):
    rr = d.get("rrss")
    if not rr:
        return vacio("No hay datos de redes: %s" % e((d.get("errores") or {}).get("rrss")))
    hist = rr.get("historial") or {}
    fb, ig, tt, yt = rr["facebook"], rr["instagram"], rr["tiktok"], rr.get("youtube") or {}
    total = (fb.get("seguidores") or 0) + (ig.get("seguidores") or 0) + (tt.get("seguidores") or 0) + (yt.get("suscriptores") or 0)
    comparativa = "".join([
        kpi("📘 Facebook", n(fb.get("seguidores")), 'seguidores · <a href="https://www.facebook.com/1264239076783291" target="_blank">abrir ↗</a>', C["facebook"]),
        kpi("📸 Instagram", n(ig.get("seguidores")), 'seguidores · %s posts · <a href="https://www.instagram.com/hispanosensuiza" target="_blank">abrir ↗</a>' % n(ig.get("total")), C["instagram"]),
        kpi("🎵 TikTok", n(tt.get("seguidores")), 'seguidores · %s vídeos · <a href="https://www.tiktok.com/@hispanosensuiza" target="_blank">abrir ↗</a>' % n(tt.get("videos")), C["tiktok"]),
        kpi("▶️ YouTube", n(yt.get("suscriptores") or 0), 'suscriptores · %s vídeos · <a href="%s" target="_blank">abrir ↗</a>' % (n(yt.get("num_videos")), e(yt.get("url") or "https://www.youtube.com/@hispanosensuizach")), C["youtube"]),
    ])
    reparto = donut([("Facebook", fb.get("seguidores") or 0, C["facebook"]), ("Instagram", ig.get("seguidores") or 0, C["instagram"]), ("TikTok", tt.get("seguidores") or 0, C["tiktok"]), ("YouTube", yt.get("suscriptores") or 0, C["youtube"])], "%s en total" % n(total))
    tt_web = "hispanosensuiza.ch" in ((tt.get("enlace") or "") + (tt.get("bio") or "")).lower()
    tt_bio = e(tt.get("bio") or "").replace("\n", "<br>") or "❌ vacía"
    tt_info = ('<div class="stat"><span>Cuenta</span><b>%s · @%s</b></div><div class="stat"><span>Seguidores</span><b>%s</b></div><div class="stat"><span>Siguiendo</span><b>%s</b></div>'
               '<div class="stat"><span>Vídeos</span><b>%s</b></div><div class="stat"><span>Me gusta totales</span><b>%s</b></div>'
               '<div class="stat"><span>Biografía</span><b>%s</b></div><div class="stat"><span>Enlace del perfil</span><b>%s</b></div>'
               '<div class="stat"><span>Creada</span><b>%s</b></div><div class="stat"><span>Tipo</span><b>%s</b></div>'
               '<div class="stat"><span>Publicar por API</span><b>%s</b></div>'
               '<p class="sub">Leído del perfil público el %s · <a href="%s" target="_blank">abrir en TikTok ↗</a>. TikTok no da visualizaciones por vídeo sin una app aprobada.</p>') % (
        e(tt.get("nombre") or "Hispanos en Suiza"), e(tt.get("usuario") or "hispanosensuiza"), n(tt.get("seguidores")), n(tt.get("siguiendo")), n(tt.get("videos")), n(tt.get("me_gusta")),
        tt_bio, ('<a href="%s" target="_blank">%s</a>' % (e(tt["enlace"]), e(tt["enlace"]))) if tt.get("enlace") else "❌ sin enlace (TikTok lo permite con 1.000 seguidores; mientras, ponerlo en la biografía)",
        fecha(tt.get("creada"), False) if tt.get("creada") else "—", ("🔒 privada" if tt.get("privada") else "pública") + (" · verificada" if tt.get("verificada") else ""),
        ("✅ conectada · app " + e((tt.get("api") or {}).get("produccion") or "en sandbox")) if (tt.get("api") or {}).get("conectada") else "❌ sin conectar",
        fecha(tt.get("leido")) if tt.get("leido") else "hoy", e(tt.get("url") or "https://www.tiktok.com/@hispanosensuiza"))
    tt_pasos = [((tt.get("api") or {}).get("conectada"), "API de TikTok conectada (Nexus)"), ("aprob" in ((tt.get("api") or {}).get("produccion") or "").lower(), "App aprobada por TikTok para publicar en público"), (bool(tt.get("bio")), "Biografía rellenada"), (tt_web, "hispanosensuiza.ch en la biografía o el enlace del perfil"), (bool(tt.get("videos")), "Primer vídeo publicado (se pueden reaprovechar los reels de Instagram)"), ((tt.get("videos") or 0) >= 10, "10 vídeos publicados"), ((tt.get("seguidores") or 0) >= 1000, "1.000 seguidores (desbloquea el enlace clicable)")]
    fechas_tt = [f for f in sorted(hist) if "tiktok" in (hist[f].get("seguidores") or {})]
    tt_graf = tarjeta("📈 Seguidores de TikTok", grafica_linea([("Seguidores", [hist[f]["seguidores"]["tiktok"] for f in fechas_tt], C["tiktok"])], [f[8:10] + "/" + f[5:7] for f in fechas_tt], alto=200, ancho=560, leyenda="ultimo")
                       if len(fechas_tt) >= 2 else vacio("La evolución se dibuja con una foto diaria cada vez que se abre el dashboard."))
    tt_html = _perfil_por_empezar("tiktok", tt, tt_pasos, tt_info, tt_graf)
    yt_info = ('<div class="stat"><span>Canal</span><b>%s · @hispanosensuizach</b></div><div class="stat"><span>Suscriptores</span><b>%s</b></div><div class="stat"><span>Vídeos</span><b>%s</b></div>'
               '<div class="stat"><span>Visualizaciones totales</span><b>%s</b></div>'
               '<div class="stat"><span>Descripción</span><b>%s</b></div><p class="sub">%s</p>') % (
        e(yt.get("nombre") or "Hispanos en Suiza"), n(yt.get("suscriptores")) if yt.get("suscriptores") is not None else "oculto o 0",
        ("%s (%s públicos · %s programados · %s privados)" % (n(yt.get("num_videos")), n(yt.get("publicos")), n(yt.get("programados")), n(yt.get("privados")))) if yt.get("via") == "api" else n(yt.get("num_videos")),
        n(yt.get("vistas_totales")) if yt.get("vistas_totales") is not None else "—", e(yt.get("descripcion")) or "❌ vacía",
        "Datos de la API de YouTube (token de solo lectura de Nexus), incluidos los vídeos privados." if yt.get("via") == "api" else "Datos del canal público y de su feed (la API no respondió: %s)." % e(yt.get("error_api") or ""))
    yt_html = _perfil_por_empezar("youtube", yt, [(bool(yt.get("descripcion")), "Descripción del canal con el enlace a la web"), (bool(yt.get("num_videos")), "Primer vídeo o Short publicado (los reels sirven como Shorts)"), ((yt.get("num_videos") or 0) >= 10, "10 vídeos publicados"), (yt.get("via") == "api", "API de YouTube conectada (estadísticas completas)"), (bool(yt.get("num_videos")) and not yt.get("privados"), "Ningún vídeo olvidado en privado")], yt_info)
    if yt.get("videos"):
        yt_html += tarjeta("▶️ Vídeos del canal", tabla(["Fecha", "Vídeo", "Estado", "Visualizaciones", "Me gusta", "Comentarios"], [[fecha(v["fecha"]), '<a href="%s" target="_blank">%s</a>' % (e(v["url"]), e(v["texto"])),
                                                                     (("🕒 sale el " + fecha(v["programado"])) if (v.get("programado") and v.get("privacidad") != "public") else {"public": "🌍 público", "private": "🔒 privado", "unlisted": "🔗 oculto"}.get(v.get("privacidad"), "🌍 público")), n(v.get("vistas")), n(v.get("likes")), n(v.get("comentarios")) if v.get("comentarios") is not None else "—"] for v in yt["videos"]], {3: "num", 4: "num", 5: "num"}))
    return ('<div class="kpis k4">%s</div>' % comparativa
            + '<div class="grid g2">%s%s</div>' % (tarjeta("👥 Reparto de seguidores", reparto), tarjeta("📌 Resumen por red", tabla(["Red", "Seguidores", "Publicaciones (30 d)", "Interacciones (30 d)", "Tasa"], [
                ["📘\u00a0Facebook", n(fb.get("seguidores")), n(len([p for p in fb.get("posts", []) if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30)])), n(sum(_inter(p) for p in fb.get("posts", []) if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30))), _tasa(fb)],
                ["📸\u00a0Instagram", n(ig.get("seguidores")), n(len([p for p in ig.get("posts", []) if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30)])), n(sum(_inter(p) for p in ig.get("posts", []) if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30))), _tasa(ig)],
                ["🎵\u00a0TikTok", n(tt.get("seguidores")), n(tt.get("videos")), "—", "—"],
                ["▶️\u00a0YouTube", n(yt.get("suscriptores") or 0), n(yt.get("num_videos")), "—", "—"]], {1: "num", 2: "num", 3: "num", 4: "num"})))
            + '<div class="subtabs"><button class="st on" data-st="fb">📘 Facebook</button><button class="st" data-st="ig">📸 Instagram</button><button class="st" data-st="tt">🎵 TikTok</button><button class="st" data-st="yt">▶️ YouTube</button></div>'
            + '<div class="stp" id="st-fb">%s</div><div class="stp" id="st-ig" hidden>%s</div><div class="stp" id="st-tt" hidden>%s</div><div class="stp" id="st-yt" hidden>%s</div>' % (
                _red_seccion("facebook", fb, hist), _red_seccion("instagram", ig, hist), tt_html, yt_html))


def sec_publicar(d):
    g = d.get("igualar")
    if not g:
        return vacio("No hay datos de publicación: %s" % e((d.get("errores") or {}).get("igualar")))
    f = g["faltan"]
    iconos = {"youtube": "▶️", "instagram": "📸", "facebook": "📘", "tiktok": "🎵"}
    colores = {"youtube": C["youtube"], "instagram": C["instagram"], "facebook": C["facebook"], "tiktok": C["tiktok"]}
    notas = {"youtube": "unos 6 al día (cuota de YouTube)", "instagram": "%s por tanda" % g["por_tanda"].get("instagram"), "facebook": "%s por tanda" % g["por_tanda"].get("facebook"),
             "tiktok": "en espera: app de TikTok en revisión"}
    kpis = "".join(kpi("%s %s" % (iconos[r], r.capitalize()), n(f.get(r, 0)), "vídeos que le faltan · %s" % notas[r], colores[r]) for r in ("youtube", "instagram", "facebook", "tiktok"))
    hoy = datetime.now().date().isoformat()
    sub = g.get("subidos", [])
    filas_sub = [[fecha(x["fecha"]), iconos.get(x["red"], "") + " " + e(x["red"].capitalize()), ('<a href="%s" target="_blank">%s</a>' % (e(x["url"]), e(x["titulo"]))) if x.get("url") else e(x["titulo"])] for x in sub[:30]]
    priv = [['<a href="https://studio.youtube.com/video/%s/edit" target="_blank">%s</a>' % (e(p["id"]), e(p["titulo"])), ("🕒 " + fecha(p["programado"])) if p.get("programado") else "🔒 privado, sin fecha"]
            for p in sorted(g.get("privados_youtube", []), key=lambda p: p.get("programado") or "9")]
    prox = [[e(x["titulo"]), " ".join(iconos[r] for r in x["faltan"])] for x in g.get("proximos", [])]
    excl = [[fecha(x["fecha"], False), e(x["motivo"]), e(x["texto"])] for x in g.get("excluidos", [])]
    return ('<div class="kpis k4">%s</div>' % kpis
            + '<p class="sub" style="margin:-6px 0 14px">%s vídeos distintos entre Instagram y Facebook (inventario del %s). Se publican tal cual, con su texto original; lo de Navidad primero. Subidos hoy: %s. Para subir la siguiente tanda: <code>python tools/rrss/igualar.py</code>.</p>'
               % (n(g["total"]), fecha(g.get("inventario")), n(sum(1 for x in sub if (x.get("fecha") or "").startswith(hoy))))
            + '<div class="grid g2">%s%s</div>' % (
                tarjeta("🕒 En YouTube, aún no públicos", tabla(["Vídeo", "Cuándo sale"], priv) + '<p class="sub">Los que tienen fecha salen solos. Los «privados, sin fecha» hay que hacerlos públicos en YouTube Studio.</p>' if priv else vacio("Ninguno: todo lo subido es público.")),
                tarjeta("⏭️ Próximos en subirse", tabla(["Vídeo", "Le falta en"], prox) if prox else vacio("No falta nada: las redes están igualadas.")))
            + tarjeta("✅ Publicado para igualar redes", tabla(["Fecha", "Red", "Vídeo"], filas_sub) if filas_sub else vacio("Todavía no se ha subido nada."))
            + tarjeta("🚫 No se vuelven a publicar", tabla(["Publicado", "Motivo", "Vídeo"], excl) if excl else vacio("Ninguno.")))


def _tasa(d):
    posts = [p for p in d.get("posts", []) if dt(p["fecha"]) and dt(p["fecha"]) >= datetime.now() - timedelta(days=30)]
    seg = d.get("seguidores") or 0
    return (n(_media(_inter(p) for p in posts) / seg * 100, 2) + " %") if (posts and seg) else "—"


def sec_videos(d):
    rr = d.get("rrss")
    if not rr:
        return vacio("No hay datos de vídeos.")
    fb, ig, tt, hist = rr["facebook"], rr["instagram"], rr["tiktok"], rr.get("historial") or {}
    yt = rr.get("youtube") or {}
    videos = sorted(fb.get("videos", []) + ig.get("videos", []) + yt.get("videos", []), key=lambda v: v.get("fecha", ""), reverse=True)
    ahora = datetime.now()
    en = lambda v, dias: bool(dt(v.get("fecha")) and dt(v.get("fecha")) >= ahora - timedelta(days=dias))
    hoy = ahora.strftime("%Y-%m-%d")
    previas = [f for f in sorted(hist) if f < hoy]
    previa = hist[previas[-1]]["videos"] if previas else {}
    likes = sum(v.get("likes") or 0 for v in videos)
    com = sum(v.get("comentarios") or 0 for v in videos)
    vistas = [v.get("vistas") for v in videos if v.get("vistas") is not None]
    permiso = fb.get("permiso_vistas") or ig.get("permiso_vistas")
    kpis = "".join([
        kpi("Vídeos subidos", n(len(videos)), "Facebook %s · Instagram %s · TikTok %s · YouTube %s" % (n(len(fb.get("videos", []))), n(len(ig.get("videos", []))), n(tt.get("videos", 0)), n(yt.get("num_videos", 0))), C["azul"], "🎬"),
        kpi("Últimos 7 días", n(sum(1 for v in videos if en(v, 7))), "%s en 30 días" % n(sum(1 for v in videos if en(v, 30))), C["morado"], "🗓️"),
        kpi("Me gusta", n(likes), "media %s por vídeo" % n(likes / len(videos), 1) if videos else "", C["web"], "❤️"),
        kpi("Comentarios", n(com), "media %s por vídeo" % n(com / len(videos), 1) if videos else "", C["ambar"], "💬"),
        kpi("Visualizaciones", n(sum(vistas)) if vistas else "🔒", "de %s vídeos" % n(len(vistas)) if vistas else "falta el permiso de Meta", C["verde"], "👁️"),
    ])
    aviso = "" if permiso else ('<div class="alerta info"><span>🔒</span><div><b>Visualizaciones, alcance, guardados y compartidos</b>: al token de Meta le faltan los permisos <code>instagram_manage_insights</code> y <code>read_insights</code>. '
                                '<ol style="margin:8px 0 0;padding-left:20px;line-height:1.7">'
                                '<li>Entra en <a href="https://developers.facebook.com/tools/explorer" target="_blank">Graph API Explorer</a> con tu cuenta y elige la app «hispanos».</li>'
                                '<li>En «Permisos» añade <code>read_insights</code> e <code>instagram_manage_insights</code> (sin quitar los que ya tiene) y pulsa «Generate Access Token».</li>'
                                '<li>Para que no caduque: icono ⓘ junto al token → «Open in Access Token Tool» → «Extend Access Token».</li>'
                                '<li>Con ese token, en «User or Page» elige la página «Hispanos en Suiza» y copia el token de página.</li>'
                                '<li>Ponlo en <code>D:\\hispanos-suiza\\.env.local</code>, en la línea <code>META_PAGE_ACCESS_TOKEN=</code>, y vuelve a abrir el dashboard.</li></ol>'
                                '<p class="sub" style="margin-top:6px">Este token es solo para el dashboard; el de la web (Vercel) no hace falta cambiarlo.</p></div></div>')
    etq, vf = _semanas([v for v in videos if v["red"] == "facebook"], "fecha")
    _, vi = _semanas([v for v in videos if v["red"] == "instagram"], "fecha")
    graf = grafica_linea([("Facebook", vf, C["facebook"]), ("Instagram", vi, C["instagram"])], etq, alto=220, area=False, ancho=560, leyenda="suma")
    filas = ""
    for v in videos:
        ant = previa.get("%s:%s" % (v["red"], v["id"]))
        dl = (v.get("likes") or 0) - (ant.get("likes") or 0) if ant else None
        evol = ('<span class="var sube">+%s</span>' % dl) if dl and dl > 0 else ("=" if ant else '<span class="sub">nuevo</span>')
        dur = ("%d:%02d" % (v["duracion"] // 60, v["duracion"] % 60)) if v.get("duracion") else "—"
        filas += ('<tr data-red="%s"><td data-v="%s">%s</td><td><span class="chip %s">%s</span></td><td><a href="%s" target="_blank">%s</a></td><td class="num">%s</td>'
                  '<td class="num" data-v="%s">%s</td><td class="num" data-v="%s">%s</td><td class="num" data-v="%s">%s</td><td class="num">%s</td></tr>') % (
            v["red"], e(v.get("fecha")), fecha(v.get("fecha")), v["red"], {"facebook": "Facebook", "instagram": "Instagram", "youtube": "YouTube"}.get(v["red"], v["red"]), e(v.get("url")), e(v.get("texto") or "(sin texto)"), dur,
            v.get("likes") or 0, n(v.get("likes")), v.get("comentarios") or 0, n(v.get("comentarios")), v.get("vistas") or 0, n(v.get("vistas")) if v.get("vistas") is not None else "🔒", evol)
    controles = ('<div class="filtros"><button class="fv on" data-red="todos">Todos</button><button class="fv" data-red="facebook">📘 Facebook</button>'
                 '<button class="fv" data-red="instagram">📸 Instagram</button><button class="fv" data-red="youtube">▶️ YouTube</button><button class="fv" data-red="tiktok">🎵 TikTok</button><input id="buscar-video" placeholder="Buscar vídeo…"></div>')
    tabla_v = ('<div class="tabla-w"><table id="tabla-videos"><thead><tr><th data-col="0" class="ord">Fecha</th><th>Red</th><th>Vídeo</th><th class="num">Duración</th>'
               '<th data-col="4" class="ord num">❤️ Me gusta</th><th data-col="5" class="ord num">💬 Coment.</th><th data-col="6" class="ord num">👁️ Vistas</th><th class="num">Desde la última foto</th></tr></thead><tbody>%s<tr class="sin-videos" hidden><td colspan="8" class="sub" style="text-align:center;padding:18px">No hay vídeos de esta red con ese filtro. TikTok solo da el número de vídeos del perfil público (ahora %s), no la lista.</td></tr></tbody></table></div>' % (filas, n(tt.get("videos", 0))))
    top = sorted(videos, key=lambda v: (v.get("likes") or 0) + 3 * (v.get("comentarios") or 0), reverse=True)[:5]
    top_html = lista_barras([('<a href="%s" target="_blank">%s %s</a>' % (e(v["url"]), {"facebook": "📘", "instagram": "📸", "youtube": "▶️"}.get(v["red"], "🎬"), e((v.get("texto") or "(sin texto)")[:55])), v.get("likes") or 0) for v in top], C["web"], max_items=5)
    return (aviso + '<div class="kpis">%s</div>' % kpis
            + '<div class="grid g2">%s%s</div>' % (tarjeta("🗓️ Vídeos subidos por semana · 12 semanas", graf), tarjeta("🏆 Los 5 vídeos con más me gusta", top_html))
            + tarjeta("🎬 Control de vídeos (%s)" % n(len(videos)), tabla_v, controles)
            + '<p class="sub">«Desde la última foto» compara con el día anterior en que se abrió el dashboard (%s fotos guardadas).</p>' % n(len(hist)))


def sec_negocio(d):
    st, bd, sa = d.get("stripe") or {}, d.get("bd") or {}, d.get("salud") or {}
    pagos = st.get("pagos", [])
    revisor = bd.get("revisor", [])
    cv = ((bd.get("uso_herramientas") or {}).get("generador-cv") or {})
    ev = cv.get("eventos", {})
    cola = bd.get("cv_cola", [])
    plantilla = bd.get("compras_plantilla") or []
    por_prod = defaultdict(float)
    for p in pagos:
        por_prod[p["producto"]] += p["importe"]
    kpis = "".join([
        kpi("Ingresos (90 días)", chf(sum(p["importe"] for p in pagos)), "%s pagos" % n(len(pagos)), C["ambar"], "💰"),
        kpi("Ingresos mensuales recurrentes", chf(st.get("mrr", 0)), "%s suscripciones activas" % n(st.get("suscripciones", 0)), C["verde"], "🔁"),
        kpi("Revisor de nóminas", n(len(revisor)), "%s cartas · %s pagos · modo %s" % (n(sum(1 for c in revisor if c.get("carta"))), n(sum(1 for c in revisor if c.get("pagado"))), "GRATIS" if sa.get("revisor_gratis") else "49 CHF"), C["web"], "🔍"),
        kpi("Generador de CV", n(sum(v for k, v in ev.items() if k.startswith("generado"))), "%s llegaron al límite · %s pagos iniciados" % (n(ev.get("limite-alcanzado", 0)), n(ev.get("pago-iniciado", 0))), C["azul"], "📝"),
        kpi("Traductor de CV", n(len(cola)), "%s traducidos · %s con error" % (n(sum(1 for i in cola if i.get("status") == "completed")), n(sum(1 for i in cola if i.get("status") == "error"))), C["morado"], "🌐"),
    ])
    etq, vals = _semanas(pagos, "fecha", lambda p: p["importe"])
    filas_pagos = [[fecha(p["fecha"]), e(p["producto"]), chf(p["importe"]), e(p.get("email") or "—")] for p in sorted(pagos, key=lambda p: p["fecha"], reverse=True)[:25]]
    nombres_gist = {"template-emigrar-suiza": "Plantilla emigrar (registro)", "swiss-starter-pack": "Swiss Starter Pack (registro)"}
    filas_pagos += [[fecha(c.get("timestamp")), nombres_gist.get(c.get("product") or "template-emigrar-suiza", e(c.get("product"))) + (" · prueba" if "simulation" in (c.get("sessionId") or "") else ""),
                     chf(c.get("amount") or 0), e(c.get("email"))] for c in plantilla]
    reales = [c for c in plantilla if "simulation" not in (c.get("sessionId") or "") and "test" not in (c.get("email") or "")]
    def ventas(clave, *alias):
        st_n = sum(1 for p_ in pagos if any(a in (p_["producto"] or "").lower() for a in (clave,) + alias))
        gi_n = sum(1 for c in reales if (c.get("product") or "template-emigrar-suiza") == clave)
        return max(st_n, gi_n)
    catalogo = [
        ["📘 Swiss Starter Pack", "67 CHF", "Guía PDF 39 págs + 6 plantillas + calculadora", n(ventas("swiss-starter-pack")), '<a href="https://hispanosensuiza.ch/productos/swiss-starter-pack" target="_blank">a la venta ↗</a>'],
        ["🗂️ Plantilla emigrar a Suiza", "19 CHF", "Checklist, guías y trackers (descarga protegida)", n(ventas("template-emigrar-suiza", "template")), '<a href="https://hispanosensuiza.ch/productos/template-emigrar-suiza" target="_blank">a la venta ↗</a>'],
        ["🔍 Revisor de nóminas", "GRATIS" if sa.get("revisor_gratis") else "49 CHF", "Informe + carta de reclamación en alemán", n(sum(1 for c in revisor if c.get("pagado"))), '<a href="https://hispanosensuiza.ch/herramientas/revisor-nominas" target="_blank">activo ↗</a>'],
        ["⭐ Plan Premium", "9 CHF/mes", "Comparador de 26 cantones + soporte", n(st.get("suscripciones", 0)) + " activas", '<a href="https://hispanosensuiza.ch/precios" target="_blank">a la venta ↗</a>'],
        ["📝 Generador de CV", "6,99 CHF", "CV suizo (el primero gratis)", n(ventas("cv")), '<a href="https://hispanosensuiza.ch/herramientas/generador-cv" target="_blank">activo ↗</a>'],
        ["🤝 Servicio VIP (Starter Pack VIP)", "2.290–2.890 CHF", "Alojamiento + acompañamiento (solicitud por formulario)", "—", '<a href="https://hispanosensuiza.ch/starter-pack-vip" target="_blank">activo ↗</a>'],
    ]
    etq_r, vals_r = _serie_dias([c.get("creado") for c in revisor], 30)
    filas_rev = [[fecha(c.get("creado")), ", ".join("%s %s" % (v, k) for k, v in (c.get("documentos") or {}).items()), chf(c.get("reclamableNeto") or 0), chf(c.get("pendienteNeto") or 0), "✅" if c.get("carta") else "—", "✅" if c.get("pagado") else "—"] for c in sorted(revisor, key=lambda c: c.get("creado") or "", reverse=True)[:15]]
    return ('<div class="kpis">%s</div>' % kpis
            + '<div class="grid g2">%s%s</div>' % (
                tarjeta("💰 Ingresos por semana · 12 semanas", grafica_barras(vals, etq, C["ambar"], formato=lambda v: n(v))),
                tarjeta("🧾 Ingresos por producto (90 días)", lista_barras(sorted(por_prod.items(), key=lambda x: -x[1]), C["ambar"], chf) if por_prod else vacio("Todavía no hay pagos en Stripe en los últimos 90 días.")))
            + '<div class="grid g2">%s%s</div>' % (
                tarjeta("🔍 Revisiones de nóminas por día · 30 días", grafica_barras(vals_r, etq_r, C["web"])),
                tarjeta("📝 Generador de CV (desde el 09/12/2026)", lista_barras([("CV gratis (1.º)", ev.get("generado-gratis", 0)), ("CV Premium", ev.get("generado-premium", 0)), ("CV tras pagar", ev.get("generado-tras-pago", 0)), ("Llegaron al límite", ev.get("limite-alcanzado", 0)), ("Pagos iniciados", ev.get("pago-iniciado", 0))], C["azul"]) + '<p class="sub">Cuentas que ya usaron su CV gratis: %s</p>' % n(bd.get("cv_gratis", 0))))
            + tarjeta("🛒 Catálogo de productos", tabla(["Producto", "Precio", "Qué es", "Ventas", "Página"], catalogo, {3: "num"}) + '<p class="sub">Ventas: pagos de Stripe de los últimos 90 días y compras registradas en la web (sin contar pruebas).</p>')
            + tarjeta("🔍 Últimas revisiones de nóminas (anónimas)", tabla(["Fecha", "Documentos", "Reclamable", "Pendiente", "Carta", "Pagado"], filas_rev, {2: "num", 3: "num"}))
            + tarjeta("💳 Últimos pagos", tabla(["Fecha", "Producto", "Importe", "Cliente"], filas_pagos, {2: "num"})))


def sec_comunidad(d):
    bd = d.get("bd") or {}
    hist, com = bd.get("historias", []), bd.get("comentarios_redes", [])
    unia, refs = bd.get("unia", []), bd.get("referidos", [])
    kpis = "".join([
        kpi("Historias publicadas", n(len(hist)), "%s vistas en total" % n(sum(h.get("views") or 0 for h in hist)), C["web"], "❤️"),
        kpi("Comentarios de redes en la web", n(len(com)), "sincronizado %s" % hace(bd.get("ultima_sync_redes")), C["morado"], "💬"),
        kpi("Citas UNIA", n(len(unia)), "solicitudes", C["azul"], "🤝"),
        kpi("Referidos (seguros)", n(len(refs)), "enviados a José", C["verde"], "🛡️"),
    ])
    filas_h = []
    for h in sorted(hist, key=lambda h: h.get("createdAt") or "", reverse=True):
        sp = h.get("socialPosts") or {}
        enl = lambda r: ('<a href="%s" target="_blank">✅</a>' % e(sp[r]["url"])) if sp.get(r) else "—"
        filas_h.append([fecha(h.get("createdAt")), '<a href="https://hispanosensuiza.ch/historias-reales/%s" target="_blank">%s</a>' % (e(h.get("slug")), e(h.get("titulo"))), e(h.get("autorNombre")), n(h.get("views") or 0), enl("facebook"), enl("instagram")])
    etq, vals = _serie_dias([c.get("createdAt") for c in com], 30)
    ult = [[fecha(c.get("createdAt")), "📘" if c.get("platform") == "facebook" else "📸", e(c.get("authorName")), e((c.get("message") or "")[:140]), ('<a href="%s" target="_blank">ver ↗</a>' % e(c.get("postUrl"))) if c.get("postUrl") else ""] for c in sorted(com, key=lambda c: c.get("createdAt") or "", reverse=True)[:15]]
    filas_r = [[fecha(r.get("createdAt")), e(r.get("userName")), e(r.get("userEmail")), e(r.get("source"))] for r in sorted(refs, key=lambda r: r.get("createdAt") or "", reverse=True)]
    return ('<div class="kpis k4">%s</div>' % kpis
            + tarjeta("❤️ Historias de la comunidad", tabla(["Fecha", "Historia", "Autor", "Vistas", "Facebook", "Instagram"], filas_h, {3: "num"}))
            + '<div class="grid g2">%s%s</div>' % (tarjeta("💬 Comentarios de redes por día · 30 días", grafica_barras(vals, etq, C["morado"])), tarjeta("🛡️ Referidos a José (seguros)", tabla(["Fecha", "Nombre", "Email", "Origen"], filas_r)))
            + tarjeta("💬 Últimos comentarios en redes", tabla(["Fecha", "Red", "Autor", "Comentario", ""], ult)))


def sec_sistemas(d):
    sa, bd = d.get("salud") or {}, d.get("bd") or {}
    comp = sa.get("comprobaciones", [])
    ok = sum(1 for c in comp if c["ok"])
    filas = [["✅" if c["ok"] else "⛔", e(c["nombre"]), '<code>%s</code>' % e(c["ruta"]), n(c["codigo"]), ("%s ms" % n(c["ms"])) if c.get("ms") is not None else "—"] for c in comp]
    crons = [['<code>%s</code>' % e(c.get("path")), '<code>%s</code>' % e(c.get("schedule")), e({"/api/cron/weekly-newsletter": "Newsletter semanal (jueves)", "/api/cron/welcome-sequence": "Emails de bienvenida + igualar lista con Brevo (diario)",
                                                                                                  "/api/cron/auto-publish-blog": "Artículo de blog automático (cada 3 días)", "/api/cron/sync-social-comments": "Comentarios de redes + reparar publicaciones (diario)"}.get(c.get("path"), ""))] for c in sa.get("crons", [])]
    errores = d.get("errores") or {}
    media_ms = [c["ms"] for c in comp if c.get("ms")]
    kpis = "".join([
        kpi("Comprobaciones de la web", "%d / %d" % (ok, len(comp)), "funcionando ahora mismo", C["verde"] if ok == len(comp) else C["web"], "🩺"),
        kpi("Tiempo de respuesta", "%s ms" % n(sum(media_ms) / len(media_ms)) if media_ms else "—", "media de las páginas comprobadas", C["azul"], "⚡"),
        kpi("Fuentes de datos", "%d / %d" % (8 - len(errores), 8), "responden (Analytics, Google, BD, Brevo, Stripe, redes, publicar, web)", C["morado"], "🔌"),
        kpi("Última sincronización de redes", hace(bd.get("ultima_sync_redes")), fecha(bd.get("ultima_sync_redes")), C["ambar"], "🔄"),
    ])
    archivos = ", ".join("<code>%s</code>" % e(a) for a in bd.get("archivos", []))
    return ('<div class="kpis k4">%s</div>' % kpis
            + tarjeta("🩺 Estado de la web (comprobado al generar el dashboard)", tabla(["", "Comprobación", "Ruta", "Respuesta", "Tiempo"], filas, {3: "num", 4: "num"}))
            + '<div class="grid g2">%s%s</div>' % (tarjeta("⏰ Tareas automáticas (crons de Vercel)", tabla(["Ruta", "Horario (UTC)", "Qué hace"], crons)),
                                                 tarjeta("🗄️ Base de datos (Gist)", '<p>%s</p><p class="sub">Errores al recoger datos: %s</p>' % (archivos, e(errores) if errores else "ninguno"))))


# ─── Página ──────────────────────────────────────────────────────────────────

SECCIONES = [("resumen", "🏠", "Resumen", sec_resumen), ("web", "📊", "Web", sec_web), ("google", "🔍", "Google", sec_google),
             ("usuarios", "👤", "Usuarios", sec_usuarios), ("redes", "📱", "Redes sociales", sec_redes), ("publicar", "🔁", "Publicar en redes", sec_publicar), ("videos", "🎬", "Vídeos", sec_videos),
             ("negocio", "💰", "Negocio y herramientas", sec_negocio), ("comunidad", "❤️", "Comunidad", sec_comunidad), ("sistemas", "🩺", "Sistemas", sec_sistemas)]


def pagina(d):
    cuerpo, menu = "", ""
    for i, (sid, ico, nombre, fn) in enumerate(SECCIONES):
        try:
            contenido = fn(d)
        except Exception as ex:
            contenido = '<div class="alerta error"><span>⛔</span><div>Error al dibujar esta sección: %s</div></div>' % e(ex)
        cuerpo += '<div class="sec" id="s-%s" %s><h2 class="sec-t">%s %s</h2>%s</div>' % (sid, "" if i == 0 else "hidden", ico, nombre, contenido)
        menu += '<a href="#%s" data-s="%s" class="%s"><span>%s</span>%s</a>' % (sid, sid, "on" if i == 0 else "", ico, nombre)
    generado = datetime.fromisoformat(d["generado"]).strftime("%d/%m/%Y a las %H:%M")
    return PLANTILLA.replace("{{MENU}}", menu).replace("{{CUERPO}}", cuerpo).replace("{{GENERADO}}", generado)


PLANTILLA = """<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard · HispanosEnSuiza</title>
<style>
:root{--rojo:#C8102E;--fondo:#F4F5F7;--card:#fff;--txt:#0F172A;--sub:#64748B;--borde:#E5E7EB;--sombra:0 1px 2px rgba(15,23,42,.04),0 4px 16px rgba(15,23,42,.05)}
*{box-sizing:border-box}body{margin:0;font-family:Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:var(--fondo);color:var(--txt);font-size:14px}
a{color:#1D4ED8;text-decoration:none}a:hover{text-decoration:underline}code{background:#F1F5F9;padding:1px 6px;border-radius:5px;font-size:12px}
.app{display:flex;min-height:100vh}
nav{width:250px;background:#0F172A;color:#CBD5E1;position:fixed;top:0;bottom:0;left:0;padding:22px 14px;display:flex;flex-direction:column;gap:4px;z-index:5}
.marca{display:flex;align-items:center;gap:10px;padding:0 8px 22px}.marca b{color:#fff;font-size:17px}.marca small{display:block;color:#94A3B8;font-size:11px}
.logo{width:38px;height:38px;border-radius:10px;background:var(--rojo);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800}
nav a{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:10px;color:#CBD5E1;font-weight:500}nav a:hover{background:#1E293B;text-decoration:none}
nav a.on{background:var(--rojo);color:#fff}nav a span{width:20px;text-align:center}
.pie{margin-top:auto;font-size:11px;color:#64748B;padding:8px}
main{margin-left:250px;flex:1;padding:28px 34px 60px;max-width:1500px}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:22px}
.top h1{margin:0;font-size:24px}.top p{margin:4px 0 0;color:var(--sub)}
.sec-t{font-size:19px;margin:0 0 16px}
.kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;margin-bottom:18px}.k3{grid-template-columns:repeat(3,1fr)}.k4{grid-template-columns:repeat(4,1fr)}
.kpi{background:var(--card);border-radius:14px;padding:16px 18px;box-shadow:var(--sombra);border-top:3px solid var(--c);position:relative;overflow:hidden}
.kpi-t{color:var(--sub);font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.03em}.kpi-v{font-size:28px;font-weight:800;margin:6px 0 4px;letter-spacing:-.02em}
.kpi-d{font-size:12px;color:var(--sub);line-height:1.5}.spark{display:block;width:100%;height:28px;margin-top:6px}
.var{font-weight:700}.var.sube{color:#059669}.var.baja{color:#DC2626}.var.neutra{color:var(--sub)}.sub{color:var(--sub);font-size:12px}
.grid{display:grid;gap:16px;margin-bottom:16px}.g2{grid-template-columns:repeat(2,minmax(0,1fr))}.g3{grid-template-columns:repeat(3,minmax(0,1fr))}.span2{grid-column:1/-1}
.card{background:var(--card);border-radius:14px;padding:18px 20px;box-shadow:var(--sombra);margin-bottom:16px;min-width:0}.grid .card{margin-bottom:0}
.card-h{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap}.card-h h3{margin:0;font-size:15px}
.chart{width:100%;height:auto;display:block}.chart .gl{stroke:#EEF0F3}.chart .ax{fill:#94A3B8;font-size:11px}
.leyenda{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:8px;font-size:12px}.ley{display:flex;align-items:center;gap:6px;font-size:12.5px;margin:3px 0}.ley i{width:10px;height:10px;border-radius:3px;display:inline-block}
.donut{display:flex;align-items:center;gap:18px;flex-wrap:wrap}.donut-c{font-size:13px;font-weight:700;fill:#0F172A}
.hb{margin-bottom:10px}.hb-l{display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-bottom:4px}.hb-l span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hb-t{height:8px;background:#F1F5F9;border-radius:6px;overflow:hidden}.hb-t div{height:100%;border-radius:6px}
.emb{display:flex;align-items:center;gap:14px;margin-bottom:12px}.emb-b{height:38px;border-radius:9px;color:#fff;display:flex;align-items:center;padding:0 12px;min-width:60px;font-size:15px}.emb-l{font-size:13px;display:flex;flex-direction:column;flex:1;min-width:150px}
.tabla-w{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;color:var(--sub);font-weight:600;font-size:12px;padding:9px 10px;border-bottom:1px solid var(--borde);white-space:nowrap;background:#FAFAFB}
td{padding:9px 10px;border-bottom:1px solid #F1F5F9;vertical-align:top}tr:hover td{background:#FAFBFC}.num{text-align:right;white-space:nowrap}
th.ord{cursor:pointer}th.ord:after{content:" ↕";color:#CBD5E1}
.vacio{color:var(--sub);text-align:center;padding:22px 8px;margin:0}
.alerta{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;border-radius:10px;margin-bottom:9px;font-size:13px;line-height:1.5}
.alerta.error{background:#FEF2F2;border:1px solid #FECACA}.alerta.aviso{background:#FFFBEB;border:1px solid #FDE68A}.alerta.info{background:#EFF6FF;border:1px solid #BFDBFE}.alerta.ok{background:#ECFDF5;border:1px solid #A7F3D0}
.chip{font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;white-space:nowrap}.chip.facebook{background:#E7F0FF;color:#1877F2}.chip.instagram{background:#FDE7F0;color:#C13584}
.filtros{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.filtros button,.subtabs button{border:1px solid var(--borde);background:#fff;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px}
.filtros button.on,.subtabs button.on{background:var(--txt);color:#fff;border-color:var(--txt)}.filtros input{border:1px solid var(--borde);border-radius:8px;padding:6px 10px;font-size:13px;min-width:180px}
.subtabs{display:flex;gap:8px;margin:4px 0 16px}.pendiente ul{margin:8px 0 0;padding-left:18px;line-height:1.9}hr{border:0;border-top:1px solid var(--borde);margin:14px 0}
.menu-movil{display:none}.concl{margin:0;padding-left:18px;line-height:1.75}.concl li{margin-bottom:6px}.explica ul{margin:6px 0 0;padding-left:18px;line-height:1.7;color:#334155}.pasos{list-style:none;padding:0;margin:0;line-height:2.1}.stat{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #F1F5F9}.stat span{color:var(--sub)}.chip.youtube{background:#FEE2E2;color:#DC2626}
@media(max-width:1100px){.g3{grid-template-columns:1fr 1fr}.k4{grid-template-columns:1fr 1fr}}
@media(max-width:820px){nav{position:static;width:auto;flex-direction:row;overflow-x:auto;padding:10px;gap:6px}.marca,.pie{display:none}nav a{white-space:nowrap;padding:8px 10px}
.app{flex-direction:column}main{margin-left:0;padding:18px 14px 50px}.g2,.g3,.k3,.k4{grid-template-columns:minmax(0,1fr)}.kpis{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.kpi-v{font-size:22px}main{min-width:0;width:100%;box-sizing:border-box}.kpi{min-width:0;padding:12px 12px}.subtabs{overflow-x:auto;flex-wrap:nowrap}.subtabs button{white-space:nowrap}.grid>*{min-width:0}}
</style></head><body><div class="app">
<nav><div class="marca"><div class="logo">CH</div><div><b>HispanosEnSuiza</b><small>Dashboard del proyecto</small></div></div>{{MENU}}<div class="pie">Generado el {{GENERADO}}<br>Para actualizar, vuelve a abrir el icono del escritorio.</div></nav>
<main><div class="top"><div><h1>Dashboard de HispanosEnSuiza</h1><p>Datos generados el {{GENERADO}} · hispanosensuiza.ch</p></div></div>{{CUERPO}}</main></div>
<script>
function ir(s){document.querySelectorAll('.sec').forEach(function(x){x.hidden=x.id!=='s-'+s});document.querySelectorAll('nav a').forEach(function(a){a.classList.toggle('on',a.dataset.s===s)});window.scrollTo(0,0)}
document.querySelectorAll('nav a').forEach(function(a){a.addEventListener('click',function(ev){ev.preventDefault();history.replaceState(null,'','#'+a.dataset.s);ir(a.dataset.s)})});
if(location.hash&&document.getElementById('s-'+location.hash.slice(1)))ir(location.hash.slice(1));
document.querySelectorAll('.st').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.st').forEach(function(x){x.classList.toggle('on',x===b)});document.querySelectorAll('.stp').forEach(function(p){p.hidden=p.id!=='st-'+b.dataset.st})})});
var redV='todos';function filtrarV(){var q=(document.getElementById('buscar-video')||{}).value||'';q=q.toLowerCase();var vis=0;document.querySelectorAll('#tabla-videos tbody tr[data-red]').forEach(function(tr){tr.hidden=!((redV==='todos'||tr.dataset.red===redV)&&tr.textContent.toLowerCase().indexOf(q)>=0);if(!tr.hidden)vis++});var sv=document.querySelector('#tabla-videos .sin-videos');if(sv)sv.hidden=vis>0}
document.querySelectorAll('.fv').forEach(function(b){b.addEventListener('click',function(){redV=b.dataset.red;document.querySelectorAll('.fv').forEach(function(x){x.classList.toggle('on',x===b)});filtrarV()})});
var bv=document.getElementById('buscar-video');if(bv)bv.addEventListener('input',filtrarV);
var dir={};document.querySelectorAll('#tabla-videos th.ord').forEach(function(th){th.addEventListener('click',function(){var c=+th.dataset.col,tb=document.querySelector('#tabla-videos tbody');dir[c]=!dir[c];
Array.prototype.slice.call(tb.rows).filter(function(f){return f.dataset.red}).sort(function(a,b){var x=a.cells[c].dataset.v,y=b.cells[c].dataset.v,nx=parseFloat(x),ny=parseFloat(y),r=(!isNaN(nx)&&!isNaN(ny))?nx-ny:String(x).localeCompare(String(y));return dir[c]?-r:r}).forEach(function(f){tb.appendChild(f)})})});
</script></body></html>"""
