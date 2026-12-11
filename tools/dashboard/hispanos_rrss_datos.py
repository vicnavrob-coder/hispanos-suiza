"""
Datos de redes sociales de HispanosEnSuiza para el dashboard (Facebook, Instagram, TikTok)
y registro diario para llevar el control de los vídeos y de los seguidores.

Compatible con Python 3.8. Solo lectura de las APIs (no publica nada).
Historial: data/hispanos_rrss_historial.json (una foto por día, se guardan 180 días).
"""
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta


def _paralelo(funcion, elementos, hilos=10):
    """Aplica `funcion` a cada elemento con varias peticiones a la vez (la Graph API va lenta de una en una)."""
    elementos = list(elementos)
    if not elementos:
        return []
    with ThreadPoolExecutor(max_workers=min(hilos, len(elementos))) as ex:
        return list(ex.map(funcion, elementos))

GRAPH = "https://graph.facebook.com/v18.0"
GIST_ID = "7313e3a55b8f6b3c74d19427fb1f30a2"
TIKTOK_USUARIO = "hispanosensuiza"
HISTORIAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "hispanos_rrss_historial.json")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"


def _leer_env():
    env = {}
    ruta = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".env.local"))
    if os.path.exists(ruta):
        for l in open(ruta, encoding="utf-8"):
            l = l.strip()
            if l and not l.startswith("#") and "=" in l:
                k, v = l.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def _get(url, timeout=20, intentos=3):
    """GET JSON con reintentos ante cortes o tiempos agotados. Devuelve (datos, error)."""
    import time as _t
    error = None
    for i in range(intentos):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r), None
        except urllib.error.HTTPError as e:
            try:
                msg = json.loads(e.read()).get("error", {}).get("message", "")
            except Exception:
                msg = str(e)
            error = "HTTP %s: %s" % (e.code, msg[:160])
            if e.code < 500 and e.code != 429:
                return None, error  # error definitivo (permiso, parámetro...): no reintentar
        except Exception as e:
            error = str(e)[:160]
        _t.sleep(2 * (i + 1))
    return None, error


def _graph(path, token):
    sep = "&" if "?" in path else "?"
    return _get("%s/%s%saccess_token=%s" % (GRAPH, path, sep, token))


def _paginar(path, token, maximo=200):
    """Recorre la paginación de la Graph API hasta `maximo` elementos."""
    datos, url = [], "%s/%s%saccess_token=%s" % (GRAPH, path, "&" if "?" in path else "?", token)
    error = None
    while url and len(datos) < maximo:
        d, error = _get(url)
        if not d:
            break
        datos.extend(d.get("data", []))
        url = (d.get("paging") or {}).get("next")
    return datos[:maximo], error


def _primera_linea(texto, n=90):
    t = (texto or "").strip().split("\n")[0].strip()
    return t if len(t) <= n else t[: n - 1] + "…"


def _adjunto(p, campo):
    for a in ((p.get("attachments") or {}).get("data") or []):
        if a.get(campo):
            return a[campo]
    return ""


def _tipo_fb(p):
    tipos = {"photo": "foto", "video": "vídeo", "video_inline": "vídeo", "video_autoplay": "vídeo", "album": "álbum", "share": "enlace", "link": "enlace", "event": "evento"}
    for a in ((p.get("attachments") or {}).get("data") or []):
        t = (a.get("media_type") or a.get("type") or "").lower()
        if t:
            return tipos.get(t, t)
    return "texto"


# ─── Estadísticas de cuenta (alcance, vistas, seguidores…) ───────────────────

def _serie_insights(obj_id, metricas, token, dias=56, extra=""):
    """Series diarias {metrica: [[fecha, valor], ...]} de los últimos `dias` días. Pide cada métrica por separado
    para que una que Meta haya retirado no tumbe las demás."""
    import time as _t
    hasta = int(_t.time())
    desde = hasta - dias * 86400
    series, errores = {}, {}
    respuestas = _paralelo(lambda m: _graph("%s/insights?metric=%s&period=day&since=%d&until=%d%s" % (obj_id, m, desde, hasta, extra), token), metricas)
    for m, (d, err) in zip(metricas, respuestas):
        try:
            series[m] = [[v["end_time"][:10], v.get("value") or 0] for v in d["data"][0]["values"]]
        except Exception:
            errores[m] = err or "sin datos"
    return series, errores


