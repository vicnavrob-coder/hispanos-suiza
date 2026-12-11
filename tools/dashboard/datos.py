"""
Recogida de TODOS los datos del proyecto HispanosEnSuiza para el dashboard.
Cada fuente es independiente: si una falla, las demás siguen y el error queda en datos["errores"].
Claves: D:\\hispanos-suiza\\.env.local y tools/dashboard/secretos/google_token.json (ignorados por git).
"""
import json
import os
import time
from datetime import datetime, timedelta
from urllib.parse import quote

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# Sesión con reintentos (cortes de conexión, 429 y errores 5xx) para las APIs externas
S = requests.Session()
S.mount("https://", HTTPAdapter(max_retries=Retry(total=3, connect=3, read=3, backoff_factor=1.5,
                                                  status_forcelist=(429, 500, 502, 503, 504), allowed_methods=None, raise_on_status=False)))

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROYECTO = os.path.abspath(os.path.join(BASE_DIR, "..", ".."))
TOKEN_GOOGLE = os.path.join(BASE_DIR, "secretos", "google_token.json")
GA4 = "properties/557271097"
GSC_SITE = "https://hispanosensuiza.ch/"
SITE = "https://hispanosensuiza.ch"
GIST_PRINCIPAL = "7313e3a55b8f6b3c74d19427fb1f30a2"
GIST_COMPRAS_PLANTILLA = "a0c5d852317cdc395f37e9d4f237bd26"
BREVO_LISTA = 2
LANZAMIENTO = "2026-10-01"


def cargar_env():
    ruta = os.path.join(PROYECTO, ".env.local")
    if os.path.exists(ruta):
        for l in open(ruta, encoding="utf-8"):
            l = l.strip()
            if l and not l.startswith("#") and "=" in l:
                k, v = l.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def _hoy():
    return datetime.now().date()


def _d(dias):
    return (_hoy() - timedelta(days=dias)).strftime("%Y-%m-%d")


# ─── Google (Analytics 4 + Search Console) ───────────────────────────────────

def token_google():
    tok = json.load(open(TOKEN_GOOGLE, encoding="utf-8"))
    r = S.post("https://oauth2.googleapis.com/token", data={
        "client_id": tok["client_id"], "client_secret": tok["client_secret"],
        "refresh_token": tok["refresh_token"], "grant_type": "refresh_token"}, timeout=20)
    r.raise_for_status()
    return r.json()["access_token"]


def _ga(tok, metricas, dims=None, desde=27, hasta=0, limite=100, orden=None):
    body = {"dateRanges": [{"startDate": _d(desde), "endDate": _d(hasta)}],
            "metrics": [{"name": m} for m in metricas], "limit": limite}
    if dims:
        body["dimensions"] = [{"name": d} for d in dims]
    if orden:
        body["orderBys"] = orden
    r = S.post("https://analyticsdata.googleapis.com/v1beta/%s:runReport" % GA4,
                      headers={"Authorization": "Bearer " + tok}, json=body, timeout=30)
    r.raise_for_status()
    filas = []
    for row in r.json().get("rows", []):
        f = {}
        for i, d in enumerate(dims or []):
            f[d] = row["dimensionValues"][i]["value"]
        for i, m in enumerate(metricas):
            v = row["metricValues"][i]["value"]
            try:
                f[m] = float(v) if "." in v else int(v)
            except ValueError:
                f[m] = v
        filas.append(f)
    return filas


