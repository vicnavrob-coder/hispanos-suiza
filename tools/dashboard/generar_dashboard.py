#!/usr/bin/env python3
"""
HispanosEnSuiza - Executive Dashboard PRO
Professional Business Intelligence Dashboard with Tabs
"""
import json
import os
import subprocess
from datetime import datetime, timedelta
from urllib.parse import quote
import requests
import sys

# Importar el generador PRO
sys.path.insert(0, os.path.dirname(__file__))
from generate_pro_dashboard import generate_pro_dashboard_html

# Configuración: las claves se leen de D:\hispanos-suiza\.env.local (no se sube a git)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROYECTO = os.path.abspath(os.path.join(BASE_DIR, "..", ".."))

def _cargar_env():
    ruta = os.path.join(PROYECTO, ".env.local")
    if os.path.exists(ruta):
        for l in open(ruta, encoding="utf-8"):
            l = l.strip()
            if l and not l.startswith("#") and "=" in l:
                k, v = l.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
_cargar_env()

TOKEN_FILE = os.path.join(BASE_DIR, "secretos", "google_token.json")
GA4_PROPERTY = "properties/557271097"
GSC_SITE_URL = "https://hispanosensuiza.ch/"
BREVO_API_KEY = os.environ.get("DASHBOARD_BREVO_API_KEY", "")
BREVO_LIST_ID = 2
GIST_ID = "7313e3a55b8f6b3c74d19427fb1f30a2"
STRIPE_SECRET_KEY = os.environ.get("DASHBOARD_STRIPE_KEY", "")
FB_ACCESS_TOKEN = os.environ.get("META_PAGE_ACCESS_TOKEN", "")
FB_PAGE_ID = os.environ.get("META_PAGE_ID", "1264239076783291")
IG_ACCOUNT_ID = os.environ.get("META_IG_USER_ID", "17841415256784068")
LAUNCH_DATE = datetime(2026, 10, 1)

def get_token():
    with open(TOKEN_FILE) as f:
        tok = json.load(f)
    r = requests.post("https://oauth2.googleapis.com/token", data={
        "client_id": tok["client_id"],
        "client_secret": tok["client_secret"],
        "refresh_token": tok["refresh_token"],
        "grant_type": "refresh_token",
    }, timeout=15)
    data = r.json()
    tok["access_token"] = data["access_token"]
    with open(TOKEN_FILE, "w") as f:
        json.dump(tok, f, indent=2)
    return data["access_token"]

def ga4_query(token, metrics, dimensions=None, start=None, end=None, limit=100):
    if end is None:
        end = datetime.today().strftime("%Y-%m-%d")
    if start is None:
        start = (datetime.today() - timedelta(days=28)).strftime("%Y-%m-%d")
    body = {
        "dateRanges": [{"startDate": start, "endDate": end}],
        "metrics": [{"name": m} for m in metrics],
    }
    if dimensions:
        body["dimensions"] = [{"name": d} for d in dimensions]
        body["limit"] = limit
        body["orderBys"] = [{"metric": {"metricName": metrics[0]}, "desc": True}]
    r = requests.post(
        f"https://analyticsdata.googleapis.com/v1beta/{GA4_PROPERTY}:runReport",
        headers={"Authorization": f"Bearer {token}"},
        json=body, timeout=20
    )
    return r.json()

def check_project_systems():
    """Verifica el estado de los sistemas técnicos del proyecto"""
    print("  → Sistemas del Proyecto")

    systems = {}

    # Vercel Production
    try:
        r = requests.get("https://hispanosensuiza.com", timeout=10)
        systems['vercel_production'] = {
            'status': 'ok' if r.status_code == 200 else 'error',
            'http_code': r.status_code,
            'response_time': r.elapsed.total_seconds()
        }
    except Exception as e:
        systems['vercel_production'] = {'status': 'error', 'error': str(e)}

    # Newsletter API (opcional - no afecta health score)
    try:
        r = requests.get("https://hispanosensuiza.com/api/newsletter", timeout=10)
        systems['api_newsletter'] = {
            'status': 'ok' if r.status_code in [200, 405] else 'deploying',
            'http_code': r.status_code,
            'optional': True
        }
    except Exception as e:
        systems['api_newsletter'] = {'status': 'deploying', 'error': str(e), 'optional': True}

    # Frontend Pages - Solo verificar páginas críticas en producción
    # Las páginas en desarrollo no se incluyen para mantener health score preciso
    critical_pages = {
        'home': '/',
    }

    # Páginas en desarrollo (no afectan health score)
    dev_pages = {
        'newsletter': '/newsletter',
        'swiss_pack': '/productos/swiss-starter-pack',
        'template': '/productos/template-emigrar-suiza',
        'admin': '/admin?token=hispanos-admin-2026'
    }

    systems['frontend_pages'] = {}

    # Solo verificar páginas críticas
    for name, path in critical_pages.items():
        try:
            r = requests.get(f"https://hispanosensuiza.com{path}", timeout=10, allow_redirects=True)
            systems['frontend_pages'][name] = {
                'status': 'ok' if r.status_code == 200 else 'error',
                'http_code': r.status_code,
                'critical': True
            }
        except Exception as e:
            systems['frontend_pages'][name] = {'status': 'error', 'error': str(e), 'critical': True}

    # GitHub Gist Database (usar el mismo que el resto del dashboard)
    try:
        r = requests.get(f"https://api.github.com/gists/{GIST_ID}", timeout=10)
        systems['gist_database'] = {
            'status': 'ok' if r.status_code == 200 else 'error',
            'files_count': len(r.json().get('files', {})) if r.status_code == 200 else 0
        }
    except Exception as e:
        systems['gist_database'] = {'status': 'error', 'error': str(e)}

    # Stripe Mode (sk_live_ = Secret Key, rk_live_ = Restricted Key, ambas son LIVE)
    stripe_key = STRIPE_SECRET_KEY
    is_live = stripe_key.startswith('sk_live_') or stripe_key.startswith('rk_live_')
    systems['stripe_mode'] = {
        'status': 'ok',
        'mode': 'LIVE' if is_live else 'TEST'
    }

    # Calculate tech health score (solo sistemas críticos)
    total_critical = 0
    ok_critical = 0
    total_optional = 0
    ok_optional = 0

    for key, value in systems.items():
        is_optional = value.get('optional', False)

        if key == 'frontend_pages':
            for page_status in value.values():
                if page_status.get('critical', False):
                    total_critical += 1
                    if page_status.get('status') == 'ok':
                        ok_critical += 1
                else:
                    total_optional += 1
                    if page_status.get('status') == 'ok':
                        ok_optional += 1
        elif key == 'stripe_mode':
            total_critical += 1
            if value.get('mode') == 'LIVE':
                ok_critical += 1
        elif is_optional:
            total_optional += 1
            if value.get('status') == 'ok':
                ok_optional += 1
        else:
            total_critical += 1
            if value.get('status') == 'ok':
                ok_critical += 1

    # Health solo mide sistemas críticos
    tech_health = int((ok_critical / total_critical * 100)) if total_critical > 0 else 0

    systems['_summary'] = {
        'total': total_critical + total_optional,
        'critical_total': total_critical,
        'critical_ok': ok_critical,
        'optional_total': total_optional,
        'optional_ok': ok_optional,
        'ok': ok_critical,
        'health_percentage': tech_health
    }

    return systems