def _total_ig(ig_id, metrica, token, desde, hasta):
    d, err = _graph("%s/insights?metric=%s&period=day&metric_type=total_value&since=%d&until=%d" % (ig_id, metrica, desde, hasta), token)
    try:
        return d["data"][0]["total_value"]["value"], None
    except Exception:
        return None, err or "sin datos"


FB_METRICAS = ["page_media_view", "page_total_media_view_unique", "page_post_engagements", "page_views_total",
               "page_daily_follows_unique", "page_video_views"]
IG_TOTALES = ["views", "reach", "profile_views", "accounts_engaged", "total_interactions", "website_clicks", "likes", "comments", "shares", "saves"]


def _cuenta_instagram(ig_id, token):
    """Totales de 28 días (y los 28 anteriores) + series diarias de alcance y seguidores nuevos."""
    import time as _t
    ahora = int(_t.time())
    c = {"actual": {}, "anterior": {}, "series": {}, "errores": {}}
    actual = _paralelo(lambda m: _total_ig(ig_id, m, token, ahora - 28 * 86400, ahora), IG_TOTALES)
    anterior = _paralelo(lambda m: _total_ig(ig_id, m, token, ahora - 56 * 86400, ahora - 28 * 86400), IG_TOTALES)
    for m, (val, err), (val_ant, _) in zip(IG_TOTALES, actual, anterior):
        c["actual"][m], c["anterior"][m] = val, val_ant
        if err:
            c["errores"][m] = err
    c["series"], err2 = _serie_insights(ig_id, ["reach", "follower_count"], token, dias=28)
    c["errores"].update(err2)
    return c


# ─── Facebook ────────────────────────────────────────────────────────────────

def recoger_facebook(token, page_id):
    fb = {"ok": False, "error": None, "seguidores": 0, "nombre": "", "posts": [], "videos": []}
    if not token or not page_id:
        fb["error"] = "Falta META_PAGE_ACCESS_TOKEN o META_PAGE_ID"
        return fb
    pagina, err = _graph("%s?fields=name,fan_count,followers_count,link" % page_id, token)
    if not pagina:
        fb["error"] = err
        return fb
    fb.update(ok=True, nombre=pagina.get("name", ""), seguidores=pagina.get("followers_count") or pagina.get("fan_count") or 0)

    campos = "id,created_time,message,story,permalink_url,shares,attachments{media_type,type,title,description},reactions.summary(true).limit(0),comments.summary(true).limit(0)"
    posts, err = _paginar("%s/posts?fields=%s,insights.metric(post_media_view,post_total_media_view_unique,post_clicks)&limit=50" % (page_id, campos), token, 100)
    if not posts and err:  # sin permiso de estadísticas: sin vistas ni alcance por publicación
        posts, _ = _paginar("%s/posts?fields=%s&limit=50" % (page_id, campos), token, 100)
    for p in posts:
        ins = {i.get("name"): ((i.get("values") or [{}])[0].get("value")) for i in ((p.get("insights") or {}).get("data") or [])}
        fb["posts"].append({
            "red": "facebook", "id": p["id"], "fecha": p.get("created_time", ""),
            "texto": _primera_linea(p.get("message") or _adjunto(p, "description") or _adjunto(p, "title") or p.get("story")),
            "url": p.get("permalink_url", ""), "tipo": _tipo_fb(p),
            "reacciones": ((p.get("reactions") or {}).get("summary") or {}).get("total_count", 0),
            "comentarios": ((p.get("comments") or {}).get("summary") or {}).get("total_count", 0),
            "compartidos": (p.get("shares") or {}).get("count", 0),
            "vistas": ins.get("post_media_view"), "clics": ins.get("post_clicks"),
        })
    fb["cuenta"] = {}
    fb["cuenta"]["series"], fb["cuenta"]["errores"] = _serie_insights(page_id, FB_METRICAS, token)

    videos, _ = _paginar("%s/videos?fields=id,created_time,description,title,length,permalink_url,likes.summary(true).limit(0),comments.summary(true).limit(0)&limit=50" % page_id, token, 200)
    for v in videos:
        url = v.get("permalink_url", "")
        if url.startswith("/"):
            url = "https://www.facebook.com" + url
        fb["videos"].append({
            "red": "facebook", "id": v["id"], "fecha": v.get("created_time", ""),
            "texto": _primera_linea(v.get("description") or v.get("title")), "url": url,
            "duracion": round(v.get("length") or 0),
            "likes": ((v.get("likes") or {}).get("summary") or {}).get("total_count", 0),
            "comentarios": ((v.get("comments") or {}).get("summary") or {}).get("total_count", 0),
            "vistas": None,
        })
    # Visualizaciones de vídeo: necesitan el permiso read_insights
    if fb["videos"]:
        ins, err = _graph("%s/video_insights?metric=total_video_views" % fb["videos"][0]["id"], token)
        fb["permiso_vistas"] = bool(ins and ins.get("data")) or not (err or "").startswith("HTTP 403")
        if fb["permiso_vistas"]:
            def _vistas_video(v):
                # Vídeos normales: total_video_views · Reels: blue_reels_play_count / fb_reels_total_plays
                for metrica in ("total_video_views", "blue_reels_play_count", "fb_reels_total_plays"):
                    d, _ = _graph("%s/video_insights?metric=%s" % (v["id"], metrica), token)
                    try:
                        valor = d["data"][0]["values"][0]["value"]
                    except Exception:
                        continue
                    if valor:
                        v["vistas"] = valor
                        break
            _paralelo(_vistas_video, fb["videos"])
    return fb


