"""
Busca fotos en Wikimedia Commons (licencias libres) para un tema y hace una hoja de contacto para revisarlas.

    python tools/fotos/buscar.py "Zürich Limmat" zurich
Guarda: tools/fotos/candidatas/<clave>.json y <clave>.png (hoja numerada).
"""
import json, os, sys, urllib.parse, urllib.request, re
from io import BytesIO
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
SAL = os.path.join(AQUI, "candidatas")
UA = {"User-Agent": "HispanosEnSuiza-fotos/1.0 (hispanosensuiza.ch)"}
LIBRES = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)? ?[0-9.]*)", re.I)


def api(**p):
    p.update(format="json")
    return json.load(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p), headers=UA), timeout=40))


def buscar(consulta, n=24):
    r = api(action="query", generator="search", gsrsearch=consulta + " filetype:bitmap", gsrnamespace=6, gsrlimit=60,
            prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=800)
    out = []
    for p in (r.get("query", {}).get("pages", {}) or {}).values():
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        lic = (md.get("LicenseShortName", {}) or {}).get("value", "")
        if not LIBRES.match(lic) or ii.get("width", 0) < 1600 or ii.get("width", 0) < ii.get("height", 1):
            continue
        autor = re.sub(r"<[^>]+>", "", (md.get("Artist", {}) or {}).get("value", "")).strip()
        out.append({"titulo": p["title"], "thumb": ii.get("thumburl"), "original": ii.get("url"), "ancho": ii.get("width"), "alto": ii.get("height"),
                    "licencia": lic, "autor": autor[:80], "pagina": ii.get("descriptionurl")})
        if len(out) >= n:
            break
    return out


def hoja(fotos, ruta):
    if not fotos:
        return
    s = Image.new("RGB", (6 * 265, ((len(fotos) + 5) // 6) * 205), "white"); d = ImageDraw.Draw(s)
    for k, f in enumerate(fotos):
        x, y = (k % 6) * 265, (k // 6) * 205
        try:
            import time; time.sleep(0.4)
            im = Image.open(BytesIO(urllib.request.urlopen(urllib.request.Request(f["thumb"], headers=UA), timeout=40).read())).convert("RGB")
            im.thumbnail((260, 180)); s.paste(im, (x, y))
        except Exception:
            d.text((x + 5, y + 80), "ERROR", fill="red")
        d.rectangle((x, y, x + 30, y + 18), fill="black"); d.text((x + 4, y + 3), str(k), fill="white")
    s.save(ruta)


if __name__ == "__main__":
    consulta, clave = sys.argv[1], sys.argv[2]
    os.makedirs(SAL, exist_ok=True)
    f = buscar(consulta)
    json.dump(f, open(os.path.join(SAL, clave + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    hoja(f, os.path.join(SAL, clave + ".png"))
    print(clave, len(f))
