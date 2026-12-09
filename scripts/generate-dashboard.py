#!/usr/bin/env python3
"""
Genera dashboard HTML con estado de todos los sistemas
"""

import os
import json
import subprocess
import sys
from datetime import datetime

def generate_html_dashboard():
    """Genera dashboard HTML interactivo"""

    # Primero ejecutar check-systems para obtener datos frescos
    print("🔍 Verificando estado de sistemas...")
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_dir = os.path.dirname(script_dir)
    check_script = os.path.join(script_dir, 'check-systems.py')
    subprocess.run([sys.executable, check_script], cwd=project_dir)

    # Leer el reporte generado
    report_file = os.path.join(script_dir, '..', 'system-status.json')
    if not os.path.exists(report_file):
        print("❌ No se encontró system-status.json")
        return

    with open(report_file, 'r', encoding='utf-8') as f:
        report = json.load(f)

    # Generar HTML
    html = f"""<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - HispanosEnSuiza</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}

        body {{
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 2rem;
        }}

        .container {{
            max-width: 1400px;
            margin: 0 auto;
        }}

        .header {{
            background: white;
            border-radius: 16px;
            padding: 2rem;
            margin-bottom: 2rem;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }}

        .header h1 {{
            color: #1a202c;
            font-size: 2.5rem;
            margin-bottom: 0.5rem;
            display: flex;
            align-items: center;
            gap: 1rem;
        }}

        .header .subtitle {{
            color: #718096;
            font-size: 1rem;
        }}

        .header .timestamp {{
            color: #a0aec0;
            font-size: 0.875rem;
            margin-top: 1rem;
        }}

        .summary-cards {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1.5rem;
            margin-bottom: 2rem;
        }}

        .summary-card {{
            background: white;
            border-radius: 12px;
            padding: 1.5rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }}

        .summary-card h3 {{
            color: #718096;
            font-size: 0.875rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 0.5rem;
        }}

        .summary-card .value {{
            font-size: 2.5rem;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }}

        .summary-card .label {{
            color: #a0aec0;
            font-size: 0.875rem;
        }}

        .card-ok {{ border-left: 4px solid #48bb78; }}
        .card-ok .value {{ color: #48bb78; }}

        .card-warning {{ border-left: 4px solid #ed8936; }}
        .card-warning .value {{ color: #ed8936; }}

        .card-error {{ border-left: 4px solid #f56565; }}
        .card-error .value {{ color: #f56565; }}

        .health-indicator {{
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            padding: 0.5rem 1rem;
            border-radius: 999px;
            font-weight: 600;
            font-size: 0.875rem;
        }}

        .health-excellent {{
            background: #c6f6d5;
            color: #22543d;
        }}

        .health-good {{
            background: #feebc8;
            color: #7c2d12;
        }}

        .health-critical {{
            background: #fed7d7;
            color: #742a2a;
        }}

        .systems-grid {{
            display: grid;
            gap: 1.5rem;
        }}

        .system-section {{
            background: white;
            border-radius: 12px;
            padding: 2rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }}

        .system-section h2 {{
            color: #1a202c;
            font-size: 1.5rem;
            margin-bottom: 1.5rem;
            padding-bottom: 0.75rem;
            border-bottom: 2px solid #e2e8f0;
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }}

        .system-items {{
            display: grid;
            gap: 1rem;
        }}

        .system-item {{
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 1rem;
            border-radius: 8px;
            background: #f7fafc;
            border-left: 3px solid transparent;
            transition: all 0.2s;
        }}

        .system-item:hover {{
            transform: translateX(4px);
            box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }}

        .system-item.ok {{ border-left-color: #48bb78; }}
        .system-item.warning {{ border-left-color: #ed8936; }}
        .system-item.error {{ border-left-color: #f56565; }}
        .system-item.info {{ border-left-color: #cbd5e0; }}
        .status-icon.info {{ background: #cbd5e0; }}

        .system-name {{
            font-weight: 500;
            color: #2d3748;
            flex: 1;
        }}

        .system-status {{
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }}

        .status-icon {{
            width: 10px;
            height: 10px;
            border-radius: 50%;
        }}

        .status-icon.ok {{ background: #48bb78; }}
        .status-icon.warning {{ background: #ed8936; }}
        .status-icon.error {{ background: #f56565; }}

        .status-text {{
            font-size: 0.875rem;
            color: #718096;
        }}

        .status-detail {{
            font-size: 0.75rem;
            color: #a0aec0;
            margin-left: 1rem;
        }}

        .refresh-btn {{
            background: #667eea;
            color: white;
            border: none;
            padding: 0.75rem 1.5rem;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            margin-top: 2rem;
        }}

        .refresh-btn:hover {{
            background: #5a67d8;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }}

        .footer {{
            text-align: center;
            color: white;
            margin-top: 2rem;
            font-size: 0.875rem;
            opacity: 0.8;
        }}

        @media (max-width: 768px) {{
            body {{ padding: 1rem; }}
            .header h1 {{ font-size: 1.75rem; }}
            .summary-cards {{ grid-template-columns: 1fr; }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>
                🇨🇭 Dashboard HispanosEnSuiza
                <span class="health-indicator health-{get_health_class(report['summary']['health_percentage'])}">
                    {get_health_icon(report['summary']['health_percentage'])} {report['summary']['health_percentage']:.0f}% Operativo
                </span>
            </h1>
            <p class="subtitle">Monitor en tiempo real de todos los sistemas</p>
            <p class="timestamp">Última actualización: {datetime.fromisoformat(report['timestamp']).strftime('%d/%m/%Y %H:%M:%S')}</p>
        </div>

        <div class="summary-cards">
            <div class="summary-card card-ok">
                <h3>Operativos</h3>
                <div class="value">{report['summary']['ok']}</div>
                <div class="label">Sistemas funcionando</div>
            </div>

            <div class="summary-card card-warning">
                <h3>Advertencias</h3>
                <div class="value">{report['summary']['warning']}</div>
                <div class="label">Requieren atención</div>
            </div>

            <div class="summary-card card-error">
                <h3>Errores</h3>
                <div class="value">{report['summary']['error']}</div>
                <div class="label">Fallos críticos</div>
            </div>

            <div class="summary-card">
                <h3>Total</h3>
                <div class="value" style="color: #667eea;">{report['summary']['total']}</div>
                <div class="label">Sistemas comprobados{(" · " + str(report["summary"].get("info", 0)) + " no comprobables desde el PC") if report["summary"].get("info") else ""}</div>
            </div>
        </div>

        {generate_revisor_cards(report['systems'])}

        {generate_pagos_html(report)}

        <div class="systems-grid">
            {generate_sections_html(report['systems'])}
        </div>

        <p style="color:white;margin-top:2rem;opacity:.9">🔄 Para actualizar los datos, vuelve a abrir <code>scripts\\dashboard.bat</code> (genera el panel con datos nuevos).</p>

        <div class="footer">
            Dashboard generado automáticamente • HispanosEnSuiza © 2026
        </div>
    </div>


</body>
</html>
"""

    # Guardar HTML
    dashboard_file = os.path.join(script_dir, '..', 'dashboard.html')
    with open(dashboard_file, 'w', encoding='utf-8') as f:
        f.write(html)

    print(f"\n✅ Dashboard generado: {dashboard_file}")
    print(f"   Abrir con: open dashboard.html\n")

    return dashboard_file