def collect_data():
    print("⏳ Recopilando datos de todas las fuentes...")

    # Google Analytics
    print("  → Google Analytics 4")
    token = get_token()
    today = datetime.today()

    # Métricas principales diferentes periodos
    ga_28d = ga4_query(token, ["sessions", "activeUsers", "screenPageViews", "bounceRate", "averageSessionDuration"])
    ga_7d = ga4_query(token, ["sessions", "activeUsers"], start=(today - timedelta(days=7)).strftime("%Y-%m-%d"))
    ga_prev = ga4_query(token, ["sessions", "activeUsers"],
                       start=(today - timedelta(days=56)).strftime("%Y-%m-%d"),
                       end=(today - timedelta(days=29)).strftime("%Y-%m-%d"))

    # Detalles
    ga_pages = ga4_query(token, ["screenPageViews", "activeUsers"], ["pagePath", "pageTitle"], limit=10)
    ga_sources = ga4_query(token, ["sessions", "activeUsers"], ["sessionDefaultChannelGroup"], limit=10)
    ga_countries = ga4_query(token, ["sessions"], ["country"], limit=10)
    ga_devices = ga4_query(token, ["sessions"], ["deviceCategory"])

    # Eventos de conversión
    ga_events = ga4_query(token, ["eventCount"], ["eventName"], limit=50)

    # Realtime
    r_rt = requests.post(
        f"https://analyticsdata.googleapis.com/v1beta/{GA4_PROPERTY}:runRealtimeReport",
        headers={"Authorization": f"Bearer {token}"},
        json={"metrics": [{"name": "activeUsers"}]},
        timeout=10
    )
    ga_realtime = r_rt.json()

    # Google Search Console
    print("  → Google Search Console")
    gsc_queries = []
    gsc_pages = []
    try:
        encoded_url = quote(GSC_SITE_URL, safe='')

        # Top queries
        r_gsc_q = requests.post(
            f"https://searchconsole.googleapis.com/webmasters/v3/sites/{encoded_url}/searchAnalytics/query",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "startDate": (today - timedelta(days=28)).strftime("%Y-%m-%d"),
                "endDate": today.strftime("%Y-%m-%d"),
                "dimensions": ["query"],
                "rowLimit": 10
            },
            timeout=10
        )
        if r_gsc_q.status_code == 200:
            gsc_queries = r_gsc_q.json().get("rows", [])

        # Top pages
        r_gsc_p = requests.post(
            f"https://searchconsole.googleapis.com/webmasters/v3/sites/{encoded_url}/searchAnalytics/query",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "startDate": (today - timedelta(days=28)).strftime("%Y-%m-%d"),
                "endDate": today.strftime("%Y-%m-%d"),
                "dimensions": ["page"],
                "rowLimit": 10
            },
            timeout=10
        )
        if r_gsc_p.status_code == 200:
            gsc_pages = r_gsc_p.json().get("rows", [])
    except:
        pass

    # Brevo
    print("  → Brevo Newsletter + Campañas")
    h_brevo = {"api-key": BREVO_API_KEY}
    r_brevo = requests.get(
        f"https://api.brevo.com/v3/contacts/lists/{BREVO_LIST_ID}",
        headers=h_brevo,
        timeout=10
    )
    brevo = r_brevo.json()

    # Campañas recientes
    r_campaigns = requests.get(
        "https://api.brevo.com/v3/emailCampaigns?status=sent&limit=5&sort=desc",
        headers=h_brevo,
        timeout=10
    )
    brevo_campaigns = r_campaigns.json().get("campaigns", [])

    # Gist
    print("  → GitHub Gist")
    r_gist = requests.get(f"https://api.github.com/gists/{GIST_ID}", timeout=10)
    gist_files = r_gist.json().get("files", {})

    users_data = json.loads(gist_files["users.json"]["content"]) if "users.json" in gist_files else {"users": []}
    unia_citas = json.loads(gist_files["unia-citas.json"]["content"]) if "unia-citas.json" in gist_files else []
    jose_refs = json.loads(gist_files["jose-referidos.json"]["content"]) if "jose-referidos.json" in gist_files else []
    newsletter_subs = json.loads(gist_files["subscribers.json"]["content"]) if "subscribers.json" in gist_files else []
    cv_queue_data = json.loads(gist_files["cv-queue.json"]["content"]) if "cv-queue.json" in gist_files else {"items": []}
    cv_queue = cv_queue_data.get("items", cv_queue_data) if isinstance(cv_queue_data, dict) else cv_queue_data
    historias_data = json.loads(gist_files["historias-comunidad.json"]["content"]) if "historias-comunidad.json" in gist_files else {"historias": []}
    historias = historias_data.get("historias", historias_data) if isinstance(historias_data, dict) else historias_data
    # Uso de las herramientas (registros anónimos de la web)
    revisor_casos = (json.loads(gist_files["revisor-casos.json"]["content"]) if "revisor-casos.json" in gist_files else {}).get("casos", [])
    herramientas_uso = (json.loads(gist_files["herramientas-uso.json"]["content"]) if "herramientas-uso.json" in gist_files else {}).get("herramientas", {})

    # Stripe
    print("  → Stripe")
    h_stripe = {"Authorization": f"Bearer {STRIPE_SECRET_KEY}"}

    r_subs = requests.get("https://api.stripe.com/v1/subscriptions?status=active&limit=100", headers=h_stripe, timeout=10)
    subs = r_subs.json().get("data", [])

    r_cust = requests.get("https://api.stripe.com/v1/customers?limit=100", headers=h_stripe, timeout=10)
    customers = r_cust.json().get("data", [])

    month_ago = int((datetime.now() - timedelta(days=30)).timestamp())
    r_charges = requests.get(f"https://api.stripe.com/v1/charges?created[gte]={month_ago}&limit=100",
                             headers=h_stripe, timeout=10)
    charges = r_charges.json().get("data", [])

    # Social
    print("  → Redes Sociales")
    r_fb = requests.get(
        f"https://graph.facebook.com/v18.0/{FB_PAGE_ID}?fields=fan_count,followers_count&access_token={FB_ACCESS_TOKEN}",
        timeout=10
    )
    fb_page = r_fb.json()

    r_fb_posts = requests.get(
        f"https://graph.facebook.com/v18.0/{FB_PAGE_ID}/posts?fields=message,created_time,likes.summary(true),comments.summary(true),shares&limit=20&access_token={FB_ACCESS_TOKEN}",
        timeout=10
    )
    fb_posts = r_fb_posts.json().get("data", [])

    r_ig = requests.get(
        f"https://graph.facebook.com/v18.0/{IG_ACCOUNT_ID}?fields=followers_count&access_token={FB_ACCESS_TOKEN}",
        timeout=10
    )
    ig_account = r_ig.json()

    r_ig_media = requests.get(
        f"https://graph.facebook.com/v18.0/{IG_ACCOUNT_ID}/media?fields=like_count,comments_count,timestamp&limit=20&access_token={FB_ACCESS_TOKEN}",
        timeout=10
    )
    ig_media = r_ig_media.json().get("data", [])

    # Sistema
    print("  → Sistema Nexus")
    agents = []  # (los agentes de Nexus del Mac ya no se muestran: el proyecto va en el PC)

    try:
        r_vps = requests.get("https://hispanosensuiza.ch", timeout=5)
        vps_ok = r_vps.status_code == 200
    except:
        vps_ok = False

    # Sistemas del proyecto
    project_systems = check_project_systems()

    # Redes sociales y vídeos (con historial diario)
    print("  → Redes sociales y vídeos")
    try:
        from hispanos_rrss_datos import recoger_rrss
        rrss = recoger_rrss()
    except Exception as e:
        print("    ⚠️ RRSS:", e)
        rrss = None

    print("✅ Datos recopilados\n")

    return {
        "ga_28d": ga_28d,
        "ga_7d": ga_7d,
        "ga_prev": ga_prev,
        "ga_pages": ga_pages,
        "ga_sources": ga_sources,
        "ga_countries": ga_countries,
        "ga_devices": ga_devices,
        "ga_events": ga_events,
        "ga_realtime": ga_realtime,
        "gsc_queries": gsc_queries,
        "gsc_pages": gsc_pages,
        "brevo": brevo,
        "brevo_campaigns": brevo_campaigns,
        "oauth_users": users_data.get("users", []),
        "unia_citas": unia_citas,
        "jose_refs": jose_refs,
        "newsletter_subs": newsletter_subs,
        "cv_queue": cv_queue,
        "historias": historias,
        "revisor_casos": revisor_casos,
        "herramientas_uso": herramientas_uso,
        "stripe_subs": subs,
        "stripe_customers": customers,
        "stripe_charges": charges,
        "fb_page": fb_page,
        "fb_posts": fb_posts,
        "ig_account": ig_account,
        "ig_media": ig_media,
        "agents": agents,
        "vps_ok": vps_ok,
        "project_systems": project_systems,
        "rrss": rrss
    }

