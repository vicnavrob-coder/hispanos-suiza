"""
HTML de las pestañas 'Redes' y 'Vídeos' del dashboard de HispanosEnSuiza.
Usa los datos de hispanos_rrss_datos.recoger_rrss(). Compatible con Python 3.8.
"""
import html as _html
from datetime import datetime, timedelta

COLORES = {"facebook": "#1877f2", "instagram": "#e1306c", "tiktok": "#25f4ee"}
NOMBRES = {"facebook": "Facebook", "instagram": "Instagram", "tiktok": "TikTok"}
ICONOS = {"facebook": "📘", "instagram": "📸", "tiktok": "🎵"}
PERFILES = {
    "facebook": "https://www.facebook.com/1264239076783291",
    "instagram": "https://www.instagram.com/hispanosensuiza",
    "tiktok": "https://www.tiktok.com/@hispanosensuiza",
}


def _e(t):
    return _html.escape(str(t if t is not None else ""))


def _fecha(s, con_hora=True):
    if not s:
        return "—"
    try:
        d = datetime.fromisoformat(str(s).replace("Z", "+00:00").replace("+0000", "+00:00"))
        d = d.astimezone() if d.tzinfo else d
        return d.strftime("%d/%m/%Y %H:%M" if con_hora else "%d/%m/%Y")
    except Exception:
        return str(s)[:16]


def _dt(s):
    try:
        d = datetime.fromisoformat(str(s).replace("Z", "+00:00").replace("+0000", "+00:00"))
        return d.replace(tzinfo=None) if d.tzinfo is None else d.astimezone().replace(tzinfo=None)
    except Exception:
        return None


def _n(v):
    return "—" if v is None else "{:,}".format(v).replace(",", ".")


def _delta(actual, anterior):
    if anterior is None:
        return '<span style="color:var(--text-muted)">sin histórico aún</span>'
    d = actual - anterior
    color = "var(--accent-green)" if d > 0 else ("var(--accent-red)" if d < 0 else "var(--text-muted)")
    signo = "+" if d > 0 else ""
    return '<span style="color:%s;font-weight:700">%s%s</span> en 7 días' % (color, signo, _n(d))


def _valor_hace(hist, dias, red):
    """Seguidores de `red` hace `dias` días (la foto más cercana anterior)."""
    objetivo = (datetime.now() - timedelta(days=dias)).strftime("%Y-%m-%d")
    fechas = sorted(k for k in hist if k <= objetivo)
    if not fechas:
        return None
    return (hist[fechas[-1]].get("seguidores") or {}).get(red)


def _grafica_seguidores(hist):
    fechas = sorted(hist)[-90:]
    if len(fechas) < 2:
        return ('<p style="color:var(--text-muted);text-align:center;padding:28px 0">'
                'La gráfica se irá llenando: el dashboard guarda una foto de los seguidores cada día que se abre.</p>')
    ancho, alto, m = 900, 220, 30
    lineas, leyenda = "", ""
    for red in ("facebook", "instagram", "tiktok"):
        vals = [(hist[f].get("seguidores") or {}).get(red, 0) or 0 for f in fechas]
        mx, mn = max(vals), min(vals)
        rango = (mx - mn) or 1
        pts = []
        for i, v in enumerate(vals):
            x = m + i * (ancho - 2 * m) / max(1, len(vals) - 1)
            y = alto - m - (v - mn) / rango * (alto - 2 * m)
            pts.append("%.1f,%.1f" % (x, y))
        lineas += '<polyline fill="none" stroke="%s" stroke-width="3" points="%s"/>' % (COLORES[red], " ".join(pts))
        leyenda += '<span style="margin-right:18px"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:%s;margin-right:6px"></span>%s: %s → %s</span>' % (
            COLORES[red], NOMBRES[red], _n(vals[0]), _n(vals[-1]))
    return ('<svg viewBox="0 0 %d %d" style="width:100%%;height:auto">%s</svg>'
            '<div style="font-size:13px;color:var(--text-muted);margin-top:8px">%s · del %s al %s (escala propia por red)</div>') % (
        ancho, alto, lineas, leyenda, _fecha(fechas[0], False), _fecha(fechas[-1], False))