def _fecha(s):
    if not s:
        return '—'
    try:
        return datetime.fromisoformat(str(s).replace('Z', '+00:00')).astimezone().strftime('%d/%m/%Y %H:%M')
    except Exception:
        return str(s)[:16]


def _esc(s):
    import html as _h
    return _h.escape(str(s if s is not None else '—'))


def generate_pagos_html(report):
    """Sección con quién ha comprado/usa las herramientas de pago."""
    pagos = report.get('pagos')
    if pagos is None:
        return ''
    tabla = 'width:100%;border-collapse:collapse;font-size:.875rem'
    th = 'text-align:left;padding:.5rem;border-bottom:2px solid #e2e8f0;color:#4a5568'
    td = 'padding:.5rem;border-bottom:1px solid #edf2f7;color:#2d3748'
    html = '<div class="system-section" style="margin-bottom:2rem"><h2>💳 Herramientas de pago: compras y uso</h2>'

    if pagos.get('parcial'):
        html += ('<p style="background:#fffaf0;border:1px solid #fbd38d;color:#744210;padding:.75rem 1rem;border-radius:8px;margin-bottom:1rem;font-size:.875rem">'
                 'Solo se ven las compras de plantillas guardadas en su Gist. Para ver <strong>todos los pagos de Stripe</strong> '
                 '(Premium, generador y traductor de CV, revisor, Starter Pack…) y las suscripciones activas, crea el archivo '
                 '<code>.env.local</code> en la carpeta del proyecto con la línea <code>ADMIN_TOKEN=…</code> (el mismo valor que en Vercel).</p>')
    else:
        # Resumen por producto
        html += f'<table style="{tabla};margin-bottom:1.5rem"><tr><th style="{th}">Producto</th><th style="{th};text-align:right">Compras</th><th style="{th};text-align:right">Importe (CHF)</th><th style="{th}">Última compra</th></tr>'
        for nombre, p in sorted(pagos.get('porProducto', {}).items(), key=lambda x: -x[1]['importe']):
            html += f'<tr><td style="{td}">{_esc(nombre)}</td><td style="{td};text-align:right">{p["compras"]}</td><td style="{td};text-align:right">{p["importe"]:.2f}</td><td style="{td}">{_fecha(p.get("ultima"))}</td></tr>'
        if not pagos.get('porProducto'):
            html += f'<tr><td style="{td}" colspan="4">Todavía no hay compras.</td></tr>'
        html += f'<tr><td style="{td};font-weight:700">Total</td><td style="{td};text-align:right;font-weight:700">{pagos.get("totalCompras", 0)}</td><td style="{td};text-align:right;font-weight:700">{pagos.get("totalImporte", 0):.2f}</td><td style="{td}"></td></tr></table>'

        subs = pagos.get('suscripciones', {})
        cv = pagos.get('cvTraductor') or {}
        html += '<div style="display:flex;flex-wrap:wrap;gap:1rem;margin-bottom:1.5rem;font-size:.875rem;color:#2d3748">'
        html += '<div style="background:#f7fafc;border-radius:8px;padding:.75rem 1rem"><strong>Suscripciones activas:</strong> ' + (', '.join(f'{_esc(k)}: {v}' for k, v in subs.items()) or 'ninguna') + '</div>'
        if cv:
            html += (f'<div style="background:#f7fafc;border-radius:8px;padding:.75rem 1rem"><strong>Traductor de CV:</strong> {cv.get("usuarios", 0)} usuarios · '
                     f'{cv.get("totalTranslations", 0)} traducciones ({cv.get("freeTranslations", 0)} gratis, {cv.get("paidTranslations", 0)} de pago)</div>')
        html += '</div>'

    # Últimas compras (quién)
    compras = pagos.get('compras', [])
    html += f'<h3 style="font-size:1rem;color:#2d3748;margin-bottom:.5rem">Últimas compras</h3><div style="overflow-x:auto"><table style="{tabla}"><tr><th style="{th}">Fecha</th><th style="{th}">Producto</th><th style="{th};text-align:right">Importe</th><th style="{th}">Cliente</th></tr>'
    for c in sorted(compras, key=lambda x: str(x.get('fecha') or ''), reverse=True)[:30]:
        cliente = ' · '.join(_esc(x) for x in (c.get('nombre'), c.get('email')) if x)
        html += f'<tr><td style="{td};white-space:nowrap">{_fecha(c.get("fecha"))}</td><td style="{td}">{_esc(c.get("producto"))}</td><td style="{td};text-align:right;white-space:nowrap">{float(c.get("importe") or 0):.2f} {_esc(c.get("moneda", "CHF"))}</td><td style="{td}">{cliente or "—"}</td></tr>'
    if not compras:
        html += f'<tr><td style="{td}" colspan="4">Sin compras registradas.</td></tr>'
    html += '</table></div>'

    # Revisor (gratis): uso del registro anónimo
    reg = report.get('systems', {}).get('revisor_registro') or {}
    if reg.get('status') == 'ok':
        html += (f'<p style="margin-top:1rem;font-size:.875rem;color:#4a5568">🔍 <strong>Revisor de nóminas</strong> (registro anónimo, sin datos personales): '
                 f'{reg.get("total", 0)} revisiones · {reg.get("cartas", 0)} cartas · {reg.get("pagos", 0)} pagos.</p>')
    return html + '</div>'