# ─── Instagram ───────────────────────────────────────────────────────────────

def recoger_instagram(token, ig_id):
    ig = {"ok": False, "error": None, "seguidores": 0, "usuario": "", "total": 0, "posts": [], "videos": [], "permiso_vistas": False}
    if not token or not ig_id:
        ig["error"] = "Falta META_PAGE_ACCESS_TOKEN o META_IG_USER_ID"
        return ig
    cuenta, err = _graph("%s?fields=username,followers_count,media_count" % ig_id, token)
    if not cuenta:
        ig["error"] = err
        return ig
    ig.update(ok=True, usuario=cuenta.get("username", ""), seguidores=cuenta.get("followers_count", 0), total=cuenta.get("media_count", 0))

    media, _ = _paginar("%s/media?fields=id,media_type,media_product_type,timestamp,caption,permalink,thumbnail_url,like_count,comments_count&limit=50" % ig_id, token, 200)
    # ¿Hay permiso para las visualizaciones (instagram_manage_insights)?
    if media:
        d, _ = _graph("%s/insights?metric=views,reach" % media[0]["id"], token)
        ig["permiso_vistas"] = bool(d and d.get("data"))
    if ig["permiso_vistas"]:
        ig["cuenta"] = _cuenta_instagram(ig_id, token)
    estadisticas = _paralelo(lambda m: _graph("%s/insights?metric=views,reach,saved,shares" % m["id"], token)[0], media) \
        if ig["permiso_vistas"] else [None] * len(media)
    for m, d in zip(media, estadisticas):
        item = {
            "red": "instagram", "id": m["id"], "fecha": m.get("timestamp", ""),
            "texto": _primera_linea(m.get("caption")), "texto_completo": m.get("caption") or "", "url": m.get("permalink", ""),
            "tipo": "reel" if m.get("media_type") == "VIDEO" else ("carrusel" if m.get("media_type") == "CAROUSEL_ALBUM" else "imagen"),
            "reacciones": m.get("like_count", 0), "comentarios": m.get("comments_count", 0), "compartidos": None,
            "vistas": None, "alcance": None, "guardados": None,
        }
        if d:
            for met in (d or {}).get("data", []):
                val = (met.get("values") or [{}])[0].get("value")
                clave = {"views": "vistas", "reach": "alcance", "saved": "guardados", "shares": "compartidos"}.get(met.get("name"))
                if clave:
                    item[clave] = val
        ig["posts"].append(item)
        if m.get("media_type") == "VIDEO":
            v = {"red": "instagram", "id": m["id"], "fecha": item["fecha"], "texto": item["texto"], "url": item["url"],
                 "duracion": None, "likes": item["reacciones"], "comentarios": item["comentarios"],
                 "vistas": None, "alcance": None, "guardados": None, "compartidos": None}
            v.update(vistas=item["vistas"], alcance=item["alcance"], guardados=item["guardados"], compartidos=item["compartidos"])
            ig["videos"].append(v)
    return ig


# ─── TikTok (perfil público) ─────────────────────────────────────────────────