def recoger_web(tok):
    w = {}
    tot = lambda filas, m: (filas[0].get(m, 0) if filas else 0)
    m28 = _ga(tok, ["activeUsers", "newUsers", "sessions", "screenPageViews", "bounceRate", "averageSessionDuration", "engagementRate"])
    m28p = _ga(tok, ["activeUsers", "sessions", "screenPageViews"], desde=55, hasta=28)
    m7 = _ga(tok, ["activeUsers", "sessions"], desde=6)
    m7p = _ga(tok, ["activeUsers", "sessions"], desde=13, hasta=7)
    total = _ga(tok, ["totalUsers", "sessions", "screenPageViews"], desde=(_hoy() - datetime.strptime(LANZAMIENTO, "%Y-%m-%d").date()).days)
    w["usuarios_28"] = tot(m28, "activeUsers")
    w["nuevos_28"] = tot(m28, "newUsers")
    w["sesiones_28"] = tot(m28, "sessions")
    w["vistas_28"] = tot(m28, "screenPageViews")
    w["rebote"] = tot(m28, "bounceRate")
    w["duracion"] = tot(m28, "averageSessionDuration")
    w["engagement"] = tot(m28, "engagementRate")
    w["usuarios_28_prev"] = tot(m28p, "activeUsers")
    w["sesiones_28_prev"] = tot(m28p, "sessions")
    w["vistas_28_prev"] = tot(m28p, "screenPageViews")
    w["usuarios_7"] = tot(m7, "activeUsers")
    w["usuarios_7_prev"] = tot(m7p, "activeUsers")
    w["usuarios_total"] = tot(total, "totalUsers")
    w["sesiones_total"] = tot(total, "sessions")
    w["vistas_total"] = tot(total, "screenPageViews")
    w["diario"] = sorted(_ga(tok, ["activeUsers", "newUsers", "sessions", "screenPageViews"], ["date"], desde=89, limite=100), key=lambda f: f["date"])
    w["fuentes"] = _ga(tok, ["sessions", "activeUsers"], ["sessionDefaultChannelGroup"], limite=12, orden=[{"metric": {"metricName": "sessions"}, "desc": True}])
    w["referentes"] = _ga(tok, ["sessions"], ["sessionSource"], limite=12, orden=[{"metric": {"metricName": "sessions"}, "desc": True}])
    w["paises"] = _ga(tok, ["activeUsers"], ["country"], limite=15, orden=[{"metric": {"metricName": "activeUsers"}, "desc": True}])
    w["ciudades"] = _ga(tok, ["activeUsers"], ["city"], limite=12, orden=[{"metric": {"metricName": "activeUsers"}, "desc": True}])
    w["dispositivos"] = _ga(tok, ["activeUsers"], ["deviceCategory"], orden=[{"metric": {"metricName": "activeUsers"}, "desc": True}])
    w["paginas"] = _ga(tok, ["screenPageViews", "activeUsers", "averageSessionDuration"], ["pagePath"], limite=20, orden=[{"metric": {"metricName": "screenPageViews"}, "desc": True}])
    w["eventos"] = _ga(tok, ["eventCount"], ["eventName"], limite=25, orden=[{"metric": {"metricName": "eventCount"}, "desc": True}])
    w["nuevos_vs_recurrentes"] = _ga(tok, ["activeUsers"], ["newVsReturning"])
    try:
        r = S.post("https://analyticsdata.googleapis.com/v1beta/%s:runRealtimeReport" % GA4,
                          headers={"Authorization": "Bearer " + tok}, json={"metrics": [{"name": "activeUsers"}]}, timeout=20)
        rows = r.json().get("rows", [])
        w["tiempo_real"] = int(rows[0]["metricValues"][0]["value"]) if rows else 0
    except Exception:
        w["tiempo_real"] = None
    return w


def _gsc(tok, dims, desde=27, limite=25):
    r = S.post("https://searchconsole.googleapis.com/webmasters/v3/sites/%s/searchAnalytics/query" % quote(GSC_SITE, safe=""),
                      headers={"Authorization": "Bearer " + tok},
                      json={"startDate": _d(desde + 2), "endDate": _d(2), "dimensions": dims, "rowLimit": limite}, timeout=30)
    r.raise_for_status()
    return r.json().get("rows", [])


def recoger_google(tok):
    g = {}
    tot = _gsc(tok, [], limite=1)
    prev = S.post("https://searchconsole.googleapis.com/webmasters/v3/sites/%s/searchAnalytics/query" % quote(GSC_SITE, safe=""),
                         headers={"Authorization": "Bearer " + tok},
                         json={"startDate": _d(57), "endDate": _d(30), "rowLimit": 1}, timeout=30).json().get("rows", [])
    t = tot[0] if tot else {}
    p = prev[0] if prev else {}
    g.update(clics=t.get("clicks", 0), impresiones=t.get("impressions", 0), ctr=t.get("ctr", 0), posicion=t.get("position", 0),
             clics_prev=p.get("clicks", 0), impresiones_prev=p.get("impressions", 0))
    g["diario"] = sorted(_gsc(tok, ["date"], desde=89, limite=100), key=lambda r: r["keys"][0])
    g["consultas"] = _gsc(tok, ["query"], limite=30)
    g["paginas"] = _gsc(tok, ["page"], limite=20)
    g["paises"] = _gsc(tok, ["country"], limite=10)
    return g