def _barras(valores, etiquetas, color):
    mx = max(valores) if valores and max(valores) else 1
    cols = ""
    for v, et in zip(valores, etiquetas):
        h = max(4, int(v / mx * 110))
        cols += ('<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">'
                 '<div style="font-size:11px;color:var(--text-muted)">%s</div>'
                 '<div style="width:100%%;max-width:34px;height:%dpx;background:%s;border-radius:4px 4px 0 0"></div>'
                 '<div style="font-size:10px;color:var(--text-muted);white-space:nowrap">%s</div></div>') % (v or "", h, color if v else "rgba(148,163,184,.25)", et)
    return '<div style="display:flex;align-items:flex-end;gap:6px;height:160px">%s</div>' % cols


def _kpi(titulo, valor, nota, color=""):
    return ('<div class="kpi-card %s"><div class="kpi-header"><span class="kpi-label">%s</span></div>'
            '<div class="kpi-value">%s</div><div class="kpi-comparison">%s</div></div>') % (color, titulo, valor, nota)


def _aviso(texto, tipo="warning"):
    color = {"warning": "245,158,11", "error": "239,68,68", "info": "59,130,246"}[tipo]
    return ('<div style="background:rgba(%s,.12);border:1px solid rgba(%s,.4);border-radius:12px;padding:14px 18px;'
            'margin-bottom:20px;font-size:14px;line-height:1.5">%s</div>') % (color, color, texto)


# ─── Pestaña REDES ───────────────────────────────────────────────────────────

