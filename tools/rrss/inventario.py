"""
Inventario de vídeos de Hispanos en Suiza en Instagram y Facebook.

Descarga cada vídeo tal cual (sin tocarlo) a tools/rrss/cache/videos/, le saca una huella
(duración + fotogramas reducidos) y agrupa los que son el mismo vídeo en las dos redes.
Resultado: tools/rrss/cache/inventario.json

    python tools/rrss/inventario.py
"""
import json, os, subprocess, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
CACHE = os.path.join(AQUI, "cache")
VIDEOS = os.path.join(CACHE, "videos")
GRAPH = "https://graph.facebook.com/v21.0/"


def env():
    e = {}
    for l in open(os.path.join(RAIZ, ".env.local"), encoding="utf-8"):
        if "=" in l and not l.strip().startswith("#"):
            k, v = l.split("=", 1)
            e[k.strip()] = v.strip().strip('"').strip("'")
    return e


E = env()
TOKEN = E["META_PAGE_ACCESS_TOKEN"]


def graph(path, **p):
    p["access_token"] = TOKEN
    url = GRAPH + path + "?" + urllib.parse.urlencode(p)
    datos = []
    while url:
        r = json.load(urllib.request.urlopen(url, timeout=60))
        datos += r.get("data", [])
        url = r.get("paging", {}).get("next")
    return datos


def descargar(url, destino):
    if os.path.exists(destino) and os.path.getsize(destino) > 0:
        return destino
    tmp = destino + ".part"
    with urllib.request.urlopen(url, timeout=120) as r, open(tmp, "wb") as f:
        f.write(r.read())
    os.replace(tmp, destino)
    return destino


def duracion(ruta):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", ruta], capture_output=True, text=True).stdout
    return float(out.strip() or 0)


def huella(ruta, dur):
    """5 fotogramas (10 %–90 %) en 16x16 gris → cadena de bits (los vídeos comparten plantilla: hace falta detalle)."""
    bits = ""
    for frac in (0.1, 0.3, 0.5, 0.7, 0.9):
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(dur * frac), "-i", ruta, "-frames:v", "1", "-vf", "scale=16:16,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
        if len(raw) >= 256:
            px = list(raw[:256]); m = sum(px) / 256
            bits += "".join("1" if p > m else "0" for p in px)
    return bits


def _t(x):
    from datetime import datetime
    return datetime.fromisoformat(x["fecha"].replace("+0000", "+00:00")).timestamp()


def _norm(t):
    return " ".join(t.split())[:40].lower()


def parecidos(a, b):
    # Textos distintos = vídeos distintos (aunque compartan plantilla)
    if a["texto"] and b["texto"] and _norm(a["texto"]) != _norm(b["texto"]):
        return False
    # Publicado a la vez en IG y FB con la misma duración = el mismo vídeo
    if a["red"] != b["red"] and abs(_t(a) - _t(b)) <= 180 and abs(a["duracion"] - b["duracion"]) <= 0.6:
        return True
    if not a["huella"] or not b["huella"] or len(a["huella"]) != len(b["huella"]):
        return False
    if abs(a["duracion"] - b["duracion"]) > 0.6:
        return False
    dif = sum(x != y for x, y in zip(a["huella"], b["huella"]))
    return dif <= len(a["huella"]) * 0.08


def main():
    os.makedirs(VIDEOS, exist_ok=True)
    items = []
    for m in graph(E["META_IG_USER_ID"] + "/media", fields="id,media_type,media_product_type,timestamp,caption,permalink,media_url", limit=100):
        if m.get("media_type") == "VIDEO" and m.get("media_url"):
            items.append({"red": "instagram", "id": m["id"], "fecha": m["timestamp"], "texto": m.get("caption") or "", "url": m.get("permalink"), "media": m["media_url"]})
    for v in graph(E["META_PAGE_ID"] + "/videos", fields="id,created_time,description,title,permalink_url,source,length", limit=100):
        if v.get("source"):
            items.append({"red": "facebook", "id": v["id"], "fecha": v["created_time"], "texto": v.get("description") or v.get("title") or "",
                          "url": "https://www.facebook.com" + v.get("permalink_url", ""), "media": v["source"]})

    def proc(it):
        ruta = descargar(it["media"], os.path.join(VIDEOS, f'{it["red"]}_{it["id"]}.mp4'))
        it["archivo"] = ruta
        it["duracion"] = round(duracion(ruta), 2)
        it["huella"] = huella(ruta, it["duracion"])
        it.pop("media", None)
        return it

    with ThreadPoolExecutor(6) as ex:
        items = list(ex.map(proc, items))

    # Agrupar el mismo vídeo entre redes (y repetidos dentro de una red)
    def distancia(a, b):
        if a["red"] != b["red"] and abs(_t(a) - _t(b)) <= 180 and abs(a["duracion"] - b["duracion"]) <= 0.6:
            return 0
        return sum(x != y for x, y in zip(a["huella"], b["huella"]))

    grupos = []
    for it in sorted(items, key=lambda x: x["fecha"]):
        candidatos = [(max(distancia(it, o) for o in g), g) for g in grupos if all(parecidos(it, o) for o in g)]
        if candidatos:
            min(candidatos, key=lambda c: c[0])[1].append(it)
        else:
            grupos.append([it])

    # Segunda pasada: cada vídeo al grupo con el que más se parece (el orden de llegada puede engañar)
    for _ in range(3):
        cambios = 0
        for g in list(grupos):
            for it in list(g):
                otros = [o for o in g if o is not it]
                actual = max((distancia(it, o) for o in otros), default=10**9)
                mejor = None
                for h in grupos:
                    if h is g or not all(parecidos(it, o) for o in h):
                        continue
                    d = max(distancia(it, o) for o in h)
                    if d < actual and (mejor is None or d < mejor[0]):
                        mejor = (d, h)
                if mejor:
                    g.remove(it); mejor[1].append(it); cambios += 1
        grupos = [g for g in grupos if g]
        if not cambios:
            break
    for g in grupos:
        g.sort(key=lambda x: x["fecha"])
    grupos.sort(key=lambda g: g[0]["fecha"])

    salida = []
    for g in grupos:
        redes = sorted({x["red"] for x in g})
        # Facebook es la referencia: su texto manda; si no tiene, el de Instagram.
        texto = next((x["texto"] for x in g if x["red"] == "facebook" and x["texto"]), "") or next((x["texto"] for x in g if x["texto"]), "")
        salida.append({"primera_fecha": g[0]["fecha"], "redes": redes, "texto": texto, "duracion": g[0]["duracion"],
                       "archivo": next((x["archivo"] for x in g if x["red"] == "instagram"), g[0]["archivo"]),
                       "publicaciones": [{k: x[k] for k in ("red", "id", "fecha", "url")} for x in g]})
    json.dump(salida, open(os.path.join(CACHE, "inventario.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    ig = sum(1 for x in items if x["red"] == "instagram"); fb = len(items) - ig
    print(f"Instagram: {ig} vídeos · Facebook: {fb} vídeos · vídeos distintos: {len(salida)}")
    print(f"  en las dos redes: {sum(1 for s in salida if len(s['redes']) == 2)}")
    print(f"  solo Instagram: {sum(1 for s in salida if s['redes'] == ['instagram'])}")
    print(f"  solo Facebook: {sum(1 for s in salida if s['redes'] == ['facebook'])}")
    print(f"  sin texto: {sum(1 for s in salida if not s['texto'])}")
    rep = [g for g in grupos if len(g) > len({x['red'] for x in g})]
    print(f"  repetidos dentro de una misma red: {len(rep)}")


if __name__ == "__main__":
    main()
