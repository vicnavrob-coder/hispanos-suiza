from hispanos_rrss_html import redes_tab_html, videos_tab_html
#!/usr/bin/env python3
"""
HispanosEnSuiza Executive Dashboard - Premium Design v2.0
Modern glassmorphism design with sidebar navigation
"""

def _fecha_corta(s):
    from datetime import datetime as _dt
    if not s:
        return '—'
    try:
        return _dt.fromisoformat(str(s).replace('Z', '+00:00')).astimezone().strftime('%d/%m/%Y %H:%M')
    except Exception:
        return str(s)[:16]


def _uso_herramientas(data):
    """Cifras de uso de las herramientas (registros anónimos del Gist de la web)."""
    from datetime import datetime as _dt, timedelta as _td
    casos = data.get("revisor_casos") or []
    hace7 = (_dt.now() - _td(days=7)).isoformat()
    cv = (data.get("herramientas_uso") or {}).get("generador-cv") or {}
    ev = cv.get("eventos") or {}
    hoy = _dt.now().date()
    cv_semana = 0
    for d, eventos in (cv.get("porDia") or {}).items():
        try:
            if (hoy - _dt.fromisoformat(d).date()).days < 7:
                cv_semana += sum(v for k, v in eventos.items() if k.startswith("generado"))
        except Exception:
            pass
    cola = data.get("cv_queue") or []
    estados = {}
    for i in cola:
        estados[i.get("status", "?")] = estados.get(i.get("status", "?"), 0) + 1
    pagados = [c for c in casos if c.get("pagado")]
    return {
        "rev_total": len(casos),
        "rev_semana": sum(1 for c in casos if str(c.get("creado", "")) >= hace7),
        "rev_cartas": sum(1 for c in casos if c.get("carta")),
        "rev_pagos": len(pagados),
        "rev_ingresos": sum(c.get("importe", 0) or 0 for c in pagados),
        "rev_reclamable": sum(c.get("reclamableNeto", 0) or 0 for c in casos),
        "rev_ultimos": sorted(casos, key=lambda c: str(c.get("creado", "")), reverse=True)[:15],
        "cv_generados": sum(v for k, v in ev.items() if k.startswith("generado")),
        "cv_semana": cv_semana,
        "cv_gratis": ev.get("generado-gratis", 0),
        "cv_pago": ev.get("generado-premium", 0) + ev.get("generado-tras-pago", 0),
        "cv_limite": ev.get("limite-alcanzado", 0),
        "cv_pagos_iniciados": ev.get("pago-iniciado", 0),
        "cv_ultimo": cv.get("ultimo"),
        "tr_total": len(cola),
        "tr_ok": estados.get("completed", 0),
        "tr_pend": estados.get("pending", 0),
        "tr_error": estados.get("error", 0),
    }


def _herramientas_tab_html(data):
    """Pestaña 'Herramientas': revisor de nóminas, generador y traductor de CV."""
    u = _uso_herramientas(data)
    docs = {"nomina": "nóminas", "contrato": "contrato", "banco": "banco", "certificado": "certificados", "accidente": "Suva"}

    def kpi(label, valor, nota, color=""):
        return (f'<div class="kpi-card {color}"><div class="kpi-header"><span class="kpi-label">{label}</span></div>'
                f'<div class="kpi-value">{valor}</div><div class="kpi-comparison">{nota}</div></div>')

    filas = ""
    for i, c in enumerate(u["rev_ultimos"], 1):
        d = ", ".join(f'{n} {docs.get(k, k)}' for k, n in (c.get("documentos") or {}).items()) or "—"
        filas += (f'<tr><td>{i}</td><td>{_fecha_corta(c.get("creado"))}</td><td>{d}</td>'
                  f'<td style="text-align:right">CHF {c.get("reclamableNeto", 0) or 0:,.2f}</td>'
                  f'<td style="text-align:right">CHF {c.get("pendienteNeto", 0) or 0:,.2f}</td>'
                  f'<td style="text-align:center">{"✅" if c.get("carta") else "—"}</td>'
                  f'<td style="text-align:center">{"✅" if c.get("pagado") else "—"}</td></tr>')
    if not filas:
        filas = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:40px;">Todavía no hay revisiones</td></tr>'

    return f'''
        <!-- HERRAMIENTAS TAB -->
        <div id="herramientas" class="tab-content">
            <div class="section-header"><span class="section-title">🔍 Revisor de nóminas, contrato y pagos</span></div>
            <div class="grid grid-5" style="margin-bottom: 16px;">
                {kpi("Revisiones", u["rev_total"], f'{u["rev_semana"]} en los últimos 7 días', "blue")}
                {kpi("Cartas generadas", u["rev_cartas"], "una por revisión", "amber")}
                {kpi("Pagos", u["rev_pagos"], f'CHF {u["rev_ingresos"]:,.2f}', "green")}
                {kpi("Reclamable detectado", f'{u["rev_reclamable"]:,.0f}', "CHF netos, suma de todas", "purple")}
                {kpi("Última revisión", _fecha_corta(u["rev_ultimos"][0].get("creado")).split(" ")[0] if u["rev_ultimos"] else "—", _fecha_corta(u["rev_ultimos"][0].get("creado")).split(" ")[-1] if u["rev_ultimos"] else "")}
            </div>
            <div class="card" style="overflow-x: auto; margin-bottom: 32px;">
                <table class="table">
                    <thead><tr><th style="width:40px;">#</th><th>Fecha</th><th>Documentos</th><th style="text-align:right">Reclamable</th><th style="text-align:right">Pendiente</th><th style="text-align:center">Carta</th><th style="text-align:center">Pagado</th></tr></thead>
                    <tbody>{filas}</tbody>
                </table>
                <p style="color: var(--text-muted); font-size: 12px; margin-top: 12px;">Registro anónimo: sin nombres, empresas ni datos de salud.</p>
            </div>

            <div class="section-header"><span class="section-title">📝 Generador de CV suizo</span></div>
            <div class="grid grid-5" style="margin-bottom: 8px;">
                {kpi("CV generados", u["cv_generados"], f'{u["cv_semana"]} en los últimos 7 días', "blue")}
                {kpi("Gratis (1.º CV)", u["cv_gratis"], "primer CV sin pagar")}
                {kpi("Premium / tras pagar", u["cv_pago"], "con pago o Premium", "green")}
                {kpi("Llegaron al límite", u["cv_limite"], "vieron el aviso de pago", "amber")}
                {kpi("Pagos iniciados", u["cv_pagos_iniciados"], f'último uso: {_fecha_corta(u["cv_ultimo"])}')}
            </div>
            <p style="color: var(--text-muted); font-size: 12px; margin-bottom: 32px;">Se registra desde el 09/12/2026 (antes no se guardaba el uso).</p>

            <div class="section-header"><span class="section-title">🌐 Traductor de CV</span></div>
            <div class="grid grid-4">
                {kpi("CV enviados", u["tr_total"], "en la cola", "blue")}
                {kpi("Traducidos", u["tr_ok"], "completados", "green")}
                {kpi("Pendientes", u["tr_pend"], "por traducir", "amber")}
                {kpi("Con error", u["tr_error"], "fallidos")}
            </div>
        </div>
'''