# ─── Base de datos (Gist) ────────────────────────────────────────────────────

def _gist(gid):
    r = S.get("https://api.github.com/gists/" + gid, headers={"User-Agent": "hispanos-dashboard"}, timeout=20)
    r.raise_for_status()
    files = r.json().get("files", {})
    out = {}
    for nombre, f in files.items():
        contenido = f.get("content")
        if f.get("truncated") and f.get("raw_url"):
            contenido = S.get(f["raw_url"], timeout=20).text
        try:
            out[nombre] = json.loads(contenido) if contenido else None
        except Exception:
            out[nombre] = None
    return out


def recoger_bd():
    g = _gist(GIST_PRINCIPAL)
    lista = lambda v, clave: (v if isinstance(v, list) else ((v or {}).get(clave) or []))
    bd = {
        "usuarios": lista(g.get("users.json"), "users"),
        "suscriptores": lista(g.get("subscribers.json"), "subscribers"),
        "historias": lista(g.get("historias-comunidad.json"), "historias"),
        "comentarios_redes": (g.get("social-comments.json") or {}).get("comments", []),
        "ultima_sync_redes": (g.get("social-comments.json") or {}).get("lastSynced"),
        "revisor": (g.get("revisor-casos.json") or {}).get("casos", []),
        "uso_herramientas": (g.get("herramientas-uso.json") or {}).get("herramientas", {}),
        "cv_cola": lista(g.get("cv-queue.json"), "items"),
        "cv_gratis": len(((g.get("cv-gratis.json") or {}).get("usados") or {})),
        "unia": lista(g.get("unia-citas.json"), "citas"),
        "referidos": lista(g.get("jose-referidos.json"), "referidos"),
        "archivos": sorted(g.keys()),
    }
    try:
        bd["compras_plantilla"] = _gist(GIST_COMPRAS_PLANTILLA).get("purchases.json") or []
    except Exception:
        bd["compras_plantilla"] = []
    return bd


# ─── Brevo (newsletter) ──────────────────────────────────────────────────────

def recoger_brevo():
    key = os.environ.get("DASHBOARD_BREVO_API_KEY", "")
    if not key:
        raise RuntimeError("Falta DASHBOARD_BREVO_API_KEY")
    h = {"api-key": key, "accept": "application/json"}
    lista = S.get("https://api.brevo.com/v3/contacts/lists/%d" % BREVO_LISTA, headers=h, timeout=20).json()
    camp = S.get("https://api.brevo.com/v3/emailCampaigns?status=sent&limit=10&sort=desc&statistics=globalStats", headers=h, timeout=20).json()
    campanas = []
    for c in camp.get("campaigns", []):
        st = ((c.get("statistics") or {}).get("globalStats") or {})
        campanas.append({"nombre": c.get("name"), "fecha": c.get("sentDate"), "enviados": st.get("sent", 0) or st.get("delivered", 0),
                         "aperturas": st.get("uniqueViews", 0), "clics": st.get("uniqueClicks", 0)})
    correos, off = [], 0
    while True:
        r = S.get("https://api.brevo.com/v3/contacts/lists/%d/contacts?limit=500&offset=%d" % (BREVO_LISTA, off), headers=h, timeout=20).json()
        lote = r.get("contacts", [])
        correos += [c["email"].lower() for c in lote if not c.get("emailBlacklisted")]
        if len(lote) < 500:
            break
        off += 500
    return {"total": lista.get("uniqueSubscribers") or lista.get("totalSubscribers", 0), "bloqueados": lista.get("totalBlacklisted", 0),
            "campanas": campanas, "correos": correos}