def parse_metric(data, metric_name):
    if "rows" not in data or len(data["rows"]) == 0:
        return 0
    for i, header in enumerate(data.get("metricHeaders", [])):
        if header["name"] == metric_name:
            return float(data["rows"][0]["metricValues"][i]["value"])
    return 0

def growth(current, previous):
    if previous == 0:
        return 0
    return ((current - previous) / previous) * 100

def build_dashboard(data):
    # Parse GA4
    sessions_28d = int(parse_metric(data["ga_28d"], "sessions"))
    users_28d = int(parse_metric(data["ga_28d"], "activeUsers"))
    pageviews_28d = int(parse_metric(data["ga_28d"], "screenPageViews"))
    bounce = parse_metric(data["ga_28d"], "bounceRate") * 100
    duration = int(parse_metric(data["ga_28d"], "averageSessionDuration"))

    sessions_7d = int(parse_metric(data["ga_7d"], "sessions"))
    sessions_prev = int(parse_metric(data["ga_prev"], "sessions"))
    users_prev = int(parse_metric(data["ga_prev"], "activeUsers"))

    growth_sessions = growth(sessions_28d, sessions_prev)
    growth_users = growth(users_28d, users_prev)

    # Realtime
    rt_users = 0
    if "rows" in data["ga_realtime"] and len(data["ga_realtime"]["rows"]) > 0:
        rt_users = sum(int(r["metricValues"][0]["value"]) for r in data["ga_realtime"]["rows"])

    # Users
    total_users = data["brevo"].get("totalSubscribers", 0) + len(data["oauth_users"])

    # Stripe
    mrr = sum(s.get("plan", {}).get("amount", 0) / 100 for s in data["stripe_subs"] if s.get("plan"))
    revenue_30d = sum(c.get("amount", 0) / 100 for c in data["stripe_charges"] if c.get("paid"))

    # Social
    fb_followers = data["fb_page"].get("followers_count", 0)
    ig_followers = data["ig_account"].get("followers_count", 0)

    fb_engagement = sum(
        p.get("likes", {}).get("summary", {}).get("total_count", 0) +
        p.get("comments", {}).get("summary", {}).get("total_count", 0) +
        p.get("shares", {}).get("count", 0)
        for p in data["fb_posts"]
    )
    ig_engagement = sum(m.get("like_count", 0) + m.get("comments_count", 0) for m in data["ig_media"])

    # Sistema
    agents_active = sum(1 for a in data["agents"] if a["active"])

    # Días
    days_live = (datetime.now() - LAUNCH_DATE).days

    # Top pages
    top_pages = ""
    if "rows" in data["ga_pages"]:
        for i, row in enumerate(data["ga_pages"]["rows"][:8], 1):
            path = row["dimensionValues"][0]["value"]
            views = int(row["metricValues"][0]["value"])
            users = int(row["metricValues"][1]["value"])
            max_val = int(data["ga_pages"]["rows"][0]["metricValues"][0]["value"])
            bar_width = (views / max_val * 100) if max_val > 0 else 0

            top_pages += f"""
            <div class="list-item">
                <div class="list-rank">{i}</div>
                <div class="list-content">
                    <div class="list-title">{path if path != '/' else 'Inicio'}</div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width:{bar_width}%"></div>
                    </div>
                    <div class="list-meta">
                        <span>{views:,} vistas</span>
                        <span>{users:,} usuarios</span>
                    </div>
                </div>
            </div>
            """

    # Traffic sources
    sources_chart = ""
    if "rows" in data["ga_sources"]:
        total_sessions = sum(int(r["metricValues"][0]["value"]) for r in data["ga_sources"]["rows"])
        for row in data["ga_sources"]["rows"][:6]:
            channel = row["dimensionValues"][0]["value"]
            sessions = int(row["metricValues"][0]["value"])
            percentage = (sessions / total_sessions * 100) if total_sessions > 0 else 0

            color = {
                "Organic Search": "#10b981",
                "Direct": "#3b82f6",
                "Social": "#8b5cf6",
                "Referral": "#f59e0b",
                "Email": "#ef4444"
            }.get(channel, "#64748b")

            sources_chart += f"""
            <div class="chart-bar">
                <div class="chart-label">{channel}</div>
                <div class="chart-bar-bg">
                    <div class="chart-bar-fill" style="width:{percentage}%; background:{color}"></div>
                </div>
                <div class="chart-value">{sessions:,}</div>
            </div>
            """

    # Countries
    countries_list = ""
    if "rows" in data["ga_countries"]:
        for row in data["ga_countries"]["rows"][:5]:
            country = row["dimensionValues"][0]["value"]
            sessions = int(row["metricValues"][0]["value"])
            countries_list += f"""
            <div class="stat-row">
                <span class="stat-label">{country}</span>
                <span class="stat-value">{sessions:,}</span>
            </div>
            """

    # Top GA4 Events
    events_list = ""
    if "rows" in data["ga_events"]:
        for row in data["ga_events"]["rows"][:8]:
            event_name = row["dimensionValues"][0]["value"]
            count = int(row["metricValues"][0]["value"])
            # Skip internal events
            if event_name not in ["session_start", "first_visit", "page_view"]:
                events_list += f"""
                <div class="stat-row">
                    <span class="stat-label">{event_name}</span>
                    <span class="stat-value">{count:,}</span>
                </div>
                """

    # Search Console Queries
    gsc_queries_list = ""
    if len(data["gsc_queries"]) > 0:
        for row in data["gsc_queries"][:8]:
            query = row["keys"][0]
            clicks = int(row.get("clicks", 0))
            impressions = int(row.get("impressions", 0))
            ctr = row.get("ctr", 0) * 100
            gsc_queries_list += f"""
            <div class="list-item">
                <div class="list-content">
                    <div class="list-title">{query}</div>
                    <div class="list-meta">
                        <span>{clicks} clicks</span>
                        <span>{impressions:,} impresiones</span>
                        <span>CTR {ctr:.1f}%</span>
                    </div>
                </div>
            </div>
            """

    # Dispositivos
    devices_chart = ""
    if "rows" in data["ga_devices"]:
        total_sessions_dev = sum(int(r["metricValues"][0]["value"]) for r in data["ga_devices"]["rows"])
        for row in data["ga_devices"]["rows"]:
            device = row["dimensionValues"][0]["value"]
            sessions_dev = int(row["metricValues"][0]["value"])
            percentage_dev = (sessions_dev / total_sessions_dev * 100) if total_sessions_dev > 0 else 0

            device_color = {
                "desktop": "#3b82f6",
                "mobile": "#10b981",
                "tablet": "#f59e0b"
            }.get(device, "#64748b")

            device_icon = {
                "desktop": "🖥️",
                "mobile": "📱",
                "tablet": "📲"
            }.get(device, "💻")

            devices_chart += f"""
            <div class="chart-bar">
                <div class="chart-label">{device_icon} {device.title()}</div>
                <div class="chart-bar-bg">
                    <div class="chart-bar-fill" style="width:{percentage_dev}%; background:{device_color}"></div>
                </div>
                <div class="chart-value">{sessions_dev:,} ({percentage_dev:.1f}%)</div>
            </div>
            """

    # Páginas Search Console completas
    gsc_pages_list = ""
    if len(data["gsc_pages"]) > 0:
        for row in data["gsc_pages"][:15]:
            page = row["keys"][0]
            clicks_p = int(row.get("clicks", 0))
            impressions_p = int(row.get("impressions", 0))
            pos = row.get("position", 0)
            ctr_p = row.get("ctr", 0) * 100

            # Acortar URL si es muy larga
            page_display = page if len(page) < 60 else page[:57] + "..."

            gsc_pages_list += f"""
            <div class="list-item">
                <div class="list-content">
                    <div class="list-title">{page_display}</div>
                    <div class="list-meta">
                        <span>{clicks_p} clicks</span>
                        <span>{impressions_p:,} impresiones</span>
                        <span>CTR {ctr_p:.1f}%</span>
                        <span>Pos. {pos:.1f}</span>
                    </div>
                </div>
            </div>
            """

    # Campañas de Brevo
    campaigns_list = ""
    if len(data["brevo_campaigns"]) > 0:
        for campaign in data["brevo_campaigns"][:10]:
            name = campaign.get("name", "Sin nombre")
            sent = campaign.get("statistics", {}).get("sent", 0)
            opens = campaign.get("statistics", {}).get("uniqueOpens", 0)
            clicks_c = campaign.get("statistics", {}).get("uniqueClicks", 0)
            open_rate = (opens / sent * 100) if sent > 0 else 0
            click_rate = (clicks_c / sent * 100) if sent > 0 else 0

            campaigns_list += f"""
            <tr>
                <td style="font-weight:600;">{name[:40]}</td>
                <td>{sent:,}</td>
                <td>{opens:,} ({open_rate:.1f}%)</td>
                <td>{clicks_c:,} ({click_rate:.1f}%)</td>
            </tr>
            """

    # Posts de Facebook
    fb_posts_list = ""
    if len(data["fb_posts"]) > 0:
        for post in data["fb_posts"][:10]:
            message = post.get("message", "")[:80]
            created = post.get("created_time", "")[:10]
            likes = post.get("likes", {}).get("summary", {}).get("total_count", 0)
            comments = post.get("comments", {}).get("summary", {}).get("total_count", 0)
            shares = post.get("shares", {}).get("count", 0)
            total_eng = likes + comments + shares

            fb_posts_list += f"""
            <tr>
                <td>{created}</td>
                <td style="font-size:12px;">{message}...</td>
                <td>{likes}</td>
                <td>{comments}</td>
                <td>{shares}</td>
                <td style="font-weight:700;">{total_eng}</td>
            </tr>
            """

    # Media de Instagram
    ig_media_list = ""
    if len(data["ig_media"]) > 0:
        for media in data["ig_media"][:10]:
            timestamp = media.get("timestamp", "")[:10]
            likes_ig = media.get("like_count", 0)
            comments_ig = media.get("comments_count", 0)
            total_eng_ig = likes_ig + comments_ig

            ig_media_list += f"""
            <tr>
                <td>{timestamp}</td>
                <td>{likes_ig:,}</td>
                <td>{comments_ig:,}</td>
                <td style="font-weight:700;">{total_eng_ig:,}</td>
            </tr>
            """

    # Transacciones Stripe
    stripe_transactions_list = ""
    if len(data["stripe_charges"]) > 0:
        for charge in data["stripe_charges"][:15]:
            if charge.get("paid"):
                created_ts = charge.get("created", 0)
                created_date = datetime.fromtimestamp(created_ts).strftime("%d/%m/%Y")
                amount_ch = charge.get("amount", 0) / 100
                currency = charge.get("currency", "CHF").upper()
                desc = charge.get("description", "")[:40] or "Sin descripción"
                status = "✅ Pagado" if charge.get("paid") else "❌ Fallido"

                stripe_transactions_list += f"""
                <tr>
                    <td>{created_date}</td>
                    <td>{desc}</td>
                    <td style="font-weight:700;">{currency} {amount_ch:.2f}</td>
                    <td><span class="badge badge-success">{status}</span></td>
                </tr>
                """

    # Agentes del sistema
    agents_list = ""
    if len(data["agents"]) > 0:
        for agent in data["agents"]:
            agent_name = agent["name"]
            is_active = agent["active"]
            status_badge = '<span class="badge badge-success">✅ Activo</span>' if is_active else '<span class="badge badge-warning">⚠️ Inactivo</span>'

            agents_list += f"""
            <div class="stat-row">
                <span class="stat-label">{agent_name}</span>
                <span>{status_badge}</span>
            </div>
            """

    # Health score
    health_score = min(100, int(
        (sessions_28d / 3000 * 25) +
        (total_users / 500 * 25) +
        (mrr / 100 * 25) +
        (25 if data["vps_ok"] else 0)
    ))

    health_color = "#10b981" if health_score >= 70 else "#f59e0b" if health_score >= 40 else "#ef4444"

    # Preparar métricas para el generador PRO
    metrics = {
        'sessions_28d': sessions_28d,
        'users_28d': users_28d,
        'pageviews_28d': pageviews_28d,
        'bounce': bounce,
        'duration': duration,
        'growth_sessions': growth_sessions,
        'growth_users': growth_users,
        'rt_users': rt_users,
        'total_users': total_users,
        'mrr': mrr,
        'revenue_30d': revenue_30d,
        'health_score': health_score,
        'health_color': health_color,
        'tech_health': data['project_systems']['_summary']['health_percentage'],
        'tech_ok': data['project_systems']['_summary']['critical_ok'],
        'tech_total': data['project_systems']['_summary']['critical_total']
    }

    # Generar HTML PRO con tabs
    html = generate_pro_dashboard_html(data, metrics)
    return html

    # HTML antiguo (comentado, mantener como backup)
    html_backup = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>HispanosEnSuiza — Executive Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<script>setTimeout(() => location.reload(true), 60000);</script>