def generate_pro_dashboard_html(data, metrics):
    """Genera HTML completo con diseño premium moderno"""

    from datetime import datetime

    # Extraer métricas
    sessions_28d = metrics['sessions_28d']
    users_28d = metrics['users_28d']
    pageviews_28d = metrics['pageviews_28d']
    bounce = metrics['bounce']
    duration = metrics['duration']
    growth_sessions = metrics['growth_sessions']
    growth_users = metrics['growth_users']
    rt_users = metrics['rt_users']
    total_users = metrics['total_users']
    mrr = metrics['mrr']
    revenue_30d = metrics['revenue_30d']
    health_score = metrics['health_score']
    health_color = metrics['health_color']
    tech_health = metrics['tech_health']
    tech_ok = metrics['tech_ok']
    tech_total = metrics['tech_total']
    tech_color = '#10b981' if tech_health >= 80 else '#f59e0b' if tech_health >= 60 else '#ef4444'

    # Extraer datos con defaults seguros (evitar {{}} en f-strings)
    brevo_data = data.get("brevo") or {}
    brevo_total_subs = brevo_data.get("totalSubscribers", 0)
    brevo_blacklisted = brevo_data.get("totalBlacklisted", 0)
    brevo_active = brevo_total_subs - brevo_blacklisted

    fb_page = data.get("fb_page") or {}
    fb_followers = fb_page.get("followers_count", 0)
    fb_posts = data.get("fb_posts") or []

    # Calcular engagement de FB
    fb_engagement = 0
    for p in fb_posts:
        likes = (p.get("likes") or {}).get("summary", {}).get("total_count", 0)
        comments = (p.get("comments") or {}).get("summary", {}).get("total_count", 0)
        shares = (p.get("shares") or {}).get("count", 0)
        fb_engagement += likes + comments + shares

    ig_account = data.get("ig_account") or {}
    ig_followers = ig_account.get("followers_count", 0)

    # Generar tabla de usuarios OAuth
    oauth_users = data.get("oauth_users") or []
    users_table_rows = ""
    for i, user in enumerate(oauth_users, 1):
        email = user.get("email", "—")
        nombre = user.get("nombre", "—")
        provider = user.get("provider", "—")
        source = user.get("source", "—")
        created = user.get("createdAt", "")[:10] if user.get("createdAt") else "—"
        logins = user.get("loginCount", 0)
        last_login = user.get("lastLoginAt", "")[:10] if user.get("lastLoginAt") else "—"

        provider_badge = "badge-info" if provider == "google" else "badge-warning"
        provider_icon = "🔵" if provider == "google" else "✉️"

        users_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td>
                    <div style="font-weight: 600;">{nombre}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">{email}</div>
                </td>
                <td><span class="badge {provider_badge}">{provider_icon} {provider}</span></td>
                <td>{created}</td>
                <td style="text-align: center;">{logins}</td>
                <td>{last_login}</td>
            </tr>'''

    # Generar tabla de José referidos
    jose_refs = data.get("jose_refs") or []
    jose_table_rows = ""
    for i, ref in enumerate(jose_refs, 1):
        nombre = ref.get("nombre", "—")
        email = ref.get("email", "—")
        telefono = ref.get("telefono", "—")
        created = ref.get("createdAt", "")[:10] if ref.get("createdAt") else "—"
        jose_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td style="font-weight: 600;">{nombre}</td>
                <td>{email}</td>
                <td>{telefono}</td>
                <td>{created}</td>
            </tr>'''

    # Generar tabla de citas UNIA
    unia_citas = data.get("unia_citas") or []
    unia_table_rows = ""
    for i, cita in enumerate(unia_citas, 1):
        nombre = cita.get("nombre", "—")
        email = cita.get("email", "—")
        tipo = cita.get("tipo", "—")
        created = cita.get("createdAt", "")[:10] if cita.get("createdAt") else "—"
        unia_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td style="font-weight: 600;">{nombre}</td>
                <td>{email}</td>
                <td><span class="badge badge-info">{tipo}</span></td>
                <td>{created}</td>
            </tr>'''

    # Generar tabla de suscriptores newsletter (del Gist, copia local)
    newsletter_subs = data.get("newsletter_subs") or []

    # Brevo es la fuente de verdad para suscriptores de email
    brevo_total = brevo_data.get("totalSubscribers", 0)
    brevo_blacklisted_count = brevo_data.get("totalBlacklisted", 0)

    # Usuarios con cuenta OAuth
    users_with_account = len(oauth_users)
    newsletter_table_rows = ""
    for i, sub in enumerate(newsletter_subs, 1):
        email = sub.get("email", "—")
        nombre = sub.get("nombre", "—")
        source = sub.get("source", "—")
        created = sub.get("createdAt", "")[:10] if sub.get("createdAt") else "—"
        last_email = sub.get("lastEmailAt", "")[:10] if sub.get("lastEmailAt") else "—"
        blacklisted = sub.get("blacklisted", False)
        status_class = "badge-danger" if blacklisted else "badge-success"
        status_text = "Baja" if blacklisted else "Activo"
        newsletter_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td>
                    <div style="font-weight: 600;">{nombre}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">{email}</div>
                </td>
                <td>{source}</td>
                <td>{created}</td>
                <td>{last_email}</td>
                <td><span class="badge {status_class}">{status_text}</span></td>
            </tr>'''

    # Generar tabla de CVs
    cv_queue = data.get("cv_queue") or []
    cv_table_rows = ""
    for i, cv in enumerate(cv_queue, 1):
        email = cv.get("email", "—")
        filename = cv.get("fileName", "—")
        status = cv.get("status", "—")
        created = cv.get("createdAt", "")[:10] if cv.get("createdAt") else "—"
        status_class = "badge-success" if status == "completed" else "badge-warning" if status == "pending" else "badge-info"
        cv_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td>{email}</td>
                <td style="font-size: 12px;">{filename}</td>
                <td><span class="badge {status_class}">{status}</span></td>
                <td>{created}</td>
            </tr>'''

    # Generar tabla de historias
    historias = data.get("historias") or []
    historias_table_rows = ""
    for i, h in enumerate(historias, 1):
        autor = h.get("autorNombre", "—")
        email = h.get("autorEmail", "—")
        titulo = h.get("titulo", "—")[:40] + "..." if len(h.get("titulo", "")) > 40 else h.get("titulo", "—")
        created = h.get("createdAt", "")[:10] if h.get("createdAt") else "—"
        historias_table_rows += f'''
            <tr>
                <td style="font-weight: 600;">{i}</td>
                <td style="font-weight: 600;">{autor}</td>
                <td>{email}</td>
                <td>{titulo}</td>
                <td>{created}</td>
            </tr>'''

    # Calcular métricas adicionales
    pages_per_session = pageviews_28d / sessions_28d if sessions_28d > 0 else 0
    prev_sessions = int(sessions_28d / (1 + growth_sessions/100)) if growth_sessions != -100 else 0
    prev_users = int(users_28d / (1 + growth_users/100)) if growth_users != -100 else 0

    # Generar alertas
    alerts_html = ""
    if tech_health < 80:
        alerts_html += f'''
        <div class="alert alert-warning">
            <div class="alert-icon">⚠️</div>
            <div class="alert-content">
                <div class="alert-title">Alerta de Sistema</div>
                <div class="alert-text">{tech_total - tech_ok} servicio(s) requieren atención. Health: {tech_health}%</div>
            </div>
            <button class="alert-action" onclick="showTab('techstack')">Ver detalles →</button>
        </div>'''
    if growth_sessions < -10:
        alerts_html += f'''
        <div class="alert alert-danger">
            <div class="alert-icon">📉</div>
            <div class="alert-content">
                <div class="alert-title">Caída en Tráfico</div>
                <div class="alert-text">Las sesiones cayeron {abs(growth_sessions):.1f}% vs período anterior</div>
            </div>
        </div>'''
    if rt_users > 5:
        alerts_html += f'''
        <div class="alert alert-success">
            <div class="alert-icon">🔥</div>
            <div class="alert-content">
                <div class="alert-title">Tráfico Alto</div>
                <div class="alert-text">{rt_users} usuarios navegando ahora mismo</div>
            </div>
        </div>'''

    html = f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>HispanosEnSuiza | Executive Dashboard</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<script>
setTimeout(() => location.reload(true), 60000);
let activeTab = localStorage.getItem('activeTab') || 'overview';

function showTab(tabId) {{
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    document.querySelector(`[data-tab="${{tabId}}"]`).classList.add('active');
    localStorage.setItem('activeTab', tabId);
    activeTab = tabId;
}}

function toggleSection(id) {{
    const section = document.getElementById(id);
    const icon = document.getElementById(id + '-icon');
    const isHidden = section.style.display === 'none';
    section.style.display = isHidden ? 'block' : 'none';
    icon.textContent = isHidden ? '−' : '+';
    icon.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(-90deg)';
}}

window.addEventListener('load', function() {{
    showTab(activeTab);

    // Animate numbers on load
    document.querySelectorAll('[data-animate]').forEach(el => {{
        const target = parseInt(el.getAttribute('data-animate'));
        let current = 0;
        const increment = target / 30;
        const timer = setInterval(() => {{
            current += increment;
            if (current >= target) {{
                current = target;
                clearInterval(timer);
            }}
            el.textContent = Math.floor(current).toLocaleString();
        }}, 30);
    }});
}});
</script>
<style>
:root {{
    --bg-primary: #0a0e17;
    --bg-secondary: #111827;
    --bg-card: rgba(17, 24, 39, 0.8);
    --bg-card-hover: rgba(31, 41, 55, 0.9);
    --border-color: rgba(55, 65, 81, 0.5);
    --border-hover: rgba(99, 102, 241, 0.5);
    --text-primary: #f9fafb;
    --text-secondary: #9ca3af;
    --text-muted: #6b7280;
    --accent-blue: #6366f1;
    --accent-purple: #8b5cf6;
    --accent-cyan: #06b6d4;
    --accent-green: #10b981;
    --accent-amber: #f59e0b;
    --accent-red: #ef4444;
    --gradient-primary: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    --gradient-success: linear-gradient(135deg, #10b981 0%, #06b6d4 100%);
    --gradient-warning: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
    --shadow-lg: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    --shadow-glow: 0 0 40px rgba(99, 102, 241, 0.15);
}}

* {{ margin: 0; padding: 0; box-sizing: border-box; }}

body {{
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: var(--bg-primary);
    color: var(--text-primary);
    font-size: 14px;
    line-height: 1.6;
    min-height: 100vh;
}}

/* Sidebar */
.sidebar {{
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    width: 280px;
    background: var(--bg-secondary);
    border-right: 1px solid var(--border-color);
    display: flex;
    flex-direction: column;
    z-index: 100;
}}

.sidebar-header {{
    padding: 24px;
    border-bottom: 1px solid var(--border-color);
}}

.logo {{
    display: flex;
    align-items: center;
    gap: 12px;
}}

.logo-icon {{
    width: 44px;
    height: 44px;
    background: var(--gradient-primary);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    box-shadow: var(--shadow-glow);
}}

.logo-text {{
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -0.02em;
}}

.logo-subtitle {{
    font-size: 11px;
    color: var(--text-muted);
    font-weight: 500;
    margin-top: 2px;
}}

/* Navigation */
.nav {{
    flex: 1;
    padding: 16px 12px;
    overflow-y: auto;
}}

.nav-section {{
    margin-bottom: 24px;
}}

.nav-section-title {{
    font-size: 10px;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1px;
    padding: 0 12px;
    margin-bottom: 8px;
}}

.nav-item {{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s ease;
    color: var(--text-secondary);
    font-weight: 500;
    margin-bottom: 4px;
    border: 1px solid transparent;
}}

.nav-item:hover {{
    background: var(--bg-card);
    color: var(--text-primary);
}}

.nav-item.active {{
    background: var(--gradient-primary);
    color: white;
    box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
}}

.nav-item-icon {{
    font-size: 18px;
    width: 24px;
    text-align: center;
}}

.nav-item-badge {{
    margin-left: auto;
    background: rgba(99, 102, 241, 0.2);
    color: var(--accent-blue);
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
}}

.nav-item.active .nav-item-badge {{
    background: rgba(255, 255, 255, 0.2);
    color: white;
}}

/* Health indicator in sidebar */
.sidebar-health {{
    padding: 16px;
    margin: 12px;
    background: var(--bg-card);
    border-radius: 12px;
    border: 1px solid var(--border-color);
}}

.health-header {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}}

.health-label {{
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}}

.health-value {{
    font-size: 20px;
    font-weight: 800;
    color: {tech_color};
}}

.health-bar {{
    height: 6px;
    background: var(--bg-primary);
    border-radius: 3px;
    overflow: hidden;
}}

.health-bar-fill {{
    height: 100%;
    background: {tech_color};
    border-radius: 3px;
    width: {tech_health}%;
    transition: width 1s ease;
}}

.health-status {{
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    font-size: 12px;
    color: var(--text-secondary);
}}

.health-dot {{
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: {tech_color};
    animation: pulse 2s infinite;
}}

@keyframes pulse {{
    0%, 100% {{ opacity: 1; }}
    50% {{ opacity: 0.5; }}
}}

/* Main Content */
.main {{
    margin-left: 280px;
    min-height: 100vh;
}}

/* Header */
.header {{
    position: sticky;
    top: 0;
    z-index: 50;
    background: rgba(10, 14, 23, 0.9);
    backdrop-filter: blur(20px);
    border-bottom: 1px solid var(--border-color);
    padding: 16px 32px;
}}

.header-content {{
    display: flex;
    align-items: center;
    justify-content: space-between;
}}

.header-title {{
    font-size: 20px;
    font-weight: 700;
}}

.header-subtitle {{
    font-size: 13px;
    color: var(--text-muted);
    margin-top: 2px;
}}

.header-stats {{
    display: flex;
    gap: 32px;
}}

.header-stat {{
    text-align: right;
}}

.header-stat-value {{
    font-size: 20px;
    font-weight: 800;
    color: var(--text-primary);
}}

.header-stat-label {{
    font-size: 11px;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}}

.live-indicator {{
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(16, 185, 129, 0.1);
    padding: 8px 16px;
    border-radius: 20px;
    border: 1px solid rgba(16, 185, 129, 0.3);
}}

.live-dot {{
    width: 10px;
    height: 10px;
    background: var(--accent-green);
    border-radius: 50%;
    animation: pulse 1.5s infinite;
}}

.live-text {{
    font-size: 13px;
    font-weight: 600;
    color: var(--accent-green);
}}

/* Content Area */
.content {{
    padding: 32px;
}}

.tab-content {{
    display: none;
}}

.tab-content.active {{
    display: block;
    animation: fadeIn 0.3s ease;
}}

@keyframes fadeIn {{
    from {{ opacity: 0; transform: translateY(10px); }}
    to {{ opacity: 1; transform: translateY(0); }}
}}

/* Alerts */
.alerts {{
    margin-bottom: 24px;
}}

.alert {{
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 20px;
    border-radius: 12px;
    margin-bottom: 12px;
    border: 1px solid;
}}

.alert-success {{
    background: rgba(16, 185, 129, 0.1);
    border-color: rgba(16, 185, 129, 0.3);
}}

.alert-warning {{
    background: rgba(245, 158, 11, 0.1);
    border-color: rgba(245, 158, 11, 0.3);
}}

.alert-danger {{
    background: rgba(239, 68, 68, 0.1);
    border-color: rgba(239, 68, 68, 0.3);
}}

.alert-icon {{
    font-size: 24px;
}}

.alert-content {{
    flex: 1;
}}

.alert-title {{
    font-weight: 700;
    font-size: 14px;
    margin-bottom: 2px;
}}

.alert-text {{
    font-size: 13px;
    color: var(--text-secondary);
}}

.alert-action {{
    background: rgba(255, 255, 255, 0.1);
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    color: var(--text-primary);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}}

.alert-action:hover {{
    background: rgba(255, 255, 255, 0.2);
}}

/* Grid */
.grid {{
    display: grid;
    gap: 20px;
}}

.grid-5 {{ grid-template-columns: repeat(5, 1fr); }}
.grid-4 {{ grid-template-columns: repeat(4, 1fr); }}
.grid-3 {{ grid-template-columns: repeat(3, 1fr); }}
.grid-2 {{ grid-template-columns: repeat(2, 1fr); }}

@media (max-width: 1400px) {{
    .grid-5 {{ grid-template-columns: repeat(3, 1fr); }}
    .grid-4 {{ grid-template-columns: repeat(2, 1fr); }}
}}

@media (max-width: 1024px) {{
    .grid-4, .grid-3 {{ grid-template-columns: repeat(2, 1fr); }}
}}

/* KPI Cards */
.kpi-card {{
    background: var(--bg-card);
    backdrop-filter: blur(10px);
    border-radius: 16px;
    padding: 24px;
    border: 1px solid var(--border-color);
    transition: all 0.3s ease;
    position: relative;
    overflow: hidden;
}}

.kpi-card:hover {{
    border-color: var(--border-hover);
    transform: translateY(-2px);
    box-shadow: var(--shadow-glow);
}}

.kpi-card::before {{
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
}}

.kpi-card.blue::before {{ background: var(--gradient-primary); }}
.kpi-card.green::before {{ background: var(--gradient-success); }}
.kpi-card.amber::before {{ background: var(--gradient-warning); }}
.kpi-card.purple::before {{ background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%); }}

.kpi-header {{
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
}}

.kpi-label {{
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
}}

.kpi-badge {{
    font-size: 11px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 6px;
}}

.kpi-badge.up {{
    background: rgba(16, 185, 129, 0.15);
    color: var(--accent-green);
}}

.kpi-badge.down {{
    background: rgba(239, 68, 68, 0.15);
    color: var(--accent-red);
}}

.kpi-badge.neutral {{
    background: rgba(107, 114, 128, 0.15);
    color: var(--text-muted);
}}

.kpi-value {{
    font-size: 36px;
    font-weight: 800;
    line-height: 1;
    margin-bottom: 8px;
    letter-spacing: -0.02em;
}}

.kpi-unit {{
    font-size: 16px;
    font-weight: 600;
    color: var(--text-muted);
    margin-left: 4px;
}}

.kpi-comparison {{
    font-size: 13px;
    color: var(--text-secondary);
}}

.kpi-sparkline {{
    height: 40px;
    margin-top: 16px;
    display: flex;
    align-items: flex-end;
    gap: 3px;
}}

.kpi-sparkline-bar {{
    flex: 1;
    background: rgba(99, 102, 241, 0.3);
    border-radius: 2px;
    transition: all 0.3s;
    min-height: 4px;
}}

.kpi-sparkline-bar:hover {{
    background: rgba(99, 102, 241, 0.6);
}}

/* Section Headers */
.section-header {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 24px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: 12px;
    margin: 32px 0 16px;
    cursor: pointer;
    transition: all 0.2s;
}}

.section-header:hover {{
    border-color: var(--border-hover);
    background: var(--bg-card-hover);
}}

.section-title {{
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.01em;
}}

.section-toggle {{
    font-size: 18px;
    color: var(--text-muted);
    transition: transform 0.3s;
}}

/* Cards */
.card {{
    background: var(--bg-card);
    border-radius: 12px;
    padding: 24px;
    border: 1px solid var(--border-color);
    transition: all 0.2s;
}}

.card:hover {{
    border-color: var(--border-hover);
}}

.card-title {{
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
}}

/* Tables */
.table {{
    width: 100%;
    border-collapse: collapse;
}}

.table th {{
    text-align: left;
    padding: 14px 16px;
    font-size: 11px;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    border-bottom: 1px solid var(--border-color);
    background: rgba(0, 0, 0, 0.2);
}}

.table td {{
    padding: 14px 16px;
    border-bottom: 1px solid rgba(55, 65, 81, 0.3);
    font-size: 13px;
}}

.table tbody tr {{
    transition: background 0.2s;
}}

.table tbody tr:hover {{
    background: var(--bg-card-hover);
}}

/* Stat Rows */
.stat-row {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 0;
    border-bottom: 1px solid rgba(55, 65, 81, 0.3);
}}

.stat-row:last-child {{
    border-bottom: none;
}}

.stat-label {{
    color: var(--text-secondary);
    font-weight: 500;
}}

.stat-value {{
    font-weight: 700;
    font-size: 15px;
}}

/* Badges */
.badge {{
    display: inline-block;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
}}

.badge-success {{
    background: rgba(16, 185, 129, 0.15);
    color: var(--accent-green);
}}

.badge-warning {{
    background: rgba(245, 158, 11, 0.15);
    color: var(--accent-amber);
}}

.badge-danger {{
    background: rgba(239, 68, 68, 0.15);
    color: var(--accent-red);
}}

.badge-info {{
    background: rgba(99, 102, 241, 0.15);
    color: var(--accent-blue);
}}

/* Status indicators */
.status-dot {{
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
    margin-right: 8px;
}}

.status-ok {{ background: var(--accent-green); box-shadow: 0 0 10px rgba(16, 185, 129, 0.5); }}
.status-warning {{ background: var(--accent-amber); box-shadow: 0 0 10px rgba(245, 158, 11, 0.5); }}
.status-error {{ background: var(--accent-red); box-shadow: 0 0 10px rgba(239, 68, 68, 0.5); }}

/* Chart bars */
.chart-bar {{
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;
}}

.chart-label {{
    min-width: 150px;
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
}}

.chart-bar-bg {{
    flex: 1;
    height: 10px;
    background: var(--bg-primary);
    border-radius: 5px;
    overflow: hidden;
}}

.chart-bar-fill {{
    height: 100%;
    background: var(--gradient-primary);
    border-radius: 5px;
    transition: width 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}}

.chart-value {{
    min-width: 60px;
    text-align: right;
    font-size: 14px;
    font-weight: 700;
}}

/* Collapsible */
.collapsible {{
    margin-bottom: 24px;
}}

/* Footer */
.footer {{
    text-align: center;
    padding: 32px;
    color: var(--text-muted);
    font-size: 12px;
    border-top: 1px solid var(--border-color);
    margin-top: 40px;
}}

.footer-brand {{
    font-weight: 700;
    margin-bottom: 4px;
}}

/* Responsive */
@media (max-width: 1200px) {{
    .sidebar {{ width: 240px; }}
    .main {{ margin-left: 240px; }}
}}

@media (max-width: 768px) {{
    .sidebar {{ display: none; }}
    .main {{ margin-left: 0; }}
}}
</style>
</head>
<body>

<!-- Sidebar -->
<aside class="sidebar">
    <div class="sidebar-header">
        <div class="logo">
            <div class="logo-icon">🇨🇭</div>
            <div>
                <div class="logo-text">HispanosEnSuiza</div>
                <div class="logo-subtitle">Executive Dashboard</div>
            </div>
        </div>
    </div>

    <nav class="nav">
        <div class="nav-section">
            <div class="nav-section-title">Principal</div>
            <div class="nav-item active" data-tab="overview" onclick="showTab('overview')">
                <span class="nav-item-icon">📊</span>
                <span>Overview</span>
            </div>
            <div class="nav-item" data-tab="analytics" onclick="showTab('analytics')">
                <span class="nav-item-icon">📈</span>
                <span>Analytics</span>
            </div>
            <div class="nav-item" data-tab="search" onclick="showTab('search')">
                <span class="nav-item-icon">🔍</span>
                <span>Search Console</span>
            </div>
        </div>

        <div class="nav-section">
            <div class="nav-section-title">Marketing</div>
            <div class="nav-item" data-tab="email" onclick="showTab('email')">
                <span class="nav-item-icon">✉️</span>
                <span>Email</span>
                <span class="nav-item-badge">{brevo_total_subs:,}</span>
            </div>
            <div class="nav-item" data-tab="social" onclick="showTab('social')">
                <span class="nav-item-icon">📱</span>
                <span>Redes</span>
            </div>
<div class="nav-item" data-tab="videos" onclick="showTab('videos')">
                <span class="nav-item-icon">🎬</span>
                <span>Vídeos</span>
            </div>
        </div>

        <div class="nav-section">
            <div class="nav-section-title">Negocio</div>
            <div class="nav-item" data-tab="revenue" onclick="showTab('revenue')">
                <span class="nav-item-icon">💰</span>
                <span>Revenue</span>
                <span class="nav-item-badge">CHF {mrr:,.0f}</span>
            </div>
            <div class="nav-item" data-tab="herramientas" onclick="showTab('herramientas')">
                <span class="nav-item-icon">🧰</span>
                <span>Herramientas</span>
                <span class="nav-item-badge">{_uso_herramientas(data)["rev_total"] + _uso_herramientas(data)["cv_generados"]}</span>
            </div>
            <div class="nav-item" data-tab="users" onclick="showTab('users')">
                <span class="nav-item-icon">👥</span>
                <span>Usuarios</span>
                <span class="nav-item-badge">{users_with_account}</span>
            </div>
        </div>

        <div class="nav-section">
            <div class="nav-section-title">Sistema</div>
            <div class="nav-item" data-tab="techstack" onclick="showTab('techstack')">
                <span class="nav-item-icon">⚙️</span>
                <span>Tech Stack</span>
                <span class="nav-item-badge">{tech_ok}/{tech_total}</span>
            </div>
        </div>
    </nav>

    <div class="sidebar-health">
        <div class="health-header">
            <span class="health-label">System Health</span>
            <span class="health-value">{tech_health}%</span>
        </div>
        <div class="health-bar">
            <div class="health-bar-fill"></div>
        </div>
        <div class="health-status">
            <span class="health-dot"></span>
            <span>{tech_ok} de {tech_total} servicios activos</span>
        </div>
    </div>
</aside>

<!-- Main Content -->
<main class="main">
    <header class="header">
        <div class="header-content">
            <div>
                <div class="header-title">Performance Overview</div>
                <div class="header-subtitle">{datetime.now().strftime('%A, %d %B %Y')} • Actualizado {datetime.now().strftime('%H:%M')}</div>
            </div>
            <div class="header-stats">
                <div class="header-stat" style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%); border-radius: 8px; padding: 8px 16px;">
                    <div class="header-stat-value" style="color: var(--accent-green); font-size: 24px;">{users_with_account}</div>
                    <div class="header-stat-label">Usuarios</div>
                </div>
                <div class="header-stat" style="background: rgba(99, 102, 241, 0.15); border-radius: 8px; padding: 8px 16px;">
                    <div class="header-stat-value" style="color: var(--accent-blue); font-size: 24px;">{brevo_total}</div>
                    <div class="header-stat-label">Newsletter</div>
                </div>
                <div class="header-stat">
                    <div class="header-stat-value">{sessions_28d:,}</div>
                    <div class="header-stat-label">Sessions 28d</div>
                </div>
                <div class="header-stat">
                    <div class="header-stat-value">CHF {mrr:,.0f}</div>
                    <div class="header-stat-label">MRR</div>
                </div>
                <div class="live-indicator">
                    <span class="live-dot"></span>
                    <span class="live-text">{rt_users} Live</span>
                </div>
            </div>
        </div>
    </header>

    <div class="content">
        <!-- Alerts -->
        <div class="alerts">
            {alerts_html}
        </div>

        <!-- OVERVIEW TAB -->
        <div id="overview" class="tab-content active">
            <div class="grid grid-4" style="margin-bottom: 24px;">
                <div class="kpi-card blue">
                    <div class="kpi-header">
                        <span class="kpi-label">Total Sessions</span>
                        <span class="kpi-badge {'up' if growth_sessions > 0 else 'down' if growth_sessions < 0 else 'neutral'}">
                            {'+' if growth_sessions > 0 else ''}{growth_sessions:.1f}%
                        </span>
                    </div>
                    <div class="kpi-value" data-animate="{sessions_28d}">{sessions_28d:,}</div>
                    <div class="kpi-comparison">vs {prev_sessions:,} período anterior</div>
                    <div class="kpi-sparkline">
                        <div class="kpi-sparkline-bar" style="height: 60%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 45%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 70%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 55%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 80%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 65%;"></div>
                        <div class="kpi-sparkline-bar" style="height: 100%;"></div>
                    </div>
                </div>

                <div class="kpi-card green">
                    <div class="kpi-header">
                        <span class="kpi-label">Active Users</span>
                        <span class="kpi-badge {'up' if growth_users > 0 else 'down' if growth_users < 0 else 'neutral'}">
                            {'+' if growth_users > 0 else ''}{growth_users:.1f}%
                        </span>
                    </div>
                    <div class="kpi-value" data-animate="{users_28d}">{users_28d:,}</div>
                    <div class="kpi-comparison">vs {prev_users:,} período anterior</div>
                    <div class="kpi-sparkline">
                        <div class="kpi-sparkline-bar" style="height: 50%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 65%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 55%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 75%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 85%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 70%; background: rgba(16, 185, 129, 0.3);"></div>
                        <div class="kpi-sparkline-bar" style="height: 100%; background: rgba(16, 185, 129, 0.3);"></div>
                    </div>
                </div>

                <div class="kpi-card purple">
                    <div class="kpi-header">
                        <span class="kpi-label">MRR</span>
                        <span class="kpi-badge {'up' if mrr > 0 else 'neutral'}">{'Active' if mrr > 0 else 'Starting'}</span>
                    </div>
                    <div class="kpi-value">
                        {mrr:,.0f}<span class="kpi-unit">CHF</span>
                    </div>
                    <div class="kpi-comparison">Monthly Recurring Revenue</div>
                </div>

                <div class="kpi-card amber">
                    <div class="kpi-header">
                        <span class="kpi-label">Engagement</span>
                        <span class="kpi-badge {'up' if pages_per_session >= 2 else 'down' if pages_per_session < 1.5 else 'neutral'}">
                            {pages_per_session:.2f} pg/sess
                        </span>
                    </div>
                    <div class="kpi-value" data-animate="{pageviews_28d}">{pageviews_28d:,}</div>
                    <div class="kpi-comparison">Total Page Views</div>
                </div>
            </div>

            <div class="grid grid-2" style="margin-bottom: 24px;">
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Bounce Rate</span>
                        <span class="kpi-badge {'up' if bounce < 60 else 'down' if bounce > 70 else 'neutral'}">
                            {'Good' if bounce < 60 else 'High' if bounce > 70 else 'Normal'}
                        </span>
                    </div>
                    <div class="kpi-value">{bounce:.1f}<span class="kpi-unit">%</span></div>
                    <div class="kpi-comparison">% de visitas que se van inmediatamente</div>
                </div>

                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Avg. Session Duration</span>
                        <span class="kpi-badge {'up' if duration > 120 else 'down' if duration < 60 else 'neutral'}">
                            {'Strong' if duration > 120 else 'Low' if duration < 60 else 'Average'}
                        </span>
                    </div>
                    <div class="kpi-value">{duration:.0f}<span class="kpi-unit">seg</span></div>
                    <div class="kpi-comparison">Tiempo promedio en la web</div>
                </div>
            </div>

            <div class="section-header" onclick="toggleSection('traffic-details')">
                <span class="section-title">📊 Detalles de Tráfico</span>
                <span class="section-toggle" id="traffic-details-icon">−</span>
            </div>
            <div id="traffic-details" class="collapsible">
                <div class="card">
                    <div class="stat-row">
                        <span class="stat-label">Total Sessions (28d)</span>
                        <span class="stat-value">{sessions_28d:,}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">Active Users (28d)</span>
                        <span class="stat-value">{users_28d:,}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">Page Views</span>
                        <span class="stat-value">{pageviews_28d:,}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">Pages per Session</span>
                        <span class="stat-value">{pages_per_session:.2f}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">Bounce Rate</span>
                        <span class="stat-value" style="color: {'var(--accent-green)' if bounce < 60 else 'var(--accent-red)' if bounce > 70 else 'var(--text-primary)'};">{bounce:.1f}%</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">Avg. Duration</span>
                        <span class="stat-value">{int(duration//60)}m {int(duration%60)}s</span>
                    </div>
                </div>
            </div>

            <div class="section-header" onclick="toggleSection('audience-sec')">
                <span class="section-title">👥 Audiencia</span>
                <span class="section-toggle" id="audience-sec-icon">−</span>
            </div>
            <div id="audience-sec" class="collapsible">
                <div class="grid grid-3">
                    <div class="card" style="text-align: center;">
                        <div style="font-size: 48px; font-weight: 900; color: var(--accent-blue); margin-bottom: 8px;">{total_users}</div>
                        <div style="font-size: 13px; color: var(--text-muted); font-weight: 600;">Usuarios Registrados</div>
                    </div>
                    <div class="card" style="text-align: center;">
                        <div style="font-size: 48px; font-weight: 900; color: var(--accent-green); margin-bottom: 8px;">{rt_users}</div>
                        <div style="font-size: 13px; color: var(--text-muted); font-weight: 600;">En Vivo Ahora</div>
                    </div>
                    <div class="card" style="text-align: center;">
                        <div style="font-size: 48px; font-weight: 900; color: var(--accent-purple); margin-bottom: 8px;">{brevo_total_subs:,}</div>
                        <div style="font-size: 13px; color: var(--text-muted); font-weight: 600;">Suscriptores Email</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- ANALYTICS TAB -->
        <div id="analytics" class="tab-content">
            <div class="card" style="margin-bottom: 24px;">
                <div class="card-title">📈 User Engagement Metrics</div>
                <div class="grid grid-2">
                    <div>
                        <div class="chart-bar">
                            <span class="chart-label">Bounce Rate</span>
                            <div class="chart-bar-bg">
                                <div class="chart-bar-fill" style="width: {min(bounce, 100)}%;"></div>
                            </div>
                            <span class="chart-value">{bounce:.1f}%</span>
                        </div>
                        <div class="chart-bar">
                            <span class="chart-label">Pages/Session</span>
                            <div class="chart-bar-bg">
                                <div class="chart-bar-fill" style="width: {min(pages_per_session * 20, 100)}%;"></div>
                            </div>
                            <span class="chart-value">{pages_per_session:.2f}</span>
                        </div>
                    </div>
                    <div>
                        <div class="chart-bar">
                            <span class="chart-label">Avg Duration</span>
                            <div class="chart-bar-bg">
                                <div class="chart-bar-fill" style="width: {min(duration / 3, 100)}%;"></div>
                            </div>
                            <span class="chart-value">{duration:.0f}s</span>
                        </div>
                        <div class="chart-bar">
                            <span class="chart-label">New Users %</span>
                            <div class="chart-bar-bg">
                                <div class="chart-bar-fill" style="width: {min(users_28d/sessions_28d*100, 100) if sessions_28d > 0 else 0}%;"></div>
                            </div>
                            <span class="chart-value">{users_28d/sessions_28d*100:.0f}%</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="card-title">🌍 Análisis Detallado</div>
                <p style="color: var(--text-muted); padding: 40px; text-align: center;">
                    Datos detallados disponibles en Google Analytics Dashboard
                </p>
            </div>
        </div>

        <!-- SEARCH TAB -->
        <div id="search" class="tab-content">
            <div class="section-header" onclick="toggleSection('gsc-queries')">
                <span class="section-title">🔍 Top Search Queries</span>
                <span class="section-toggle" id="gsc-queries-icon">−</span>
            </div>
            <div id="gsc-queries" class="collapsible">
                <div class="card">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Query</th>
                                <th style="text-align: right;">Clicks</th>
                                <th style="text-align: right;">Impresiones</th>
                                <th style="text-align: right;">CTR</th>
                                <th style="text-align: right;">Posición</th>
                            </tr>
                        </thead>
                        <tbody>
'''

    # GSC Queries
    for row in data.get("gsc_queries", [])[:15]:
        query = row.get("keys", [""])[0]
        clicks = int(row.get("clicks", 0))
        impressions = int(row.get("impressions", 0))
        ctr = row.get("ctr", 0) * 100
        position = row.get("position", 0)
        html += f'''
                            <tr>
                                <td><strong>{query}</strong></td>
                                <td style="text-align: right;">{clicks:,}</td>
                                <td style="text-align: right;">{impressions:,}</td>
                                <td style="text-align: right;">{ctr:.1f}%</td>
                                <td style="text-align: right;">{position:.1f}</td>
                            </tr>'''

    if not data.get("gsc_queries"):
        html += '''
                            <tr>
                                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                                    No hay datos de Search Console disponibles
                                </td>
                            </tr>'''

    html += f'''
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="section-header" onclick="toggleSection('gsc-pages')">
                <span class="section-title">📄 Top Pages</span>
                <span class="section-toggle" id="gsc-pages-icon">+</span>
            </div>
            <div id="gsc-pages" class="collapsible" style="display: none;">
                <div class="card">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Página</th>
                                <th style="text-align: right;">Clicks</th>
                                <th style="text-align: right;">Impresiones</th>
                                <th style="text-align: right;">CTR</th>
                                <th style="text-align: right;">Posición</th>
                            </tr>
                        </thead>
                        <tbody>
'''

    # GSC Pages
    for row in data.get("gsc_pages", [])[:15]:
        page = row.get("keys", [""])[0].replace("https://hispanosensuiza.ch", "")
        clicks = int(row.get("clicks", 0))
        impressions = int(row.get("impressions", 0))
        ctr = row.get("ctr", 0) * 100
        position = row.get("position", 0)
        html += f'''
                            <tr>
                                <td><code style="color: var(--accent-cyan);">{page or '/'}</code></td>
                                <td style="text-align: right;">{clicks:,}</td>
                                <td style="text-align: right;">{impressions:,}</td>
                                <td style="text-align: right;">{ctr:.1f}%</td>
                                <td style="text-align: right;">{position:.1f}</td>
                            </tr>'''

    if not data.get("gsc_pages"):
        html += '''
                            <tr>
                                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                                    No hay datos de páginas disponibles
                                </td>
                            </tr>'''

    html += f'''
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- EMAIL TAB -->
        <div id="email" class="tab-content">
            <div class="grid grid-3" style="margin-bottom: 24px;">
                <div class="kpi-card green">
                    <div class="kpi-header">
                        <span class="kpi-label">Total Suscriptores</span>
                    </div>
                    <div class="kpi-value">{brevo_total_subs:,}</div>
                    <div class="kpi-comparison">En tu lista de email</div>
                </div>
                <div class="kpi-card blue">
                    <div class="kpi-header">
                        <span class="kpi-label">Activos</span>
                    </div>
                    <div class="kpi-value">{brevo_active:,}</div>
                    <div class="kpi-comparison">Reciben tus emails</div>
                </div>
                <div class="kpi-card amber">
                    <div class="kpi-header">
                        <span class="kpi-label">Dados de Baja</span>
                    </div>
                    <div class="kpi-value">{brevo_blacklisted:,}</div>
                    <div class="kpi-comparison">Ya no quieren emails</div>
                </div>
            </div>

            <div class="section-header" onclick="toggleSection('email-campaigns')">
                <span class="section-title">📧 Últimas Campañas</span>
                <span class="section-toggle" id="email-campaigns-icon">−</span>
            </div>
            <div id="email-campaigns" class="collapsible">
                <div class="card">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Campaña</th>
                                <th style="text-align: right;">Enviados</th>
                                <th style="text-align: right;">Open Rate</th>
                                <th style="text-align: right;">Click Rate</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
'''

    # Email campaigns
    for campaign in data.get("brevo_campaigns", [])[:10]:
        name = campaign.get("name", "Sin nombre")
        sent = campaign.get("statistics", {}).get("globalStats", {}).get("sent", 0)
        open_rate = campaign.get("statistics", {}).get("globalStats", {}).get("uniqueOpens", 0) / sent * 100 if sent > 0 else 0
        click_rate = campaign.get("statistics", {}).get("globalStats", {}).get("uniqueClicks", 0) / sent * 100 if sent > 0 else 0
        date = campaign.get("sentDate", "")[:10] if campaign.get("sentDate") else "N/A"
        html += f'''
                            <tr>
                                <td><strong>{name}</strong></td>
                                <td style="text-align: right;">{sent:,}</td>
                                <td style="text-align: right;"><span class="badge badge-{'success' if open_rate > 20 else 'warning' if open_rate > 10 else 'danger'}">{open_rate:.1f}%</span></td>
                                <td style="text-align: right;"><span class="badge badge-{'success' if click_rate > 3 else 'warning' if click_rate > 1 else 'info'}">{click_rate:.1f}%</span></td>
                                <td>{date}</td>
                            </tr>'''

    if not data.get("brevo_campaigns"):
        html += '''
                            <tr>
                                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                                    No hay campañas enviadas
                                </td>
                            </tr>'''

    html += f'''
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- REVENUE TAB -->
        <div id="revenue" class="tab-content">
            <div class="grid grid-4" style="margin-bottom: 24px;">
                <div class="kpi-card green">
                    <div class="kpi-header">
                        <span class="kpi-label">Revenue 30d</span>
                    </div>
                    <div class="kpi-value">{revenue_30d:,.2f}<span class="kpi-unit">CHF</span></div>
                    <div class="kpi-comparison">{len(data.get("stripe_charges", []))} transacciones</div>
                </div>
                <div class="kpi-card purple">
                    <div class="kpi-header">
                        <span class="kpi-label">MRR</span>
                    </div>
                    <div class="kpi-value">{mrr:,.2f}<span class="kpi-unit">CHF</span></div>
                    <div class="kpi-comparison">Recurrente mensual</div>
                </div>
                <div class="kpi-card blue">
                    <div class="kpi-header">
                        <span class="kpi-label">Clientes</span>
                    </div>
                    <div class="kpi-value">{len(data.get("stripe_customers", []))}</div>
                    <div class="kpi-comparison">Total en Stripe</div>
                </div>
                <div class="kpi-card amber">
                    <div class="kpi-header">
                        <span class="kpi-label">Suscripciones</span>
                    </div>
                    <div class="kpi-value">{len(data.get("stripe_subs", []))}</div>
                    <div class="kpi-comparison">Activas</div>
                </div>
            </div>

            <div class="card" style="text-align: center; padding: 60px;">
                <div style="font-size: 48px; margin-bottom: 16px;">💳</div>
                <div style="font-size: 18px; font-weight: 700; margin-bottom: 8px;">Detalles de Transacciones</div>
                <div style="color: var(--text-muted);">Historial completo disponible en Stripe Dashboard</div>
            </div>
        </div>

        <!-- SOCIAL TAB -->
{redes_tab_html(data.get('rrss'))}
{videos_tab_html(data.get('rrss'))}

{_herramientas_tab_html(data)}
        <!-- USERS TAB -->
        <div id="users" class="tab-content">
            <!-- TOTAL USUARIOS REGISTRADOS - Hero -->
            <div style="text-align: center; padding: 48px 24px; margin-bottom: 24px; background: linear-gradient(135deg, var(--accent-green) 0%, var(--accent-cyan) 100%); border-radius: 16px; box-shadow: 0 20px 40px rgba(16, 185, 129, 0.3);">
                <div style="font-size: 16px; color: rgba(255,255,255,0.8); font-weight: 600; letter-spacing: 2px; margin-bottom: 8px;">TOTAL USUARIOS REGISTRADOS</div>
                <div style="font-size: 96px; font-weight: 900; color: white; line-height: 1;">{users_with_account}</div>
                <div style="font-size: 14px; color: rgba(255,255,255,0.7); margin-top: 12px;">Cuentas creadas en hispanosensuiza.ch</div>
            </div>

            <!-- KPIs secundarios -->
            <div class="grid grid-5" style="margin-bottom: 24px;">
                <div class="kpi-card blue">
                    <div class="kpi-header">
                        <span class="kpi-label">Newsletter</span>
                    </div>
                    <div class="kpi-value">{brevo_total}</div>
                    <div class="kpi-comparison">Suscriptores Brevo</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">José Referidos</span>
                    </div>
                    <div class="kpi-value">{len(jose_refs)}</div>
                    <div class="kpi-comparison">Seguros</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">CVs Subidos</span>
                    </div>
                    <div class="kpi-value">{len(cv_queue)}</div>
                    <div class="kpi-comparison">Traducciones</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Historias</span>
                    </div>
                    <div class="kpi-value">{len(historias)}</div>
                    <div class="kpi-comparison">Comunidad</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Citas UNIA</span>
                    </div>
                    <div class="kpi-value">{len(unia_citas)}</div>
                    <div class="kpi-comparison">Solicitudes</div>
                </div>
            </div>

            <!-- Usuarios con Cuenta -->
            <div class="section-header" onclick="toggleSection('users-list')">
                <span class="section-title">👤 Con Cuenta (Google/Email) — {len(oauth_users)}</span>
                <span class="section-toggle" id="users-list-icon">−</span>
            </div>
            <div id="users-list" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Usuario</th>
                                <th>Método</th>
                                <th>Registro</th>
                                <th style="text-align: center;">Logins</th>
                                <th>Último Login</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users_table_rows if users_table_rows else '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay usuarios registrados</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Suscriptores con datos locales (copia del Gist, puede estar desactualizada) -->
            <div class="section-header" onclick="toggleSection('newsletter-list')">
                <span class="section-title">📧 Suscriptores con Datos — {len(newsletter_subs)} de {brevo_total} (ver Brevo para lista completa)</span>
                <span class="section-toggle" id="newsletter-list-icon">−</span>
            </div>
            <div id="newsletter-list" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Suscriptor</th>
                                <th>Fuente</th>
                                <th>Alta</th>
                                <th>Último Email</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {newsletter_table_rows if newsletter_table_rows else '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay suscriptores</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- CVs Subidos -->
            <div class="section-header" onclick="toggleSection('cv-list')">
                <span class="section-title">📄 CVs Subidos ({len(cv_queue)})</span>
                <span class="section-toggle" id="cv-list-icon">−</span>
            </div>
            <div id="cv-list" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Email</th>
                                <th>Archivo</th>
                                <th>Estado</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cv_table_rows if cv_table_rows else '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay CVs</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Historias Comunidad -->
            <div class="section-header" onclick="toggleSection('historias-list')">
                <span class="section-title">📖 Historias Comunidad ({len(historias)})</span>
                <span class="section-toggle" id="historias-list-icon">−</span>
            </div>
            <div id="historias-list" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Autor</th>
                                <th>Email</th>
                                <th>Título</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            {historias_table_rows if historias_table_rows else '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay historias</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- José Referidos -->
            <div class="section-header" onclick="toggleSection('jose-refs')">
                <span class="section-title">🤝 José Referidos ({len(jose_refs)})</span>
                <span class="section-toggle" id="jose-refs-icon">−</span>
            </div>
            <div id="jose-refs" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Nombre</th>
                                <th>Email</th>
                                <th>Teléfono</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            {jose_table_rows if jose_table_rows else '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay referidos</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Citas UNIA -->
            <div class="section-header" onclick="toggleSection('unia-citas')">
                <span class="section-title">📅 Citas UNIA ({len(unia_citas)})</span>
                <span class="section-toggle" id="unia-citas-icon">−</span>
            </div>
            <div id="unia-citas" class="collapsible">
                <div class="card" style="overflow-x: auto;">
                    <table class="table">
                        <thead>
                            <tr>
                                <th style="width: 40px;">#</th>
                                <th>Nombre</th>
                                <th>Email</th>
                                <th>Tipo</th>
                                <th>Fecha</th>
                            </tr>
                        </thead>
                        <tbody>
                            {unia_table_rows if unia_table_rows else '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">No hay citas</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- TECHSTACK TAB -->
        <div id="techstack" class="tab-content">
            <div class="grid grid-4" style="margin-bottom: 24px;">
                <div class="kpi-card" style="border-left: 3px solid {tech_color};">
                    <div class="kpi-header">
                        <span class="kpi-label">System Health</span>
                    </div>
                    <div class="kpi-value" style="color: {tech_color};">{tech_health}%</div>
                    <div class="kpi-comparison">{tech_ok} de {tech_total} operativos</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Services Up</span>
                    </div>
                    <div class="kpi-value" style="color: var(--accent-green);">{tech_ok}</div>
                    <div class="kpi-comparison">Servicios activos</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Total Services</span>
                    </div>
                    <div class="kpi-value">{tech_total}</div>
                    <div class="kpi-comparison">Monitoreados</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-header">
                        <span class="kpi-label">Status</span>
                    </div>
                    <div class="kpi-value" style="font-size: 16px; color: {tech_color};">
                        {'OPTIMAL' if tech_health >= 80 else 'DEGRADED' if tech_health >= 60 else 'CRITICAL'}
                    </div>
                    <div class="kpi-comparison">Estado general</div>
                </div>
            </div>

            <div class="section-header" onclick="toggleSection('tech-services')">
                <span class="section-title">🔧 Servicios</span>
                <span class="section-toggle" id="tech-services-icon">−</span>
            </div>
            <div id="tech-services" class="collapsible">
                <div class="grid grid-2">
                    <div class="card">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div>
                                <div style="font-weight: 700;">Vercel Production</div>
                                <div style="font-size: 12px; color: var(--text-muted);">Primary hosting</div>
                            </div>
                            <span class="status-dot {'status-ok' if data['project_systems']['vercel_production']['status'] == 'ok' else 'status-error'}"></span>
                        </div>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            HTTP {data['project_systems']['vercel_production'].get('http_code', 'N/A')} •
                            {data['project_systems']['vercel_production'].get('response_time', 0)*1000:.0f}ms
                        </div>
                    </div>

                    <div class="card">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div>
                                <div style="font-weight: 700;">GitHub Gist Database</div>
                                <div style="font-size: 12px; color: var(--text-muted);">JSON storage</div>
                            </div>
                            <span class="status-dot {'status-ok' if data['project_systems']['gist_database']['status'] == 'ok' else 'status-error'}"></span>
                        </div>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            {data['project_systems']['gist_database'].get('files_count', 0)} archivos
                        </div>
                    </div>

                    <div class="card">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div>
                                <div style="font-weight: 700;">Newsletter API</div>
                                <div style="font-size: 12px; color: var(--text-muted);">Subscription endpoint</div>
                            </div>
                            <span class="status-dot {'status-ok' if data['project_systems']['api_newsletter']['status'] == 'ok' else 'status-warning' if data['project_systems']['api_newsletter']['status'] == 'deploying' else 'status-error'}"></span>
                        </div>
                        <div style="font-size: 12px; color: var(--text-secondary);">
                            HTTP {data['project_systems']['api_newsletter'].get('http_code', 'N/A')}
                        </div>
                    </div>

                    <div class="card">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                            <div>
                                <div style="font-weight: 700;">Stripe Payment</div>
                                <div style="font-size: 12px; color: var(--text-muted);">Payment gateway</div>
                            </div>
                            <span class="status-dot {'status-ok' if data['project_systems']['stripe_mode']['mode'] == 'LIVE' else 'status-warning'}"></span>
                        </div>
                        <div style="font-size: 12px;">
                            <span class="badge badge-{'success' if data['project_systems']['stripe_mode']['mode'] == 'LIVE' else 'warning'}">
                                {data['project_systems']['stripe_mode']['mode']}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <footer class="footer">
        <div class="footer-brand">HispanosEnSuiza Executive Dashboard</div>
        <div>Última actualización: {datetime.now().strftime('%d/%m/%Y %H:%M:%S')} • Auto-refresh: 60s</div>
    </footer>
</main>

</body>
</html>
'''

    return html
