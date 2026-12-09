#!/usr/bin/env python3
"""
Sistema de verificación de estado - HispanosEnSuiza
Verifica el estado de todos los sistemas del proyecto
"""

import os
import json
import subprocess
import urllib.request
import urllib.error
from datetime import datetime
from typing import Dict, Any

# Colores para terminal
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def check_url(url: str, timeout: int = 10) -> Dict[str, Any]:
    """Verifica si una URL responde correctamente"""
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=timeout) as response:
            return {
                'status': 'ok',
                'http_code': response.status,
                'response_time': 'OK'
            }
    except urllib.error.HTTPError as e:
        return {
            'status': 'error',
            'http_code': e.code,
            'error': str(e)
        }
    except Exception as e:
        return {
            'status': 'error',
            'http_code': 0,
            'error': str(e)
        }

def check_api_endpoint(url: str, method: str = 'GET', data: Dict = None) -> Dict[str, Any]:
    """Verifica un endpoint de API"""
    try:
        if method == 'POST' and data:
            data_bytes = json.dumps(data).encode('utf-8')
            req = urllib.request.Request(
                url,
                data=data_bytes,
                headers={
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0'
                }
            )
        else:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})

        with urllib.request.urlopen(req, timeout=10) as response:
            body = response.read().decode('utf-8')
            return {
                'status': 'ok',
                'http_code': response.status,
                'response': json.loads(body) if body else None
            }
    except Exception as e:
        return {
            'status': 'error',
            'error': str(e)
        }