<style>
* {{ margin: 0; padding: 0; box-sizing: border-box; }}

body {{
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
    background: #f8fafc;
    color: #0f172a;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
}}

.header {{
    background: white;
    border-bottom: 1px solid #e2e8f0;
    padding: 20px 32px;
    position: sticky;
    top: 0;
    z-index: 10;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}}

.header-content {{
    max-width: 1600px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
}}

.logo {{
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 20px;
    font-weight: 800;
    color: #0f172a;
}}

.logo-icon {{
    font-size: 28px;
}}

.timestamp {{
    font-size: 13px;
    color: #64748b;
    font-weight: 500;
}}

.container {{
    max-width: 1600px;
    margin: 0 auto;
    padding: 32px;
}}

.section {{
    margin-bottom: 32px;
}}

.section-title {{
    font-size: 18px;
    font-weight: 700;
    color: #0f172a;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
}}

.grid-4 {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    margin-bottom: 32px;
}}

.grid-3 {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
}}

.grid-2 {{
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 20px;
}}

@media (max-width: 1200px) {{
    .grid-4 {{ grid-template-columns: repeat(2, 1fr); }}
    .grid-3 {{ grid-template-columns: repeat(2, 1fr); }}
}}

@media (max-width: 768px) {{
    .grid-4, .grid-3, .grid-2 {{ grid-template-columns: 1fr; }}
}}

