"""
Revisa las fichas de ciudad (JSON): campos que faltan, enlaces que no responden y cifras raras.

    python tools/web/validar_ciudades.py carpeta_con_json [slug ...]
"""
import json, os, re, sys, urllib.request, concurrent.futures as cf

OBLIGATORIOS = ["slug", "nombre", "canton", "idioma", "resumen", "descripcionLarga", "barrios", "registro",
                "transporte", "seguroMedico", "trabajo", "comunidad", "faqs", "fuentes"]
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"}


def urls(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from urls(v)
    elif isinstance(o, list):
        for v in o:
            yield from urls(v)
    elif isinstance(o, str) and re.match(r"^https?://", o):
        yield o


def probar(u):
    for metodo in ("HEAD", "GET"):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA, method=metodo), timeout=20)
            return u, r.status
        except urllib.error.HTTPError as e:
            if metodo == "GET":
                return u, e.code
        except Exception as e:
            if metodo == "GET":
                return u, type(e).__name__
    return u, "?"


def main():
    carpeta = sys.argv[1]
    slugs = sys.argv[2:] or [f[:-5] for f in sorted(os.listdir(carpeta)) if f.endswith(".json")]
    for slug in slugs:
        ruta = os.path.join(carpeta, slug + ".json")
        try:
            d = json.load(open(ruta, encoding="utf-8"))
        except Exception as e:
            print(f"## {slug}: JSON NO VÁLIDO ({e})"); continue
        faltan = [k for k in OBLIGATORIOS if not d.get(k)]
        lista = sorted(set(urls(d)))
        with cf.ThreadPoolExecutor(8) as ex:
            res = list(ex.map(probar, lista))
        malos = [(u, s) for u, s in res if not (isinstance(s, int) and s < 400) and s not in (401, 403, 429)]
        bloqueados = [(u, s) for u, s in res if s in (401, 403, 429)]
        print(f"## {slug}: {len(d.get('barrios') or [])} barrios, {len(d.get('faqs') or [])} FAQs, {len(lista)} enlaces")
        if faltan: print("   faltan:", ", ".join(faltan))
        for u, s in malos: print(f"   ROTO {s}: {u}")
        for u, s in bloqueados: print(f"   (bloquea robots {s}: {u})")


if __name__ == "__main__":
    main()