# ─── Stripe ──────────────────────────────────────────────────────────────────

def recoger_stripe():
    key = os.environ.get("DASHBOARD_STRIPE_KEY", "")
    if not key:
        raise RuntimeError("Falta DASHBOARD_STRIPE_KEY")
    h = {"Authorization": "Bearer " + key}
    desde = int(time.time()) - 90 * 86400
    cargos, url, params = [], "https://api.stripe.com/v1/charges", {"limit": 100, "created[gte]": desde}
    while url and len(cargos) < 500:
        d = S.get(url, headers=h, params=params, timeout=20).json()
        if "error" in d:
            raise RuntimeError(d["error"].get("message"))
        cargos += d.get("data", [])
        if d.get("has_more") and d.get("data"):
            params = {"limit": 100, "created[gte]": desde, "starting_after": d["data"][-1]["id"]}
        else:
            url = None
    subs = S.get("https://api.stripe.com/v1/subscriptions", headers=h, params={"status": "active", "limit": 100}, timeout=20).json().get("data", [])
    pagos = []
    for c in cargos:
        if c.get("paid") and c.get("status") == "succeeded":
            md = c.get("metadata") or {}
            pagos.append({"fecha": datetime.fromtimestamp(c["created"]).isoformat(), "importe": (c.get("amount", 0) - (c.get("amount_refunded") or 0)) / 100,
                          "moneda": (c.get("currency") or "chf").upper(), "producto": md.get("plan") or md.get("product") or (c.get("description") or "otro"),
                          "email": (c.get("billing_details") or {}).get("email") or c.get("receipt_email"), "reembolsado": c.get("refunded", False)})
    mrr = 0.0
    for s in subs:
        for it in (s.get("items") or {}).get("data", []):
            pr = it.get("price") or {}
            importe = (pr.get("unit_amount") or 0) / 100 * (it.get("quantity") or 1)
            mrr += importe if (pr.get("recurring") or {}).get("interval") == "month" else importe / 12
    return {"pagos": pagos, "suscripciones": len(subs), "mrr": round(mrr, 2),
            "planes": sorted({(s.get("metadata") or {}).get("plan", "otro") for s in subs})}


# ─── Salud de la web ─────────────────────────────────────────────────────────

COMPROBACIONES = [
    ("Portada", "GET", "/", None, 200),
    ("Historias reales", "GET", "/historias-reales", None, 200),
    ("Blog", "GET", "/blog", None, 200),
    ("Herramientas", "GET", "/herramientas", None, 200),
    ("Revisor de nóminas", "GET", "/herramientas/revisor-nominas", None, 200),
    ("Generador de CV", "GET", "/herramientas/generador-cv", None, 200),
    ("Login (sesión)", "GET", "/api/auth/sesion", None, 200),
    ("next-auth", "GET", "/api/auth/session", None, 200),
    ("API revisor (cifrado)", "POST", "/api/revisor/analizar", {"docs": ["A" * 64]}, 500),
    ("API CV (sin sesión)", "POST", "/api/cv/acceso", {}, 401),
    ("Sitemap", "GET", "/sitemap.xml", None, 200),
    ("Swiss Starter Pack (venta)", "GET", "/productos/swiss-starter-pack", None, 200),
    ("Plantilla (venta)", "GET", "/productos/template-emigrar-suiza", None, 200),
    ("Premium", "GET", "/premium", None, 200),
    ("Descarga pack sin pagar (bloqueada)", "GET", "/api/descargas/swiss-starter-pack?id=prueba-dashboard", None, 307),
    ("Descarga plantilla sin pagar (bloqueada)", "GET", "/api/descargas/template?id=prueba-dashboard", None, 307),
    ("Plantilla ya no es pública", "GET", "/template-emigrar-suiza-v1.0.zip", None, 404),
]