.card {{
    background: white;
    border-radius: 12px;
    padding: 24px;
    border: 1px solid #e2e8f0;
    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    transition: box-shadow 0.2s;
}}

.card:hover {{
    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}}

.metric-card {{
    background: white;
    border-radius: 12px;
    padding: 20px;
    border: 1px solid #e2e8f0;
    position: relative;
    overflow: hidden;
}}

.metric-label {{
    font-size: 13px;
    font-weight: 600;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 8px;
}}

.metric-value {{
    font-size: 36px;
    font-weight: 900;
    color: #0f172a;
    line-height: 1;
    margin-bottom: 8px;
}}

.metric-change {{
    font-size: 13px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 6px;
}}

.metric-change.positive {{
    background: #dcfce7;
    color: #15803d;
}}

.metric-change.negative {{
    background: #fee2e2;
    color: #dc2626;
}}

.metric-change.neutral {{
    background: #f1f5f9;
    color: #64748b;
}}

.metric-icon {{
    position: absolute;
    top: 20px;
    right: 20px;
    font-size: 32px;
    opacity: 0.3;
}}

.health-score {{
    text-align: center;
    padding: 32px;
}}

.health-score-value {{
    font-size: 72px;
    font-weight: 900;
    color: {health_color};
    line-height: 1;
    margin-bottom: 8px;
}}