def generate_revisor_cards(systems):
    """Fila de cifras del revisor de nóminas (del registro anónimo)."""
    reg = systems.get('revisor_registro') or {}
    modo = systems.get('revisor_modo') or {}
    if reg.get('status') != 'ok':
        return ''
    ultimo = reg.get('ultimo')
    ultimo_txt = datetime.fromisoformat(ultimo.replace('Z', '+00:00')).astimezone().strftime('%d/%m/%Y %H:%M') if ultimo else '—'
    modo_txt = modo.get('detail', '—')
    color_modo = '#48bb78' if modo.get('gratis') else '#667eea'
    tarjetas = [
        ('Revisiones de nóminas', reg.get('total', 0), f'{reg.get("semana", 0)} en los últimos 7 días', '#667eea'),
        ('Cartas generadas', reg.get('cartas', 0), 'una por revisión', '#ed8936'),
        ('Pagos', reg.get('pagos', 0), f'{reg.get("ingresos_chf", 0):.2f} CHF ingresados', '#48bb78'),
        ('Modo', modo_txt.split(' ')[0], f'Última revisión: {ultimo_txt}', color_modo),
    ]
    cv = systems.get('generador_cv') or {}
    if cv.get('status') == 'ok':
        ev = cv.get('eventos', {})
        tarjetas += [
            ('CV generados', cv.get('generados', 0), f'{cv.get("semana", 0)} en los últimos 7 días', '#38b2ac'),
            ('Generador CV: límite', ev.get('limite-alcanzado', 0), f'{ev.get("pago-iniciado", 0)} pagos iniciados', '#ed8936'),
        ]
    html = '<h2 style="color:white;margin:0 0 1rem;font-size:1.25rem">🧰 Uso de las herramientas</h2><div class="summary-cards">'
    for titulo, valor, etiqueta, color in tarjetas:
        html += f'''
            <div class="summary-card" style="border-left:4px solid {color}">
                <h3>{titulo}</h3>
                <div class="value" style="color:{color}">{valor}</div>
                <div class="label">{etiqueta}</div>
            </div>'''
    return html + '</div>'

