"""
Descarga las fotos elegidas de Commons a public/fotos/ (webp 1600 px y 800 px) y genera src/lib/fotos.ts con autor y licencia.

    python tools/fotos/elegir.py zurich:12 ginebra:2 ...        (clave del archivo de candidatas : número en la hoja)
    python tools/fotos/elegir.py zurich:12=zurich-limmat         (=nombre propio de la foto)
Las elegidas se acumulan en tools/fotos/elegidas.json (que sí va a git).
"""
import json, os, sys, time, urllib.request, urllib.error, re
from io import BytesIO
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", ".."))
PUB = os.path.join(RAIZ, "public", "fotos")
ELEGIDAS = os.path.join(AQUI, "elegidas.json")
UA = {"User-Agent": "HispanosEnSuiza-fotos/1.0 (hispanosensuiza.ch)"}


def limpiar_autor(a):
    a = re.sub(r"\[https?://\S+\s+([^\]]+)\]", r"\1", a or "")
    a = re.sub(r"\[?https?://\S+\]?", "", a).strip(" .-·")
    return a or "Autor en Wikimedia Commons"


def generar_ts(el):
    lineas = ["// Generado por tools/fotos/elegir.py — no editar a mano.",
              "// Fotos de Wikimedia Commons con licencia libre: hay que mostrar autor y licencia (componente <Foto>).",
              "export interface FotoInfo { src: string; srcPeq: string; alt: string; autor: string; licencia: string; fuente: string; ancho: number; alto: number }",
              "export const FOTOS = {"]
    for k in sorted(el):
        f = el[k]
        lineas.append("  %s: %s," % (json.dumps(k), json.dumps({"src": f"/fotos/{k}.webp", "srcPeq": f"/fotos/{k}-800.webp", "alt": f.get("alt", ""), "autor": limpiar_autor(f["autor"]),
                                                             "licencia": f["licencia"], "fuente": f["pagina"], "ancho": f["ancho_final"], "alto": f["alto_final"]}, ensure_ascii=False)))
    lineas += ["} satisfies Record<string, FotoInfo>;", "", "export type ClaveFoto = keyof typeof FOTOS;", ""]
    open(os.path.join(RAIZ, "src", "lib", "fotos.ts"), "w", encoding="utf-8", newline="\n").write("\n".join(lineas))


def main():
    os.makedirs(PUB, exist_ok=True)
    el = json.load(open(ELEGIDAS, encoding="utf-8")) if os.path.exists(ELEGIDAS) else {}
    for arg in sys.argv[1:]:
        ref, _, nombre = arg.partition("=")
        clave, num = ref.split(":")
        cand = json.load(open(os.path.join(AQUI, "candidatas", clave + ".json"), encoding="utf-8"))[int(num)]
        nombre = nombre or clave
        if nombre in el and os.path.exists(os.path.join(PUB, nombre + "-800.webp")):
            continue  # ya descargada
        # Wikimedia solo sirve miniaturas en tamaños estándar (p. ej. 1920 o 1280 px); otros dan 429
        urls = [cand["thumb"].replace("/800px-", f"/{w}px-") for w in (1920, 1280)] if "/800px-" in cand["thumb"] else []
        urls.append(cand["thumb"])
        datos = None
        for url in urls:
            for intento in range(2):
                try:
                    datos = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
                    break
                except urllib.error.HTTPError as e:
                    if e.code == 429:
                        time.sleep(20)
                        continue
                    break
            if datos:
                break
        if datos is None:
            print("NO", nombre, "(Commons no deja descargar ahora)"); continue
        im = Image.open(BytesIO(datos)).convert("RGB")
        im.thumbnail((1600, 1600))
        im.save(os.path.join(PUB, nombre + ".webp"), quality=80, method=6)
        pq = im.copy(); pq.thumbnail((800, 800)); pq.save(os.path.join(PUB, nombre + "-800.webp"), quality=78, method=6)
        cand.update(ancho_final=im.width, alto_final=im.height, alt=el.get(nombre, {}).get("alt", ""))
        el[nombre] = cand
        print("ok", nombre, im.size, cand["licencia"], "·", cand["autor"][:40])
        json.dump(el, open(ELEGIDAS, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(4)
    json.dump(el, open(ELEGIDAS, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    generar_ts(el)


if __name__ == "__main__":
    main()