def check_vercel_deployment() -> Dict[str, Any]:
    """Verifica el estado del deployment en Vercel"""
    token = os.getenv('VERCEL_TOKEN', '')
    if not token:
        return {'status': 'info', 'message': 'Sin VERCEL_TOKEN en este equipo (no comprobable desde aquí)'}

    try:
        req = urllib.request.Request(
            'https://api.vercel.com/v6/deployments?limit=1&projectId=prj_hql17gTDPY4Jn1ucW2GbAI94gmFq',
            headers={'Authorization': f'Bearer {token}'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode('utf-8'))
            if data.get('deployments'):
                latest = data['deployments'][0]
                return {
                    'status': 'ok',
                    'state': latest.get('readyState', 'UNKNOWN'),
                    'created': latest.get('created'),
                    'url': latest.get('url')
                }
    except Exception as e:
        return {'status': 'error', 'error': str(e)}

    return {'status': 'error', 'message': 'No deployments found'}

def check_github_gist(gist_id: str, token: str) -> Dict[str, Any]:
    """Verifica acceso a GitHub Gist (database)"""
    try:
        req = urllib.request.Request(
            f'https://api.github.com/gists/{gist_id}',
            headers={
                'Authorization': f'token {token}',
                'Accept': 'application/vnd.github.v3+json'
            }
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode('utf-8'))
            files = data.get('files', {})
            return {
                'status': 'ok',
                'files_count': len(files),
                'updated_at': data.get('updated_at')
            }
    except Exception as e:
        return {'status': 'error', 'error': str(e)}

MAIN_GIST_ID = '7313e3a55b8f6b3c74d19427fb1f30a2'
SITE = 'https://hispanosensuiza.ch'
PROJECT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def fetch_main_gist() -> Dict[str, Any]:
    """Lee el Gist principal (base de datos). Con GITHUB_TOKEN si existe; si no, sin autenticar."""
    headers = {'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'hispanos-dashboard'}
    token = os.getenv('GITHUB_TOKEN', '')
    if token:
        headers['Authorization'] = f'token {token}'
    req = urllib.request.Request(f'https://api.github.com/gists/{MAIN_GIST_ID}', headers=headers)
    with urllib.request.urlopen(req, timeout=15) as response:
        return json.loads(response.read().decode('utf-8'))


def gist_json(gist: Dict[str, Any], name: str) -> Any:
    f = gist.get('files', {}).get(name)
    if not f:
        return None
    content = f.get('content')
    if f.get('truncated') and f.get('raw_url'):
        with urllib.request.urlopen(urllib.request.Request(f['raw_url'], headers={'User-Agent': 'hispanos-dashboard'}), timeout=15) as r:
            content = r.read().decode('utf-8')
    return json.loads(content) if content else None


def post_json(url: str, payload: Dict[str, Any]) -> tuple:
    """POST JSON y devuelve (código HTTP, cuerpo JSON o texto) sin lanzar excepción por 4xx/5xx."""
    req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'),
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'hispanos-dashboard'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read().decode('utf-8')
            code = r.status
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'replace')
        code = e.code
    try:
        return code, json.loads(body)
    except Exception:
        return code, body


def parse_iso(s: str) -> datetime:
    return datetime.fromisoformat(s.replace('Z', '+00:00').replace('+0000', '+00:00'))


def horas_desde(s: str) -> float:
    from datetime import timezone
    return (datetime.now(timezone.utc) - parse_iso(s)).total_seconds() / 3600


def check_revisor_modo() -> Dict[str, Any]:
    """Lee el interruptor de cobro del revisor (src/lib/revisor/config.ts)."""
    import re
    path = os.path.join(PROJECT_DIR, 'src', 'lib', 'revisor', 'config.ts')
    try:
        with open(path, 'r', encoding='utf-8') as f:
            src = f.read()
        gratis = re.search(r'REVISOR_GRATIS\s*=\s*(true|false)', src)
        precio = re.search(r'PRECIO_CHF\s*=\s*(\d+)', src)
        es_gratis = gratis and gratis.group(1) == 'true'
        return {'status': 'ok', 'detail': 'GRATIS (sin cobro)' if es_gratis else f'COBRANDO {precio.group(1) if precio else "?"} CHF',
                'gratis': bool(es_gratis)}
    except Exception as e:
        return {'status': 'error', 'error': str(e)}


def check_revisor_api() -> Dict[str, Any]:
    """La API del revisor responde y tiene el secreto de cifrado (un token falso debe dar 'Caso no válido')."""
    code, body = post_json(f'{SITE}/api/revisor/analizar', {'docs': ['A' * 64]})
    msg = body.get('error', '') if isinstance(body, dict) else str(body)[:80]
    if 'no válido' in msg:
        return {'status': 'ok', 'detail': 'responde y cifra'}
    if 'REVISOR_SECRET' in msg:
        return {'status': 'error', 'error': 'Falta el secreto de cifrado en Vercel'}
    return {'status': 'error', 'error': f'HTTP {code}: {msg}'}


def check_revisor_carta_api() -> Dict[str, Any]:
    code, body = post_json(f'{SITE}/api/revisor/carta', {'caso': 'A' * 64})
    msg = body.get('error', '') if isinstance(body, dict) else str(body)[:80]
    # Con un caso falso, la ruta descifra y falla controladamente (500 con mensaje propio) o 'no válido'
    if code in (400, 402, 409, 500) and isinstance(body, dict) and 'error' in body:
        return {'status': 'ok', 'detail': 'responde'}
    return {'status': 'error', 'error': f'HTTP {code}: {msg}'}


def check_revisor_registro(gist: Dict[str, Any]) -> Dict[str, Any]:
    """Estadísticas del registro anónimo del revisor (revisor-casos.json)."""
    data = gist_json(gist, 'revisor-casos.json') or {'casos': []}
    casos = data.get('casos', [])
    semana = [c for c in casos if c.get('creado') and horas_desde(c['creado']) <= 24 * 7]
    pagados = [c for c in casos if c.get('pagado')]
    ingresos = sum(c.get('importe', 0) or 0 for c in pagados)
    cartas = [c for c in casos if c.get('carta')]
    ultimo = max((c['creado'] for c in casos if c.get('creado')), default=None)
    reclamable = sum(c.get('reclamableNeto', 0) or 0 for c in casos)
    return {
        'status': 'ok',
        'detail': f"{len(casos)} revisiones · {len(semana)} esta semana · {len(cartas)} cartas · {len(pagados)} pagos",
        'total': len(casos), 'semana': len(semana), 'cartas': len(cartas), 'pagos': len(pagados),
        'ingresos_chf': ingresos, 'reclamable_detectado_chf': round(reclamable, 2),
        'ultimo': ultimo,
    }


def check_generador_cv(gist: Dict[str, Any]) -> Dict[str, Any]:
    """Uso anónimo del generador de CV (herramientas-uso.json; se registra desde el 09-dic-2026)."""
    data = (gist_json(gist, 'herramientas-uso.json') or {}).get('herramientas', {}).get('generador-cv')
    if not data:
        return {'status': 'ok', 'detail': 'sin usos registrados todavía (registro desde 09/12/2026)', 'generados': 0, 'eventos': {}}
    ev = data.get('eventos', {})
    generados = sum(v for k, v in ev.items() if k.startswith('generado'))
    semana = 0
    from datetime import timedelta
    hoy = datetime.now().date()
    for d, eventos in data.get('porDia', {}).items():
        if (hoy - datetime.fromisoformat(d).date()).days < 7:
            semana += sum(v for k, v in eventos.items() if k.startswith('generado'))
    return {'status': 'ok', 'detail': f"{generados} CV generados · {semana} esta semana · {ev.get('limite-alcanzado', 0)} llegaron al límite · {ev.get('pago-iniciado', 0)} pagos iniciados",
            'generados': generados, 'semana': semana, 'eventos': ev, 'ultimo': data.get('ultimo')}


def check_social_comments(gist: Dict[str, Any]) -> Dict[str, Any]:
    """Cron diario de comentarios de FB/IG: última sincronización y recuento."""
    data = gist_json(gist, 'social-comments.json')
    if not data:
        return {'status': 'warning', 'message': 'Sin datos de comentarios'}
    comentarios = data.get('comments', [])
    fb = sum(1 for c in comentarios if c.get('platform') == 'facebook')
    ig = sum(1 for c in comentarios if c.get('platform') == 'instagram')
    h = horas_desde(data['lastSynced']) if data.get('lastSynced') else 999
    ultimo = max((c['createdAt'] for c in comentarios if c.get('createdAt')), default=None)
    status = 'ok' if h <= 26 else 'warning'
    return {
        'status': status,
        'detail': f"última sync hace {h:.0f} h · {fb} FB · {ig} IG",
        'message': f"El cron no sincroniza desde hace {h:.0f} h" if status != 'ok' else None,
        'facebook': fb, 'instagram': ig, 'last_synced': data.get('lastSynced'), 'ultimo_comentario': ultimo,
    }


def check_historias(gist: Dict[str, Any]) -> Dict[str, Any]:
    data = gist_json(gist, 'historias-comunidad.json')
    historias = data if isinstance(data, list) else (data or {}).get('historias', [])
    con_redes = sum(1 for h in historias if h.get('socialPosts'))
    return {'status': 'ok', 'detail': f"{len(historias)} historias · {con_redes} publicadas en redes", 'total': len(historias)}


def check_cv_retencion(gist: Dict[str, Any]) -> Dict[str, Any]:
    """Protección de datos: ningún CV procesado debe conservar datos personales más de 7 días."""
    data = gist_json(gist, 'cv-queue.json') or {'items': []}
    items = data.get('items', [])
    pendientes = sum(1 for i in items if i.get('status') == 'pending')
    caducados = [i for i in items
                 if i.get('status') in ('completed', 'error') and i.get('processedAt')
                 and horas_desde(i['processedAt']) > 24 * 8
                 and (i.get('email') or i.get('fileName') or i.get('fileContent') or i.get('result'))]
    if caducados:
        return {'status': 'warning', 'message': f"{len(caducados)} CV con datos personales de más de 7 días (se borran en el cron diario)"}
    return {'status': 'ok', 'detail': f"{len(items)} CV en registro · {pendientes} pendientes · retención 7 días OK"}


def check_auth() -> Dict[str, Any]:
    try:
        req = urllib.request.Request(f'{SITE}/api/auth/session', headers={'User-Agent': 'hispanos-dashboard'})
        with urllib.request.urlopen(req, timeout=10) as r:
            return {'status': 'ok', 'http_code': r.status}
    except urllib.error.HTTPError as e:
        return {'status': 'error', 'http_code': e.code,
                'error': f'HTTP {e.code} en /api/auth/session (falta config de next-auth en Vercel)'}
    except Exception as e:
        return {'status': 'error', 'error': str(e)}


def check_crons() -> Dict[str, Any]:
    try:
        with open(os.path.join(PROJECT_DIR, 'vercel.json'), 'r', encoding='utf-8') as f:
            crons = json.load(f).get('crons', [])
        return {'status': 'ok', 'detail': ' · '.join(f"{c['path'].rsplit('/', 1)[-1]} ({c['schedule']})" for c in crons),
                'crons': crons}
    except Exception as e:
        return {'status': 'error', 'error': str(e)}


TEMPLATE_PURCHASES_GIST_ID = 'a0c5d852317cdc395f37e9d4f237bd26'


def check_pagos(report: Dict[str, Any]) -> Dict[str, Any]:
    """Compras y uso de las herramientas de pago (Stripe vía /api/admin/pagos, con ADMIN_TOKEN)."""
    token = os.getenv('ADMIN_TOKEN', '')
    if not token:
        # Sin token: solo lo que se puede leer sin clave (compras de plantillas guardadas en su Gist)
        try:
            req = urllib.request.Request(f'https://api.github.com/gists/{TEMPLATE_PURCHASES_GIST_ID}',
                                         headers={'User-Agent': 'hispanos-dashboard', 'Accept': 'application/vnd.github.v3+json'})
            with urllib.request.urlopen(req, timeout=15) as r:
                g = json.loads(r.read().decode('utf-8'))
            compras = json.loads(g['files']['purchases.json']['content'] or '[]')
            report['pagos'] = {
                'parcial': True,
                'compras': [{'fecha': c.get('timestamp'), 'producto': c.get('product'), 'importe': c.get('amount'),
                             'moneda': (c.get('currency') or 'chf').upper(), 'email': c.get('email'), 'nombre': c.get('name')} for c in compras],
            }
        except Exception:
            report['pagos'] = {'parcial': True, 'compras': []}
        return {'status': 'info', 'message': 'Para ver todos los pagos de Stripe, pon ADMIN_TOKEN en .env.local'}
    req = urllib.request.Request(f'{SITE}/api/admin/pagos',
                                 headers={'Authorization': f'Bearer {token}', 'User-Agent': 'hispanos-dashboard'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return {'status': 'error', 'error': 'ADMIN_TOKEN incorrecto' if e.code == 401 else f'HTTP {e.code}'}
    report['pagos'] = data
    subs = sum(data.get('suscripciones', {}).values())
    return {'status': 'ok', 'detail': f"{data.get('totalCompras', 0)} compras · {data.get('totalImporte', 0):.2f} CHF · {subs} suscripciones activas"}


def check_env_vars() -> Dict[str, Any]:
    """Verifica variables de entorno críticas"""
    required_vars = [
        'NEWSLETTER_GMAIL_USER',
        'NEWSLETTER_GMAIL_PASS',
        'STRIPE_SECRET_KEY',
        'GITHUB_TOKEN',
    ]

    missing = []
    present = []

    # Check in .env.local
    env_file = os.path.join(os.path.dirname(__file__), '..', '.env.local')
    if os.path.exists(env_file):
        with open(env_file, 'r') as f:
            content = f.read()
            for var in required_vars:
                if f'{var}=' in content:
                    present.append(var)
                else:
                    missing.append(var)
    else:
        missing = required_vars

    return {
        'status': 'ok' if not missing else 'warning',
        'present': present,
        'missing': missing,
        'total': len(required_vars)
    }

def check_build_status() -> Dict[str, Any]:
    """Verifica si el build local funciona"""
    try:
        # Check if node_modules exists
        node_modules = os.path.join(os.path.dirname(__file__), '..', 'node_modules')
        if not os.path.exists(node_modules):
            return {
                'status': 'warning',
                'message': 'node_modules not found - run npm install'
            }

        # Check package.json
        package_json = os.path.join(os.path.dirname(__file__), '..', 'package.json')
        if os.path.exists(package_json):
            with open(package_json, 'r') as f:
                data = json.load(f)
                return {
                    'status': 'ok',
                    'version': data.get('version'),
                    'dependencies': len(data.get('dependencies', {}))
                }

        return {'status': 'warning', 'message': 'package.json not found'}
    except Exception as e:
        return {'status': 'error', 'error': str(e)}

def generate_report() -> Dict[str, Any]:
    """Genera reporte completo del estado de todos los sistemas"""

    print(f"\n{BLUE}╔══════════════════════════════════════════════════════════════╗{RESET}")
    print(f"{BLUE}║{RESET}        🔍 VERIFICACIÓN DE SISTEMAS - HispanosEnSuiza       {BLUE}║{RESET}")
    print(f"{BLUE}╚══════════════════════════════════════════════════════════════╝{RESET}\n")

    report = {
        'timestamp': datetime.now().isoformat(),
        'systems': {}
    }

    # 1. DEPLOYMENT & HOSTING
    print(f"{BLUE}━━━ 1. DEPLOYMENT & HOSTING ━━━{RESET}")

    print("  • Vercel Production...", end=' ')
    prod_check = check_url('https://hispanosensuiza.ch')
    report['systems']['vercel_production'] = prod_check
    print(f"{GREEN}✓{RESET}" if prod_check['status'] == 'ok' else f"{RED}✗{RESET}")

    print("  • Latest Deployment...", end=' ')
    deploy_check = check_vercel_deployment()
    report['systems']['latest_deployment'] = deploy_check
    if deploy_check['status'] == 'ok':
        print(f"{GREEN}✓{RESET} ({deploy_check.get('state')})")
    else:
        print(f"{YELLOW}⚠{RESET}")

    # 2. FRONTEND PAGES
    print(f"\n{BLUE}━━━ 2. FRONTEND PAGES ━━━{RESET}")

    pages = {
        'Newsletter Landing': 'https://hispanosensuiza.ch/newsletter',
        'Swiss Starter Pack': 'https://hispanosensuiza.ch/productos/swiss-starter-pack',
        'Template Emigrar': 'https://hispanosensuiza.ch/productos/template-emigrar-suiza',
        'Home Page': 'https://hispanosensuiza.ch',
    }

    for name, url in pages.items():
        print(f"  • {name}...", end=' ')
        check = check_url(url)
        report['systems'][f'page_{name.lower().replace(" ", "_")}'] = check
        print(f"{GREEN}✓{RESET} (HTTP {check['http_code']})" if check['status'] == 'ok' else f"{RED}✗{RESET}")

    # 3. API ENDPOINTS
    print(f"\n{BLUE}━━━ 3. API ENDPOINTS ━━━{RESET}")

    # Solo se comprueba la validación (email y origen inválidos): no suscribe a nadie en producción.
    print("  • Newsletter API (validación)...", end=' ')
    code, body = post_json(f'{SITE}/api/newsletter', {'email': 'no-es-un-email', 'nombre': 'Test', 'origen': 'invalid'})
    if code == 400 and isinstance(body, dict) and 'error' in body:
        report['systems']['api_newsletter_invalid'] = {'status': 'ok', 'detail': 'rechaza datos inválidos (HTTP 400)'}
        print(f"{GREEN}✓{RESET}")
    elif code == 429:
        report['systems']['api_newsletter_invalid'] = {'status': 'ok', 'detail': 'responde (límite de peticiones activo, HTTP 429)'}
        print(f"{GREEN}✓{RESET} (429)")
    else:
        report['systems']['api_newsletter_invalid'] = {'status': 'error', 'error': f'HTTP {code}'}
        print(f"{RED}✗{RESET}")
    # 4. DATABASE (GitHub Gist)
    print(f"\n{BLUE}━━━ 4. DATABASE (GitHub Gist) ━━━{RESET}")

    print("  • Gist principal...", end=' ')
    gist = None
    try:
        gist = fetch_main_gist()
        report['systems']['gist_database'] = {
            'status': 'ok', 'files_count': len(gist.get('files', {})),
            'detail': f"{len(gist.get('files', {}))} archivos · actualizado {gist.get('updated_at', '')[:16].replace('T', ' ')}",
        }
        print(f"{GREEN}✓{RESET}")
    except Exception as e:
        report['systems']['gist_database'] = {'status': 'error', 'error': str(e)}
        print(f"{RED}✗{RESET}")

    def paso(nombre: str, clave: str, fn):
        print(f"  • {nombre}...", end=' ')
        try:
            r = fn()
        except Exception as e:
            r = {'status': 'error', 'error': str(e)}
        report['systems'][clave] = r
        icon = {'ok': f"{GREEN}✓{RESET}", 'warning': f"{YELLOW}⚠{RESET}", 'info': '○'}.get(r.get('status'), f"{RED}✗{RESET}")
        print(f"{icon} {r.get('detail') or r.get('message') or r.get('error') or ''}")

    # 4b. REVISOR DE NÓMINAS
    print(f"\n{BLUE}━━━ REVISOR DE NÓMINAS ━━━{RESET}")
    paso("Página", 'revisor_pagina', lambda: check_url(f'{SITE}/herramientas/revisor-nominas'))
    paso("Modo de cobro", 'revisor_modo', check_revisor_modo)
    paso("API análisis + cifrado", 'revisor_api', check_revisor_api)
    paso("API carta", 'revisor_carta_api', check_revisor_carta_api)
    if gist:
        paso("Registro de uso", 'revisor_registro', lambda: check_revisor_registro(gist))

    # 4b'. HERRAMIENTAS DE PAGO
    print(f"\n{BLUE}━━━ HERRAMIENTAS DE PAGO ━━━{RESET}")
    paso("Compras y suscripciones (Stripe)", 'pagos', lambda: check_pagos(report))
    if gist:
        paso("Generador de CV (uso)", 'generador_cv', lambda: check_generador_cv(gist))

    # 4c. COMUNIDAD Y REDES
    print(f"\n{BLUE}━━━ COMUNIDAD Y REDES ━━━{RESET}")
    paso("Historias reales (menú)", 'page_historias_reales', lambda: check_url(f'{SITE}/historias-reales'))
    paso("Historias reales (blog)", 'page_blog_historias', lambda: check_url(f'{SITE}/blog/historias-reales'))
    if gist:
        paso("Comentarios FB/IG (cron)", 'social_comments', lambda: check_social_comments(gist))
        paso("Historias de la comunidad", 'historias_db', lambda: check_historias(gist))

    # 4d. PROTECCIÓN DE DATOS Y CUENTAS
    print(f"\n{BLUE}━━━ DATOS Y CUENTAS ━━━{RESET}")
    if gist:
        paso("Retención de CV (7 días)", 'cv_retencion', lambda: check_cv_retencion(gist))
    paso("Login (next-auth)", 'auth_session', check_auth)
    paso("Crons programados", 'crons', check_crons)

    # 5. EMAIL SYSTEM
    print(f"\n{BLUE}━━━ 5. EMAIL SYSTEM ━━━{RESET}")

    env_check = check_env_vars()
    report['systems']['environment_variables'] = env_check

    if env_check['status'] == 'ok':
        print(f"  • Gmail SMTP Config... {GREEN}✓{RESET} ({len(env_check['present'])}/{env_check['total']})")
    else:
        env_check['status'] = 'info'
        env_check['message'] = 'Sin .env.local en este equipo: las variables están en Vercel (no comprobable desde aquí)'
        print(f"  • Variables de entorno... {YELLOW}⚠{RESET} ({env_check['message']})")

    # 6. PAYMENT SYSTEM
    print(f"\n{BLUE}━━━ 6. PAYMENT SYSTEM ━━━{RESET}")

    stripe_key = os.getenv('STRIPE_SECRET_KEY', '')
    if stripe_key and stripe_key.startswith('rk_live_'):
        print(f"  • Stripe (LIVE mode)... {GREEN}✓{RESET}")
        report['systems']['stripe_mode'] = {'status': 'ok', 'mode': 'LIVE'}
    elif stripe_key:
        print(f"  • Stripe... {YELLOW}⚠ (TEST mode){RESET}")
        report['systems']['stripe_mode'] = {'status': 'warning', 'mode': 'TEST'}
    else:
        msg = 'Clave en Vercel, no en este equipo (no comprobable desde aquí)'
        print(f"  • Stripe... {YELLOW}⚠{RESET} ({msg})")
        report['systems']['stripe_mode'] = {'status': 'info', 'message': msg}

    # 7. BUILD SYSTEM
    print(f"\n{BLUE}━━━ 7. BUILD SYSTEM ━━━{RESET}")

    build_check = check_build_status()
    report['systems']['build_system'] = build_check

    if build_check['status'] == 'ok':
        print(f"  • Dependencies... {GREEN}✓{RESET} ({build_check.get('dependencies')} packages)")
    else:
        print(f"  • Dependencies... {YELLOW}⚠{RESET} ({build_check.get('message')})")

    # SUMMARY
    print(f"\n{BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━{RESET}")

    # 'info' = no comprobable desde este equipo: no cuenta para la salud
    info_systems = sum(1 for s in report['systems'].values() if s.get('status') == 'info')
    total_systems = len(report['systems']) - info_systems
    ok_systems = sum(1 for s in report['systems'].values() if s.get('status') == 'ok')
    warning_systems = sum(1 for s in report['systems'].values() if s.get('status') == 'warning')
    error_systems = sum(1 for s in report['systems'].values() if s.get('status') == 'error')

    print(f"\n{BLUE}RESUMEN:{RESET}")
    print(f"  {GREEN}✓{RESET} Operativos: {ok_systems}/{total_systems}")
    if warning_systems > 0:
        print(f"  {YELLOW}⚠{RESET} Advertencias: {warning_systems}")
    if error_systems > 0:
        print(f"  {RED}✗{RESET} Errores: {error_systems}")

    health_percentage = (ok_systems / total_systems * 100) if total_systems > 0 else 0

    if health_percentage == 100:
        print(f"\n  {GREEN}Estado General: 🟢 EXCELENTE ({health_percentage:.0f}%){RESET}")
    elif health_percentage >= 80:
        print(f"\n  {YELLOW}Estado General: 🟡 BUENO ({health_percentage:.0f}%){RESET}")
    else:
        print(f"\n  {RED}Estado General: 🔴 CRÍTICO ({health_percentage:.0f}%){RESET}")

    report['summary'] = {
        'total': total_systems,
        'ok': ok_systems,
        'warning': warning_systems,
        'error': error_systems,
        'info': info_systems,
        'health_percentage': health_percentage
    }

    # Save report
    report_file = os.path.join(os.path.dirname(__file__), '..', 'system-status.json')
    with open(report_file, 'w') as f:
        json.dump(report, f, indent=2)

    print(f"\n  Reporte guardado: system-status.json")
    print()

    return report

if __name__ == '__main__':
    # Load environment variables
    env_file = os.path.join(os.path.dirname(__file__), '..', '.env.local')
    if os.path.exists(env_file):
        with open(env_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    os.environ[key] = value

    generate_report()