def recoger_tiktok(usuario=TIKTOK_USUARIO):
    """Perfil público de TikTok (sin app aprobada no hay estadísticas por vídeo). Lee el JSON que la página
    trae incrustado; si TikTok cambia el formato, cae a buscar los números en el HTML."""
    tt = {"ok": False, "error": None, "usuario": usuario, "nombre": "", "seguidores": 0, "siguiendo": 0, "me_gusta": 0,
          "videos": 0, "bio": "", "enlace": "", "creada": "", "privada": False, "verificada": False,
          "url": "https://www.tiktok.com/@%s" % usuario, "leido": datetime.now().isoformat(timespec="minutes")}
    try:
        req = urllib.request.Request(tt["url"], headers={"User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9"})
        html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
        m = re.search(r'<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>', html, re.S)
        info = None
        if m:
            try:
                info = json.loads(m.group(1))["__DEFAULT_SCOPE__"]["webapp.user-detail"]["userInfo"]
            except Exception:
                info = None
        if info and (info.get("user") or {}).get("uniqueId", "").lower() == usuario.lower():
            u, st = info["user"], info.get("stats") or {}
            creada = u.get("createTime")
            tt.update(ok=True, nombre=u.get("nickname", ""), seguidores=st.get("followerCount", 0), siguiendo=st.get("followingCount", 0),
                      me_gusta=st.get("heartCount") or st.get("heart") or 0, videos=st.get("videoCount", 0),
                      bio=u.get("signature", ""), enlace=((u.get("bioLink") or {}).get("link") or ""),
                      creada=datetime.fromtimestamp(creada).strftime("%Y-%m-%d") if creada else "",
                      privada=bool(u.get("privateAccount")), verificada=bool(u.get("verified")))
            return tt
        if not re.search(r'"uniqueId":"%s"' % re.escape(usuario), html):
            tt["error"] = "No se encontró el perfil en la página pública de TikTok"
            return tt

        def num(clave):
            r = re.search(r'"%s":(\d+)' % clave, html)
            return int(r.group(1)) if r else 0
        bio = re.search(r'"signature":"((?:[^"\\]|\\.)*)"', html)
        tt.update(ok=True, seguidores=num("followerCount"), siguiendo=num("followingCount"),
                  me_gusta=num("heartCount") or num("heart"), videos=num("videoCount"),
                  bio=json.loads('"%s"' % bio.group(1)) if bio else "")
    except Exception as e:
        tt["error"] = str(e)[:160]
    return tt


# ─── YouTube (página pública + feed RSS, sin necesidad de permisos) ───────────

YT_CANAL = "UCcOWIP__fmqrPmoXMiiEF8Q"
YT_USUARIO = "hispanosensuizach"


CRED_NEXUS = r"D:\nexus_tools\credenciales\hispanos"


def _youtube_api():
    """Datos completos del canal con el token de solo lectura de Nexus (incluye vídeos privados y sus estadísticas)."""
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    creds = Credentials.from_authorized_user_file(os.path.join(CRED_NEXUS, "youtube_token.json"))
    if not creds.valid:
        creds.refresh(Request())
    api = build("youtube", "v3", credentials=creds, cache_discovery=False)
    ch = api.channels().list(part="snippet,statistics,contentDetails", mine=True).execute()["items"][0]
    st = ch.get("statistics", {})
    yt = {"ok": True, "error": None, "via": "api", "usuario": ch["snippet"].get("customUrl") or "@" + YT_USUARIO, "canal": ch["id"],
          "nombre": ch["snippet"].get("title", ""), "descripcion": ch["snippet"].get("description", ""),
          "suscriptores": int(st.get("subscriberCount", 0)), "vistas_totales": int(st.get("viewCount", 0)),
          "url": "https://www.youtube.com/" + (ch["snippet"].get("customUrl") or "@" + YT_USUARIO), "videos": []}
    up = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    ids, tok = [], None
    while True:
        r = api.playlistItems().list(part="contentDetails", playlistId=up, maxResults=50, pageToken=tok).execute()
        ids += [i["contentDetails"]["videoId"] for i in r.get("items", [])]
        tok = r.get("nextPageToken")
        if not tok:
            break
    for i in range(0, len(ids), 50):
        for v in api.videos().list(part="snippet,statistics,status,contentDetails", id=",".join(ids[i:i + 50])).execute().get("items", []):
            s2 = v.get("statistics", {})
            yt["videos"].append({"red": "youtube", "id": v["id"], "fecha": v["snippet"]["publishedAt"], "texto": _primera_linea(v["snippet"]["title"]),
                                 "url": "https://www.youtube.com/shorts/" + v["id"], "duracion": None,
                                 "likes": int(s2.get("likeCount", 0)), "comentarios": int(s2.get("commentCount", 0)), "vistas": int(s2.get("viewCount", 0)),
                                 "privacidad": v["status"]["privacyStatus"], "programado": v["status"].get("publishAt"), "short": True})
    yt["videos"].sort(key=lambda v: v["fecha"], reverse=True)
    yt["num_videos"] = len(yt["videos"])
    yt["publicos"] = sum(1 for v in yt["videos"] if v["privacidad"] == "public")
    yt["programados"] = sum(1 for v in yt["videos"] if v["privacidad"] != "public" and v.get("programado"))
    yt["privados"] = yt["num_videos"] - yt["publicos"] - yt["programados"]
    return yt