def redes_tab_html(rrss):
    if not rrss:
        return '<div id="social" class="tab-content">%s</div>' % _aviso("No se han podido recoger los datos de redes.", "error")
    fb, ig, tt, web, hist = rrss["facebook"], rrss["instagram"], rrss["tiktok"], rrss["web"], rrss.get("historial") or {}
    hace30 = datetime.now() - timedelta(days=30)

    avisos = ""
    for red, d in (("facebook", fb), ("instagram", ig), ("tiktok", tt)):
        if not d.get("ok"):
            avisos += _aviso("⚠️ <b>%s</b>: no se han podido leer los datos (%s)." % (NOMBRES[red], _e(d.get("error"))), "error")
    if tt.get("ok") and not tt.get("videos"):
        avisos += _aviso("🎵 <b>TikTok @hispanosensuiza</b> existe pero está vacío: 0 vídeos y %s. Sube el primer vídeo y pon la biografía con el enlace a hispanosensuiza.ch." % (
            "sin biografía" if not tt.get("bio") else "biografía puesta"))

    # Tarjetas por red
    tarjetas = ""
    for red, d in (("facebook", fb), ("instagram", ig), ("tiktok", tt)):
        if red == "tiktok":
            filas = ("<div class=\"stat-row\"><span class=\"stat-label\">Vídeos</span><span class=\"stat-value\">%s</span></div>"
                     "<div class=\"stat-row\"><span class=\"stat-label\">Me gusta totales</span><span class=\"stat-value\">%s</span></div>"
                     "<div class=\"stat-row\"><span class=\"stat-label\">Biografía</span><span class=\"stat-value\">%s</span></div>") % (
                _n(d.get("videos", 0)), _n(d.get("me_gusta", 0)), "✅" if d.get("bio") else "❌ falta")
        else:
            posts = d.get("posts", [])
            mes = [p for p in posts if (_dt(p["fecha"]) or datetime.min) >= hace30]
            inter = sum((p.get("reacciones") or 0) + (p.get("comentarios") or 0) + (p.get("compartidos") or 0) for p in mes)
            filas = ("<div class=\"stat-row\"><span class=\"stat-label\">Publicaciones (30 días)</span><span class=\"stat-value\">%s</span></div>"
                     "<div class=\"stat-row\"><span class=\"stat-label\">Interacciones (30 días)</span><span class=\"stat-value\">%s</span></div>"
                     "<div class=\"stat-row\"><span class=\"stat-label\">Media por publicación</span><span class=\"stat-value\">%s</span></div>"
                     "<div class=\"stat-row\"><span class=\"stat-label\">Vídeos totales</span><span class=\"stat-value\">%s</span></div>") % (
                _n(len(mes)), _n(inter), ("%.1f" % (inter / len(mes))) if mes else "—", _n(len(d.get("videos", []))))
        tarjetas += ('<div class="card"><div class="card-title" style="color:%s">%s %s</div>'
                     '<div style="text-align:center;padding:16px 0 8px"><div style="font-size:44px;font-weight:900;color:%s">%s</div>'
                     '<div style="color:var(--text-muted);font-weight:600">seguidores</div><div style="font-size:13px;margin-top:6px">%s</div></div>%s'
                     '<a href="%s" target="_blank" style="display:block;text-align:center;margin-top:12px;font-size:13px;color:%s">Abrir perfil →</a></div>') % (
            COLORES[red], ICONOS[red], NOMBRES[red], COLORES[red], _n(d.get("seguidores", 0)),
            _delta(d.get("seguidores", 0), _valor_hace(hist, 7, red)), filas, PERFILES[red], COLORES[red])

    # Últimas publicaciones (todas las redes)
    todas = sorted(fb.get("posts", []) + ig.get("posts", []), key=lambda p: p.get("fecha", ""), reverse=True)[:30]
    filas_pub = ""
    for p in todas:
        filas_pub += ('<tr><td style="white-space:nowrap">%s</td><td>%s</td><td><a href="%s" target="_blank">%s</a></td>'
                      '<td style="text-align:center">%s</td><td style="text-align:center">%s</td><td style="text-align:center">%s</td></tr>') % (
            _fecha(p["fecha"]), "%s %s" % (ICONOS[p["red"]], p.get("tipo", "") or "post"), _e(p.get("url")), _e(p.get("texto") or "(sin texto)"),
            _n(p.get("reacciones")), _n(p.get("comentarios")), _n(p.get("compartidos")))

    # Publicaciones automáticas desde la web
    filas_web = ""
    for h in web.get("historias", []):
        ok = lambda u: ('<a href="%s" target="_blank">✅</a>' % _e(u)) if u else "❌"
        filas_web += '<tr><td style="white-space:nowrap">%s</td><td>%s</td><td style="text-align:center">%s</td><td style="text-align:center">%s</td></tr>' % (
            _fecha(h["fecha"]), _e(h["titulo"]), ok(h.get("facebook")), ok(h.get("instagram")))

    # Comentarios traídos a la web: por día (14 días) y últimos
    com = web.get("comentarios", [])
    dias = [(datetime.now() - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(13, -1, -1)]
    por_dia = [sum(1 for c in com if str(c.get("createdAt", "")).startswith(d)) for d in dias]
    ultimos = ""
    for c in sorted(com, key=lambda c: c.get("createdAt", ""), reverse=True)[:6]:
        ultimos += '<div class="stat-row"><span class="stat-label">%s %s · %s</span><span class="stat-value" style="font-weight:400;max-width:60%%;text-align:right">%s</span></div>' % (
            ICONOS.get(c.get("platform"), "💬"), _e(c.get("authorName")), _fecha(c.get("createdAt")), _e((c.get("message") or "")[:90]))
    sync = web.get("ultima_sync")
    antig = (datetime.now() - _dt(sync)).total_seconds() / 3600 if _dt(sync) else 999

    return '''
        <div id="social" class="tab-content">
            <style>#social a,#videos a{{color:#93c5fd;text-decoration:none}}#social a:hover,#videos a:hover{{text-decoration:underline}}</style>
            {avisos}
            <div class="grid grid-3" style="margin-bottom:24px">{tarjetas}</div>

            <div class="card" style="margin-bottom:24px">
                <div class="card-title">📈 Evolución de seguidores</div>
                {grafica}
            </div>

            <div class="grid grid-2" style="margin-bottom:24px">
                <div class="card">
                    <div class="card-title">💬 Comentarios de redes en la web</div>
                    <div class="stat-row"><span class="stat-label">Última sincronización</span><span class="stat-value" style="color:{color_sync}">{sync} ({antig})</span></div>
                    <div class="stat-row"><span class="stat-label">Comentarios guardados</span><span class="stat-value">{ncom}</span></div>
                    <div style="margin:16px 0 8px;font-size:13px;color:var(--text-muted)">Comentarios por día (14 días)</div>
                    {barras_com}
                    <div style="margin-top:16px">{ultimos}</div>
                </div>
                <div class="card">
                    <div class="card-title">🔁 Historias de la web publicadas en redes</div>
                    <table class="table"><thead><tr><th>Fecha</th><th>Historia</th><th style="text-align:center">FB</th><th style="text-align:center">IG</th></tr></thead>
                    <tbody>{filas_web}</tbody></table>
                    <p style="font-size:12px;color:var(--text-muted);margin-top:10px">Si falta una red, la web la publica sola en la siguiente revisión (como mucho cada 30 min).</p>
                </div>
            </div>

            <div class="card" style="overflow-x:auto">
                <div class="card-title">📰 Últimas publicaciones (Facebook + Instagram)</div>
                <table class="table"><thead><tr><th>Fecha</th><th>Red</th><th>Publicación</th><th style="text-align:center">❤️ Reacciones</th><th style="text-align:center">💬 Coment.</th><th style="text-align:center">🔁 Compart.</th></tr></thead>
                <tbody>{filas_pub}</tbody></table>
            </div>
        </div>
'''.format(avisos=avisos, tarjetas=tarjetas, grafica=_grafica_seguidores(hist),
           color_sync="var(--accent-green)" if antig <= 2 else "var(--accent-amber)",
           sync=_fecha(sync), antig=("hace %.0f h" % antig) if antig < 999 else "nunca", ncom=_n(len(com)),
           barras_com=_barras(por_dia, [d[8:10] + "/" + d[5:7] for d in dias], "#8b5cf6"), ultimos=ultimos or '<p style="color:var(--text-muted)">Sin comentarios.</p>',
           filas_web=filas_web or '<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">Sin historias</td></tr>',
           filas_pub=filas_pub or '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Sin publicaciones</td></tr>')


# ─── Pestaña VÍDEOS ──────────────────────────────────────────────────────────

def videos_tab_html(rrss):
    if not rrss:
        return '<div id="videos" class="tab-content">%s</div>' % _aviso("No se han podido recoger los datos de vídeos.", "error")
    fb, ig, tt, hist = rrss["facebook"], rrss["instagram"], rrss["tiktok"], rrss.get("historial") or {}
    videos = sorted(fb.get("videos", []) + ig.get("videos", []), key=lambda v: v.get("fecha", ""), reverse=True)
    ahora = datetime.now()

    def en_dias(v, d):
        f = _dt(v.get("fecha"))
        return bool(f and f >= ahora - timedelta(days=d))

    # Foto anterior para ver la evolución de cada vídeo
    fechas = sorted(hist)
    hoy = ahora.strftime("%Y-%m-%d")
    anteriores = [f for f in fechas if f < hoy]
    previa = hist[anteriores[-1]]["videos"] if anteriores else {}

    likes = sum(v.get("likes") or 0 for v in videos)
    coment = sum(v.get("comentarios") or 0 for v in videos)
    vistas = [v.get("vistas") for v in videos if v.get("vistas") is not None]
    hay_permiso = fb.get("permiso_vistas") or ig.get("permiso_vistas")

    kpis = "".join([
        _kpi("Vídeos subidos", _n(len(videos)), "FB %s · IG %s · TikTok %s" % (_n(len(fb.get("videos", []))), _n(len(ig.get("videos", []))), _n(tt.get("videos", 0))), "blue"),
        _kpi("Últimos 7 días", _n(sum(1 for v in videos if en_dias(v, 7))), "%s en 30 días" % _n(sum(1 for v in videos if en_dias(v, 30))), "purple"),
        _kpi("Me gusta", _n(likes), "media %.1f por vídeo" % (likes / len(videos)) if videos else "—", "green"),
        _kpi("Comentarios", _n(coment), "media %.1f por vídeo" % (coment / len(videos)) if videos else "—", "amber"),
        _kpi("Visualizaciones", _n(sum(vistas)) if vistas else "🔒", "de %s vídeos" % len(vistas) if vistas else "falta permiso de Meta"),
    ])

    aviso = ""
    if not hay_permiso:
        aviso = _aviso(
            "🔒 <b>Visualizaciones, alcance, guardados y compartidos</b> no se pueden leer todavía: al token de Meta le faltan los permisos "
            "<code>instagram_manage_insights</code> y <code>read_insights</code>. Para activarlos: "
            "<a href='https://developers.facebook.com/tools/explorer' target='_blank'>Graph API Explorer</a> → app «hispanos» → añadir esos dos permisos → "
            "generar el token de página y guardarlo como META_PAGE_ACCESS_TOKEN. En cuanto esté, esta tabla mostrará las visualizaciones de cada vídeo.", "info")

    # Subidas por semana (12 semanas)
    lunes = ahora - timedelta(days=ahora.weekday())
    semanas, etiquetas = [], []
    for i in range(11, -1, -1):
        ini = (lunes - timedelta(weeks=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        fin = ini + timedelta(days=7)
        semanas.append(sum(1 for v in videos if ini <= (_dt(v.get("fecha")) or datetime.min) < fin))
        etiquetas.append(ini.strftime("%d/%m"))

    # Top 5 por interacción
    top = sorted(videos, key=lambda v: (v.get("likes") or 0) + 2 * (v.get("comentarios") or 0), reverse=True)[:5]
    filas_top = ""
    for v in top:
        filas_top += '<div class="stat-row"><span class="stat-label">%s <a href="%s" target="_blank">%s</a></span><span class="stat-value">❤️ %s · 💬 %s</span></div>' % (
            ICONOS[v["red"]], _e(v.get("url")), _e(v.get("texto") or "(sin texto)"), _n(v.get("likes")), _n(v.get("comentarios")))

    # Tabla completa
    filas = ""
    for v in videos:
        ant = previa.get("%s:%s" % (v["red"], v["id"])) or {}
        dl = (v.get("likes") or 0) - (ant.get("likes") or 0) if ant else None
        evol = ('<span style="color:var(--accent-green);font-weight:700">+%s</span>' % dl) if dl and dl > 0 else ("=" if ant else '<span style="color:var(--text-muted)">nuevo</span>')
        dur = ("%d:%02d" % (v["duracion"] // 60, v["duracion"] % 60)) if v.get("duracion") else "—"
        filas += ('<tr data-red="%s"><td style="white-space:nowrap" data-v="%s">%s</td><td>%s</td><td><a href="%s" target="_blank">%s</a></td>'
                  '<td style="text-align:center">%s</td><td style="text-align:center" data-v="%s">%s</td><td style="text-align:center" data-v="%s">%s</td>'
                  '<td style="text-align:center" data-v="%s">%s</td><td style="text-align:center">%s</td></tr>') % (
            v["red"], _e(v.get("fecha")), _fecha(v.get("fecha")), ICONOS[v["red"]] + " " + NOMBRES[v["red"]], _e(v.get("url")), _e(v.get("texto") or "(sin texto)"),
            dur, v.get("likes") or 0, _n(v.get("likes")), v.get("comentarios") or 0, _n(v.get("comentarios")),
            v.get("vistas") or 0, _n(v.get("vistas")) if v.get("vistas") is not None else "🔒", evol)

    return '''
        <div id="videos" class="tab-content">
            {aviso}
            <div class="grid grid-5" style="margin-bottom:24px">{kpis}</div>
            <div class="grid grid-2" style="margin-bottom:24px">
                <div class="card"><div class="card-title">📅 Vídeos subidos por semana (12 semanas)</div>{barras}</div>
                <div class="card"><div class="card-title">🏆 Los 5 vídeos con más interacción</div>{top}</div>
            </div>
            <div class="card" style="overflow-x:auto">
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px">
                    <div class="card-title" style="margin:0">🎬 Control de vídeos ({nvid})</div>
                    <div>
                        <button class="vf-btn" onclick="filtrarVideos('todos',this)" style="font-weight:700">Todos</button>
                        <button class="vf-btn" onclick="filtrarVideos('facebook',this)">📘 Facebook</button>
                        <button class="vf-btn" onclick="filtrarVideos('instagram',this)">📸 Instagram</button>
                    </div>
                </div>
                <table class="table" id="tabla-videos">
                    <thead><tr>
                        <th onclick="ordenarVideos(0)" style="cursor:pointer">Fecha ↕</th><th>Red</th><th>Vídeo</th><th style="text-align:center">Duración</th>
                        <th onclick="ordenarVideos(4)" style="cursor:pointer;text-align:center">❤️ Me gusta ↕</th>
                        <th onclick="ordenarVideos(5)" style="cursor:pointer;text-align:center">💬 Coment. ↕</th>
                        <th onclick="ordenarVideos(6)" style="cursor:pointer;text-align:center">👁️ Vistas ↕</th>
                        <th style="text-align:center">Desde ayer</th>
                    </tr></thead>
                    <tbody>{filas}</tbody>
                </table>
                <p style="font-size:12px;color:var(--text-muted);margin-top:10px">«Desde ayer» compara con la foto guardada el día anterior que se abrió el dashboard (historial: {ndias} días).</p>
            </div>
            <style>.vf-btn{{background:var(--bg-tertiary,#1e293b);color:inherit;border:1px solid rgba(148,163,184,.3);border-radius:8px;padding:6px 12px;margin-left:4px;cursor:pointer}}</style>
            <script>
            function filtrarVideos(red, b) {{
                document.querySelectorAll('#tabla-videos tbody tr').forEach(function(tr) {{ tr.style.display = (red === 'todos' || tr.dataset.red === red) ? '' : 'none'; }});
                document.querySelectorAll('.vf-btn').forEach(function(x) {{ x.style.fontWeight = ''; }}); b.style.fontWeight = '700';
            }}
            var ordenVideos = {{}};
            function ordenarVideos(col) {{
                var tb = document.querySelector('#tabla-videos tbody'); var filas = Array.prototype.slice.call(tb.rows);
                ordenVideos[col] = !ordenVideos[col];
                filas.sort(function(a, b) {{
                    var x = a.cells[col].dataset.v, y = b.cells[col].dataset.v;
                    var nx = parseFloat(x), ny = parseFloat(y);
                    var r = (!isNaN(nx) && !isNaN(ny)) ? nx - ny : String(x).localeCompare(String(y));
                    return ordenVideos[col] ? -r : r;
                }});
                filas.forEach(function(f) {{ tb.appendChild(f); }});
            }}
            </script>
        </div>
'''.format(aviso=aviso, kpis=kpis, barras=_barras(semanas, etiquetas, "#3b82f6"),
           top=filas_top or '<p style="color:var(--text-muted)">Sin vídeos.</p>', nvid=_n(len(videos)),
           filas=filas or '<tr><td colspan="8" style="text-align:center;color:var(--text-muted)">Sin vídeos</td></tr>', ndias=len(fechas))