def get_health_class(percentage):
    """Retorna clase CSS según porcentaje de salud"""
    if percentage == 100:
        return 'excellent'
    elif percentage >= 80:
        return 'good'
    else:
        return 'critical'

def get_health_icon(percentage):
    """Retorna emoji según porcentaje de salud"""
    if percentage == 100:
        return '🟢'
    elif percentage >= 80:
        return '🟡'
    else:
        return '🔴'

def generate_sections_html(systems):
    """Genera HTML de las secciones de sistemas"""

    sections = {
        'Deployment & Hosting': [
            'vercel_production',
            'latest_deployment'
        ],
        'Frontend Pages': [
            'page_newsletter_landing',
            'page_swiss_starter_pack',
            'page_template_emigrar',
            'page_home_page'
        ],
        'API Endpoints': [
            'api_newsletter_invalid'
        ],
        'Herramientas de pago': [
            'pagos',
            'generador_cv'
        ],
        'Revisor de nóminas': [
            'revisor_pagina',
            'revisor_modo',
            'revisor_api',
            'revisor_carta_api',
            'revisor_registro'
        ],
        'Comunidad y redes': [
            'page_historias_reales',
            'page_blog_historias',
            'social_comments',
            'historias_db'
        ],
        'Datos y cuentas': [
            'cv_retencion',
            'auth_session',
            'crons'
        ],
        'Database & Storage': [
            'gist_database'
        ],
        'Variables de entorno': [
            'environment_variables'
        ],
        'Payment System': [
            'stripe_mode'
        ],
        'Build System': [
            'build_system'
        ]
    }

    section_icons = {
        'Deployment & Hosting': '🚀',
        'Herramientas de pago': '💳',
        'Revisor de nóminas': '🔍',
        'Comunidad y redes': '💬',
        'Datos y cuentas': '🔐',
        'Frontend Pages': '📄',
        'API Endpoints': '🔌',
        'Database & Storage': '💾',
        'Variables de entorno': '📧',
        'Payment System': '💳',
        'Build System': '🔧'
    }

    html = ''

    for section_name, system_keys in sections.items():
        icon = section_icons.get(section_name, '📦')
        html += f'''
        <div class="system-section">
            <h2>{icon} {section_name}</h2>
            <div class="system-items">
        '''

        for key in system_keys:
            if key in systems:
                system = systems[key]
                status = system.get('status', 'unknown')
                name = format_system_name(key)

                detail = ''
                if system.get('detail'):
                    detail = system['detail']
                elif status == 'ok':
                    if 'http_code' in system:
                        detail = f"HTTP {system['http_code']}"
                    elif 'state' in system:
                        detail = system['state']
                    elif 'mode' in system:
                        detail = f"Mode: {system['mode']}"
                    elif 'files_count' in system:
                        detail = f"{system['files_count']} files"
                    elif 'dependencies' in system:
                        detail = f"{system['dependencies']} packages"
                    elif 'present' in system:
                        detail = f"{len(system['present'])}/{system['total']} vars"
                elif system.get('error'):
                    detail = system['error'][:90]
                elif system.get('message'):
                    detail = system['message']

                status_text = {
                    'ok': 'Operativo',
                    'warning': 'Advertencia',
                    'error': 'Error',
                    'info': 'No comprobable'
                }.get(status, 'Desconocido')

                html += f'''
                <div class="system-item {status}">
                    <span class="system-name">{name}</span>
                    <div class="system-status">
                        <span class="status-icon {status}"></span>
                        <span class="status-text">{status_text}</span>
                        {f'<span class="status-detail">{detail}</span>' if detail else ''}
                    </div>
                </div>
                '''

        html += '''
            </div>
        </div>
        '''

    return html