def recoger_youtube():
    try:
        return _youtube_api()
    except Exception as e:  # sin credenciales de Nexus o sin red: se lee la página pública
        error_api = str(e)[:120]
    yt = recoger_youtube_publico()
    yt["via"] = "pagina publica"
    yt["error_api"] = error_api
    return yt


def recoger_youtube_publico():
    yt = {"ok": False, "error": None, "usuario": "@" + YT_USUARIO, "canal": YT_CANAL, "nombre": "", "suscriptores": None,
          "num_videos": 0, "descripcion": "", "videos": [], "url": "https://www.youtube.com/@" + YT_USUARIO}
    try:
        req = urllib.request.Request(yt["url"], headers={"User-Agent": UA, "Accept-Language": "es-ES,es;q=0.9", "Cookie": "SOCS=CAI; CONSENT=YES+1"})
        html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
        m = re.search(r"var ytInitialData = (\{.*?\});</script>", html)
        if m:
            data = m.group(1)
            textos = re.findall(r'"content":"([^"]{1,80})"', data)
            yt["nombre"] = textos[0] if textos else ""
            for t in textos:
                sm = re.match(r"([\d.,]+)\s*(mil|M)?\s*suscriptor", t)
                if sm:
                    num = float(sm.group(1).replace(".", "").replace(",", "."))
                    yt["suscriptores"] = int(num * (1000 if sm.group(2) == "mil" else 1000000 if sm.group(2) == "M" else 1))
                vm = re.match(r"([\d.,]+)\s*v[ií]deos?", t)
                if vm:
                    yt["num_videos"] = int(vm.group(1).replace(".", "").replace(",", ""))
            d = re.search(r'"description":"([^"]*)"', data)
            yt["descripcion"] = d.group(1) if d else ""
        # Vídeos (últimos 15) con visualizaciones y me gusta desde el feed RSS público
        req = urllib.request.Request("https://www.youtube.com/feeds/videos.xml?channel_id=" + YT_CANAL, headers={"User-Agent": UA})
        xml = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "ignore")
        for entrada in re.findall(r"<entry>(.*?)</entry>", xml, re.S):
            g = lambda pat: (re.search(pat, entrada, re.S) or [None, ""])[1]
            vid = g(r"<yt:videoId>(.*?)</yt:videoId>")
            vistas = g(r'<media:statistics views="(\d+)"')
            likes = g(r'<media:starRating count="(\d+)"')
            yt["videos"].append({
                "red": "youtube", "id": vid, "fecha": g(r"<published>(.*?)</published>"),
                "texto": _primera_linea(g(r"<title>(.*?)</title>")), "url": "https://www.youtube.com/watch?v=" + vid,
                "duracion": None, "likes": int(likes) if likes else 0, "comentarios": None,
                "vistas": int(vistas) if vistas else None,
                "short": "/shorts/" in entrada,
            })
        yt["num_videos"] = max(yt["num_videos"], len(yt["videos"]))
        yt["ok"] = True
    except Exception as e:
        yt["error"] = str(e)[:160]
    return yt

# ─── Web: comentarios traídos y publicaciones automáticas ────────────────────

def recoger_web():
    web = {"ok": False, "comentarios": [], "ultima_sync": None, "historias": []}
    d, err = _get("https://api.github.com/gists/%s" % GIST_ID)
    if not d:
        web["error"] = err
        return web
    files = d.get("files", {})
    try:
        sc = json.loads(files["social-comments.json"]["content"])
        web["comentarios"] = sc.get("comments", [])
        web["ultima_sync"] = sc.get("lastSynced")
    except Exception:
        pass
    try:
        h = json.loads(files["historias-comunidad.json"]["content"])
        h = h if isinstance(h, list) else h.get("historias", [])
        for x in sorted(h, key=lambda x: x.get("createdAt", ""), reverse=True)[:15]:
            sp = x.get("socialPosts") or {}
            web["historias"].append({
                "fecha": x.get("createdAt", ""), "titulo": x.get("titulo", ""), "slug": x.get("slug", ""),
                "facebook": (sp.get("facebook") or {}).get("url"), "instagram": (sp.get("instagram") or {}).get("url"),
            })
    except Exception:
        pass
    web["ok"] = True
    return web