def recoger_salud():
    out = []
    for nombre, metodo, ruta, cuerpo, esperado in COMPROBACIONES:
        t0 = time.time()
        try:
            r = requests.request(metodo, SITE + ruta, json=cuerpo, timeout=20, headers={"User-Agent": "hispanos-dashboard"}, allow_redirects=False)
            ms = int((time.time() - t0) * 1000)
            ok = r.status_code == esperado
            out.append({"nombre": nombre, "ruta": ruta, "codigo": r.status_code, "ms": ms, "ok": ok})
        except Exception as e:
            out.append({"nombre": nombre, "ruta": ruta, "codigo": 0, "ms": None, "ok": False, "error": str(e)[:80]})
    try:
        crons = json.load(open(os.path.join(PROYECTO, "vercel.json"), encoding="utf-8")).get("crons", [])
    except Exception:
        crons = []
    try:
        cfg = open(os.path.join(PROYECTO, "src", "lib", "revisor", "config.ts"), encoding="utf-8").read()
        revisor_gratis = "REVISOR_GRATIS = true" in cfg
    except Exception:
        revisor_gratis = None
    repo_publico = None
    try:
        rg = requests.get("https://api.github.com/repos/vicnavrob-coder/hispanos-suiza", timeout=15, headers={"User-Agent": "hispanos-dashboard"})
        repo_publico = (rg.status_code == 200 and not rg.json().get("private"))
    except Exception:
        pass
    return {"comprobaciones": out, "crons": crons, "revisor_gratis": revisor_gratis, "repo_publico": repo_publico}


# ─── Igualar redes (vídeos que faltan en cada red) ───────────────────────────

def recoger_igualar():
    import sys
    carpeta = os.path.join(PROYECTO, "tools", "rrss")
    if carpeta not in sys.path:
        sys.path.insert(0, carpeta)
    import igualar
    if not os.path.exists(igualar.INVENTARIO):
        raise RuntimeError("falta el inventario (python tools/rrss/inventario.py)")
    igualar.YA_EN_YOUTUBE = igualar.en_youtube()
    filas, excluidos, estado, privados = igualar.plan()
    faltan = {r: sum(1 for f in filas if r in f["faltan"]) for r in igualar.REDES}
    subidos = []
    for v in estado.values():
        for red, d in v.items():
            subidos.append({"red": red, "fecha": d.get("fecha"), "titulo": d.get("titulo"), "url": d.get("url")})
    inv_fecha = datetime.fromtimestamp(os.path.getmtime(igualar.INVENTARIO)).isoformat(timespec="minutes")
    return {"total": len(filas), "faltan": faltan, "por_tanda": igualar.POR_TANDA, "subidos": sorted(subidos, key=lambda x: x["fecha"] or "", reverse=True),
            "privados_youtube": [{"titulo": t, "id": i, "programado": pr} for t, i, pr in privados],
            "excluidos": [{"fecha": v["primera_fecha"], "motivo": m, "texto": (v["texto"] or "(sin texto)")[:80]} for v, m in excluidos],
            "proximos": [{"titulo": f["titulo"], "faltan": f["faltan"]} for f in filas if f["faltan"]][:8], "inventario": inv_fecha}


# ─── Todo ────────────────────────────────────────────────────────────────────

def recoger_todo(log=print):
    cargar_env()
    datos = {"generado": datetime.now().isoformat(), "errores": {}}

    def paso(nombre, fn):
        log("  → %s" % nombre)
        t0 = time.time()
        try:
            datos[nombre] = fn()
            log("     ok (%.1f s)" % (time.time() - t0))
        except Exception as e:
            datos[nombre] = None
            datos["errores"][nombre] = str(e)[:200]
            log("     ERROR: %s" % str(e)[:200])

    tok = None
    try:
        tok = token_google()
    except Exception as e:
        datos["errores"]["google"] = "Token de Google: %s" % str(e)[:150]
    if tok:
        paso("web", lambda: recoger_web(tok))
        paso("google", lambda: recoger_google(tok))
    paso("bd", recoger_bd)
    paso("brevo", recoger_brevo)
    paso("stripe", recoger_stripe)

    def rrss():
        import sys
        sys.path.insert(0, BASE_DIR)
        from hispanos_rrss_datos import recoger_rrss
        return recoger_rrss()
    paso("rrss", rrss)
    paso("igualar", recoger_igualar)
    paso("salud", recoger_salud)
    return datos


if __name__ == "__main__":
    d = recoger_todo()
    print("\nErrores:", d["errores"] or "ninguno")