def format_system_name(key):
    """Formatea el nombre del sistema"""
    names = {
        'vercel_production': 'Vercel Production',
        'latest_deployment': 'Latest Deployment',
        'page_newsletter_landing': 'Newsletter Landing',
        'page_swiss_starter_pack': 'Swiss Starter Pack',
        'page_template_emigrar': 'Template Emigrar Suiza',
        'page_home_page': 'Home Page',
        'api_newsletter_valid': 'Newsletter API (valid input)',
        'api_newsletter_invalid': 'Newsletter API (validación de datos)',
        'gist_database': 'GitHub Gist Database',
        'environment_variables': 'Environment Variables',
        'stripe_mode': 'Stripe Payment Gateway',
        'build_system': 'Build Dependencies',
        'revisor_pagina': 'Página /herramientas/revisor-nominas',
        'revisor_modo': 'Modo de cobro',
        'revisor_api': 'API de análisis + cifrado de casos',
        'revisor_carta_api': 'API de la carta en alemán',
        'revisor_registro': 'Registro de uso (anónimo)',
        'page_historias_reales': 'Historias reales (menú) /historias-reales',
        'page_blog_historias': 'Historias reales (blog) /blog/historias-reales',
        'social_comments': 'Comentarios de Facebook/Instagram (cron diario)',
        'historias_db': 'Historias de la comunidad',
        'cv_retencion': 'Retención de datos de CV (7 días)',
        'auth_session': 'Login de usuarios (next-auth)',
        'crons': 'Crons programados (vercel.json)',
        'pagos': 'Compras y suscripciones (Stripe)',
        'generador_cv': 'Generador de CV (uso anónimo)',
    }
    return names.get(key, key.replace('_', ' ').title())

if __name__ == '__main__':
    generate_html_dashboard()