.health-score-label {{
    font-size: 14px;
    color: #64748b;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
}}

.health-bar {{
    height: 12px;
    background: #e2e8f0;
    border-radius: 6px;
    margin-top: 20px;
    overflow: hidden;
}}

.health-bar-fill {{
    height: 100%;
    background: {health_color};
    width: {health_score}%;
    border-radius: 6px;
    transition: width 1s ease;
}}

.list-item {{
    padding: 16px 0;
    border-bottom: 1px solid #f1f5f9;
}}

.list-item:last-child {{
    border-bottom: none;
}}

.list-title {{
    font-size: 14px;
    font-weight: 600;
    color: #0f172a;
    margin-bottom: 4px;
}}

.list-meta {{
    font-size: 12px;
    color: #64748b;
    display: flex;
    gap: 16px;
}}

.progress-bar {{
    height: 6px;
    background: #f1f5f9;
    border-radius: 3px;
    margin: 8px 0;
    overflow: hidden;
}}

.progress-fill {{
    height: 100%;
    background: linear-gradient(90deg, #3b82f6, #2563eb);
    border-radius: 3px;
}}

.chart-bar {{
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
}}

.chart-label {{
    min-width: 120px;
    font-size: 13px;
    font-weight: 600;
    color: #475569;
}}

.chart-bar-bg {{
    flex: 1;
    height: 32px;
    background: #f1f5f9;
    border-radius: 6px;
    overflow: hidden;
}}

.chart-bar-fill {{
    height: 100%;
    border-radius: 6px;
    display: flex;
    align-items: center;
    padding: 0 12px;
    color: white;
    font-size: 12px;
    font-weight: 700;
    transition: width 0.5s ease;
}}

.chart-value {{
    min-width: 60px;
    text-align: right;
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
}}

.stat-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 0;
    border-bottom: 1px solid #f1f5f9;
}}

.stat-row:last-child {{
    border-bottom: none;
}}

.stat-label {{
    font-size: 13px;
    color: #475569;
    font-weight: 500;
}}

.stat-value {{
    font-size: 14px;
    font-weight: 700;
    color: #0f172a;
}}

.badge {{
    display: inline-block;
    padding: 4px 12px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}}

.badge-success {{
    background: #dcfce7;
    color: #15803d;
}}

.badge-warning {{
    background: #fef3c7;
    color: #d97706;
}}

.badge-info {{
    background: #dbeafe;
    color: #1d4ed8;
}}

.realtime-pulse {{
    display: inline-block;
    width: 8px;
    height: 8px;
    background: #10b981;
    border-radius: 50%;
    animation: pulse 2s ease-in-out infinite;
    margin-right: 8px;
}}

@keyframes pulse {{
    0%, 100% {{ opacity: 1; transform: scale(1); }}
    50% {{ opacity: 0.5; transform: scale(1.1); }}
}}

.table {{
    width: 100%;
    border-collapse: collapse;
}}

.table th {{
    text-align: left;
    padding: 12px;
    background: #f8fafc;
    font-size: 12px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    border-bottom: 2px solid #e2e8f0;
}}

.table td {{
    padding: 12px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 13px;
    color: #475569;
}}

.table tr:hover {{
    background: #f8fafc;
}}

</style>
</head>
<body>

