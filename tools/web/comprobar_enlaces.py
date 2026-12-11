"""
Comprueba la web entera: cada dirección del sitemap y cada enlace interno que aparece en esas páginas.

    python tools/web/comprobar_enlaces.py [https://hispanosensuiza.ch]
Salida: lista de enlaces rotos (con la página donde aparecen) y páginas lentas.
"""
import re, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlparse

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://hispanosensuiza.ch").rstrip("/")
UA = {"User-Agent": "hispanos-comprobador/1.0"}


class SinRedireccion(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


abrir = urllib.request.build_opener(SinRedireccion).open


def pedir(url):
    t0 = time.time()
    try:
        r = abrir(urllib.request.Request(url, headers=UA), timeout=30)
        return r.status, r.read().decode("utf-8", "ignore"), time.time() - t0, None
    except urllib.error.HTTPError as e:
        return e.code, "", time.time() - t0, e.headers.get("Location")
    except Exception as e:
        return 0, "", time.time() - t0, str(e)[:60]


def main():
    _, xml, _, _ = pedir(BASE + "/sitemap.xml")
    paginas = sorted(set(re.findall(r"<loc>([^<]+)</loc>", xml)))
    print(f"Sitemap: {len(paginas)} páginas")
    with ThreadPoolExecutor(8) as ex:
        res = dict(zip(paginas, ex.map(pedir, paginas)))
    enlaces = {}
    for url, (st, html, t, _) in res.items():
        for h in re.findall(r'href="([^"#]+)', html):
            if h.startswith("/") and not h.startswith("//"):
                completo = BASE + h.split("?")[0]
            elif h.startswith(BASE):
                completo = h.split("?")[0]
            else:
                continue
            if re.search(r"\.(css|js|png|jpe?g|webp|svg|ico|xml|txt|woff2?)$|/_next/|/api/", completo):
                continue
            enlaces.setdefault(completo.rstrip("/") or BASE, set()).add(url)
    nuevos = [u for u in enlaces if u not in res and u + "/" not in res]
    with ThreadPoolExecutor(8) as ex:
        res.update(dict(zip(nuevos, ex.map(pedir, nuevos))))
    rotos = []
    for u, (st, _, t, loc) in res.items():
        if st >= 400 or st == 0:
            rotos.append((st, u, sorted(enlaces.get(u, []))[:3], loc))
    print(f"Enlaces internos distintos: {len(enlaces)} · comprobadas en total: {len(res)}")
    print(f"\nROTOS ({len(rotos)}):")
    for st, u, desde, loc in sorted(rotos):
        print(f"  {st} {u.replace(BASE, '')}  ← en: {', '.join(d.replace(BASE, '') for d in desde) or 'sitemap'}{'  ('+loc+')' if loc and st == 0 else ''}")
    redir = [(u, loc) for u, (st, _, _, loc) in res.items() if st in (301, 302, 307, 308)]
    print(f"\nREDIRIGEN ({len(redir)}): " + ", ".join(f"{u.replace(BASE, '')}→{(loc or '').replace(BASE, '')}" for u, loc in redir[:20]))
    lentas = sorted(((t, u) for u, (st, _, t, _) in res.items() if st == 200 and t > 3), reverse=True)[:10]
    print(f"\nLENTAS (>3 s): " + ", ".join(f"{u.replace(BASE, '')} {t:.1f}s" for t, u in lentas))


if __name__ == "__main__":
    main()