# ─── Historial diario (control) ──────────────────────────────────────────────

def actualizar_historial(fb, ig, tt, yt=None):
    """Guarda la foto de hoy y devuelve el historial completo {fecha: foto}."""
    try:
        hist = json.load(open(HISTORIAL, encoding="utf-8")) if os.path.exists(HISTORIAL) else {}
    except Exception:
        hist = {}
    hoy = datetime.now().strftime("%Y-%m-%d")
    foto = {
        "seguidores": {"facebook": fb.get("seguidores", 0), "instagram": ig.get("seguidores", 0), "tiktok": tt.get("seguidores", 0), "youtube": (yt or {}).get("suscriptores") or 0},
        "videos": {},
    }
    for v in fb.get("videos", []) + ig.get("videos", []) + (yt or {}).get("videos", []):
        foto["videos"]["%s:%s" % (v["red"], v["id"])] = {"likes": v.get("likes", 0), "comentarios": v.get("comentarios", 0), "vistas": v.get("vistas")}
    if fb.get("ok") or ig.get("ok"):
        hist[hoy] = foto
    limite = (datetime.now() - timedelta(days=180)).strftime("%Y-%m-%d")
    hist = {k: v for k, v in hist.items() if k >= limite}
    try:
        os.makedirs(os.path.dirname(HISTORIAL), exist_ok=True)
        json.dump(hist, open(HISTORIAL, "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass
    return hist


def estado_api_tiktok():
    """Estado de la publicación por API en TikTok según los ficheros de Nexus (no llama a TikTok ni toca tokens)."""
    try:
        app = json.load(open(os.path.join(CRED_NEXUS, "tiktok_app.json"), encoding="utf-8"))
        tok = json.load(open(os.path.join(CRED_NEXUS, "tiktok_token.json"), encoding="utf-8"))
        produccion = app.get("produccion_estado") or ""
        try:  # el LEEME de Nexus es lo más reciente
            leeme = open(os.path.join(CRED_NEXUS, "LEEME.md"), encoding="utf-8").read()
            m = re.search(r"enviada a revisi[oó]n el ([\d\w-]+)", leeme)
            if m:
                produccion = "en revisión desde el " + m.group(1) + " (TikTok tarda 3-7 días)"
        except OSError:
            pass
        return {"conectada": bool(tok.get("refresh_token")), "permisos": tok.get("scope", ""), "produccion": produccion}
    except Exception as e:
        return {"conectada": False, "error": str(e)[:120]}


def recoger_rrss():
    """Punto de entrada: todo lo que necesita el dashboard."""
    env = _leer_env()
    token = env.get("META_PAGE_ACCESS_TOKEN", "")
    fb = recoger_facebook(token, env.get("META_PAGE_ID", ""))
    ig = recoger_instagram(token, env.get("META_IG_USER_ID", ""))
    tt = recoger_tiktok()
    tt["api"] = estado_api_tiktok()
    yt = recoger_youtube()
    web = recoger_web()
    hist = actualizar_historial(fb, ig, tt, yt)
    return {"facebook": fb, "instagram": ig, "tiktok": tt, "youtube": yt, "web": web, "historial": hist,
            "generado": datetime.now().isoformat()}


if __name__ == "__main__":
    d = recoger_rrss()
    fb, ig, tt, web = d["facebook"], d["instagram"], d["tiktok"], d["web"]
    print("Facebook :", "OK" if fb["ok"] else fb["error"], "| seguidores", fb["seguidores"], "| posts", len(fb["posts"]), "| vídeos", len(fb["videos"]), "| vistas:", "sí" if fb.get("permiso_vistas") else "sin permiso")
    print("Instagram:", "OK" if ig["ok"] else ig["error"], "| seguidores", ig["seguidores"], "| publicaciones", ig["total"], "| reels", len(ig["videos"]), "| vistas:", "sí" if ig["permiso_vistas"] else "sin permiso")
    print("TikTok   :", "OK" if tt["ok"] else tt["error"], "| seguidores", tt["seguidores"], "| vídeos", tt["videos"], "| me gusta", tt["me_gusta"])
    print("Web      :", "OK" if web["ok"] else web.get("error"), "| comentarios", len(web["comentarios"]), "| historias", len(web["historias"]))
    print("Historial:", len(d["historial"]), "días")