<div class="header">
    <div class="header-content">
        <div class="logo">
            <span class="logo-icon">🇨🇭</span>
            <span>HispanosEnSuiza</span>
            <span class="badge badge-info">Executive Dashboard</span>
        </div>
        <div class="timestamp">
            Actualizado: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} 
            <span class="realtime-pulse"></span> En vivo
        </div>
    </div>
</div>

<div class="container">

    <!-- Health Score & KPIs Principales -->
    <div class="grid-4">
        <div class="metric-card">
            <div class="metric-icon">📊</div>
            <div class="metric-label">Sesiones (28d)</div>
            <div class="metric-value">{sessions_28d:,}</div>
            <div class="metric-change {'positive' if growth_sessions > 0 else 'negative' if growth_sessions < 0 else 'neutral'}">
                {'+' if growth_sessions > 0 else ''}{growth_sessions:.1f}% vs anterior
            </div>
        </div>
        
        <div class="metric-card">
            <div class="metric-icon">👥</div>
            <div class="metric-label">Usuarios Activos</div>
            <div class="metric-value">{users_28d:,}</div>
            <div class="metric-change {'positive' if growth_users > 0 else 'negative' if growth_users < 0 else 'neutral'}">
                {'+' if growth_users > 0 else ''}{growth_users:.1f}% vs anterior
            </div>
        </div>
        
        <div class="metric-card">
            <div class="metric-icon">📄</div>
            <div class="metric-label">Páginas Vistas</div>
            <div class="metric-value">{pageviews_28d:,}</div>
            <div class="metric-change neutral">
                {pageviews_28d/sessions_28d:.1f} páginas/sesión
            </div>
        </div>
        
        <div class="metric-card">
            <div class="metric-icon">👁️</div>
            <div class="metric-label">Usuarios Online</div>
            <div class="metric-value" style="color: #10b981;">{rt_users}</div>
            <div class="metric-change neutral">
                <span class="realtime-pulse"></span> En tiempo real
            </div>
        </div>
    </div>

    <!-- Segunda fila de métricas -->
    <div class="grid-4">
        <div class="metric-card">
            <div class="metric-icon">✉️</div>
            <div class="metric-label">Total Usuarios</div>
            <div class="metric-value">{total_users:,}</div>
            <div class="metric-change neutral">
                Newsletter + OAuth
            </div>
        </div>
        
        <div class="metric-card">
            <div class="metric-icon">💰</div>
            <div class="metric-label">MRR</div>
            <div class="metric-value">CHF {mrr:,.2f}</div>
            <div class="metric-change neutral">
                {len(data["stripe_subs"])} suscripciones activas
            </div>
        </div>
        
        <div class="metric-card">
            <div class="metric-icon">📱</div>
            <div class="metric-label">Redes Sociales</div>
            <div class="metric-value">{fb_followers + ig_followers:,}</div>
            <div class="metric-change neutral">
                FB: {fb_followers:,} | IG: {ig_followers:,}
            </div>
        </div>
        
        <div class="card health-score">
            <div class="health-score-value">{health_score}</div>
            <div class="health-score-label">Health Score</div>
            <div class="health-bar">
                <div class="health-bar-fill"></div>
            </div>
        </div>
    </div>

    <!-- Analytics & Traffic Sources -->
    <div class="grid-2">
        <div class="card">
            <div class="section-title">📈 Fuentes de Tráfico</div>
            {sources_chart}
        </div>
        
        <div class="card">
            <div class="section-title">🌍 Países</div>
            {countries_list}
        </div>
    </div>

    <!-- Top Pages & Search Queries -->
    <div class="grid-2">
        <div class="card">
            <div class="section-title">🔝 Páginas Más Visitadas</div>
            {top_pages}
        </div>
        
        <div class="card">
            <div class="section-title">🔍 Top Búsquedas (Google)</div>
            {gsc_queries_list if gsc_queries_list else '<p style="color:#94a3b8;text-align:center;padding:40px 0;">No hay datos de Search Console disponibles</p>'}
        </div>
    </div>

    <!-- Eventos & Engagement -->
    <div class="grid-3">
        <div class="card">
            <div class="section-title">⚡ Eventos Principales</div>
            {events_list if events_list else '<p style="color:#94a3b8;text-align:center;padding:20px 0;">No hay eventos registrados</p>'}
        </div>
        
        <div class="card">
            <div class="section-title">📧 Newsletter (Brevo)</div>
            <div class="stat-row">
                <span class="stat-label">Suscriptores Totales</span>
                <span class="stat-value">{data["brevo"].get("totalSubscribers", 0):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Blacklist</span>
                <span class="stat-value">{data["brevo"].get("totalBlacklisted", 0):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Lista ID</span>
                <span class="stat-value">#{BREVO_LIST_ID}</span>
            </div>
        </div>
        
        <div class="card">
            <div class="section-title">🤝 UNIA Citas</div>
            <div class="stat-row">
                <span class="stat-label">Total Citas</span>
                <span class="stat-value">{len(data["unia_citas"]):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Usuarios OAuth</span>
                <span class="stat-value">{len(data["oauth_users"]):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">José Referidos</span>
                <span class="stat-value">{len(data["jose_refs"]):,}</span>
            </div>
        </div>
    </div>

    <!-- Revenue & Stripe -->
    <div class="grid-2">
        <div class="card">
            <div class="section-title">💳 Stripe - Ingresos 30 días</div>
            <div style="text-align:center;padding:20px 0;">
                <div style="font-size:48px;font-weight:900;color:#10b981;margin-bottom:8px;">
                    CHF {revenue_30d:,.2f}
                </div>
                <div style="font-size:14px;color:#64748b;">
                    {len(data["stripe_charges"])} transacciones
                </div>
            </div>
            <div class="stat-row">
                <span class="stat-label">Clientes Totales</span>
                <span class="stat-value">{len(data["stripe_customers"]):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Suscripciones Activas</span>
                <span class="stat-value">{len(data["stripe_subs"]):,}</span>
            </div>
        </div>
        
        <div class="card">
            <div class="section-title">📊 Métricas de Engagement</div>
            <div class="stat-row">
                <span class="stat-label">Bounce Rate</span>
                <span class="stat-value">{bounce:.1f}%</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Duración Promedio</span>
                <span class="stat-value">{duration}s</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Sesiones (7 días)</span>
                <span class="stat-value">{sessions_7d:,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Días desde lanzamiento</span>
                <span class="stat-value">{days_live} días</span>
            </div>
        </div>
    </div>

    <!-- Social Media -->
    <div class="grid-2">
        <div class="card">
            <div class="section-title">📘 Facebook</div>
            <div class="stat-row">
                <span class="stat-label">Fans</span>
                <span class="stat-value">{data["fb_page"].get("fan_count", 0):,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Seguidores</span>
                <span class="stat-value">{fb_followers:,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Engagement (20 posts)</span>
                <span class="stat-value">{fb_engagement:,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Posts Recientes</span>
                <span class="stat-value">{len(data["fb_posts"]):,}</span>
            </div>
        </div>
        
        <div class="card">
            <div class="section-title">📸 Instagram</div>
            <div class="stat-row">
                <span class="stat-label">Seguidores</span>
                <span class="stat-value">{ig_followers:,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Engagement (20 posts)</span>
                <span class="stat-value">{ig_engagement:,}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Media Recientes</span>
                <span class="stat-value">{len(data["ig_media"]):,}</span>
            </div>
        </div>
    </div>

    <!-- System Status -->
    <div class="card">
        <div class="section-title">⚙️ Estado del Sistema</div>
        <div class="grid-3" style="margin-top:16px;">
            <div class="stat-row">
                <span class="stat-label">VPS Status</span>
                <span class="badge {'badge-success' if data['vps_ok'] else 'badge-warning'}">
                    {'✅ Online' if data['vps_ok'] else '⚠️ Offline'}
                </span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Agentes Nexus</span>
                <span class="stat-value">{agents_active}/{len(data["agents"])}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Auto-refresh</span>
                <span class="badge badge-info">60s</span>
            </div>
        </div>
    </div>

    <!-- Dispositivos -->
    <div class="card">
        <div class="section-title">💻 Distribución por Dispositivo</div>
        {devices_chart}
    </div>

    <!-- Páginas Search Console Completas -->
    <div class="card">
        <div class="section-title">📄 Top Páginas - Google Search Console (15)</div>
        {gsc_pages_list if gsc_pages_list else '<p style="color:#94a3b8;text-align:center;padding:40px 0;">No hay datos de páginas de Search Console</p>'}
    </div>

    <!-- Campañas Email -->
    {f'''
    <div class="card">
        <div class="section-title">📧 Últimas Campañas de Email (Brevo)</div>
        <table class="table">
            <thead>
                <tr>
                    <th>Campaña</th>
                    <th>Enviados</th>
                    <th>Aperturas</th>
                    <th>Clicks</th>
                </tr>
            </thead>
            <tbody>
                {campaigns_list}
            </tbody>
        </table>
    </div>
    ''' if campaigns_list else ''}

    <!-- Posts Facebook Detallados -->
    {f'''
    <div class="card">
        <div class="section-title">📘 Posts Recientes de Facebook (10)</div>
        <table class="table">
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Mensaje</th>
                    <th>Likes</th>
                    <th>Comentarios</th>
                    <th>Shares</th>
                    <th>Total Engagement</th>
                </tr>
            </thead>
            <tbody>
                {fb_posts_list}
            </tbody>
        </table>
    </div>
    ''' if fb_posts_list else ''}

    <!-- Media Instagram Detallada -->
    {f'''
    <div class="card">
        <div class="section-title">📸 Posts Recientes de Instagram (10)</div>
        <table class="table">
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Likes</th>
                    <th>Comentarios</th>
                    <th>Total Engagement</th>
                </tr>
            </thead>
            <tbody>
                {ig_media_list}
            </tbody>
        </table>
    </div>
    ''' if ig_media_list else ''}

    <!-- Transacciones Stripe -->
    {f'''
    <div class="card">
        <div class="section-title">💳 Últimas Transacciones Stripe (15)</div>
        <table class="table">
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Descripción</th>
                    <th>Monto</th>
                    <th>Estado</th>
                </tr>
            </thead>
            <tbody>
                {stripe_transactions_list}
            </tbody>
        </table>
    </div>
    ''' if stripe_transactions_list else ''}

    <!-- Agentes del Sistema -->
    {f'''
    <div class="card">
        <div class="section-title">🤖 Agentes del Sistema Nexus</div>
        {agents_list}
    </div>
    ''' if agents_list else ''}

</div>

</body>
</html>
"""

    return html

def main():
    print("╔═══════════════════════════════════════════════════════╗")
    print("║   HISPANOSENSUIZA — EXECUTIVE DASHBOARD              ║")
    print("╚═══════════════════════════════════════════════════════╝")
    print()

    try:
        data = collect_data()
        html = build_dashboard(data)

        output = os.path.join(PROYECTO, "dashboard-ejecutivo.html")
        with open(output, "w", encoding="utf-8") as f:
            f.write(html)

        print(f"✅ Dashboard generado: {output}")
        print()
        print("📊 CARACTERÍSTICAS:")
        print("   • Diseño moderno y profesional con fondo claro")
        print("   • Layout limpio y organizado sin sidebar")
        print("   • Health Score del proyecto destacado")
        print("   • KPIs principales con tendencias")
        print("   • Insights automáticos y recomendaciones")
        print("   • Gráficos de barras visuales")
        print("   • Top páginas con rankings")
        print("   • Análisis de audiencia completo")
        print("   • Fuentes de tráfico detalladas")
        print("   • Métricas de redes sociales")
        print("   • Eventos y conversiones GA4")
        print("   • Google Search Console (queries y páginas)")
        print("   • Seguros, José referidos, Email marketing")
        print("   • Accesos directos a todas las plataformas")
        print()

    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
