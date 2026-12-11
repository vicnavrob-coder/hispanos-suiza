"""
Busca candidatas en Commons para muchos temas a la vez y hace hojas de revisión (8 temas por hoja, 4 fotos por tema).

    python tools/fotos/lote.py lote.json nombre_lote
lote.json: [{"clave": "plan-chillon", "consulta": "Château de Chillon"}, ...]
"""
import json, os, sys, time, urllib.request
from io import BytesIO
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from buscar import buscar, SAL, UA


def main():
    temas = json.load(open(sys.argv[1], encoding="utf-8"))
    nombre = sys.argv[2]
    os.makedirs(SAL, exist_ok=True)
    filas = []
    for t in temas:
        ruta = os.path.join(SAL, t["clave"] + ".json")
        if os.path.exists(ruta):
            cands = json.load(open(ruta, encoding="utf-8"))
        else:
            for intento in range(4):
                try:
                    cands = buscar(t["consulta"], n=4); break
                except Exception:
                    time.sleep(10 * (intento + 1)); cands = []
            json.dump(cands, open(ruta, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            time.sleep(1.5)
        filas.append((t, cands))
    for h in range(0, len(filas), 8):
        bloque = filas[h:h + 8]
        img = Image.new("RGB", (40 + 4 * 245, len(bloque) * 190), "white"); d = ImageDraw.Draw(img)
        for r, (t, cands) in enumerate(bloque):
            y = r * 190
            d.text((4, y + 4), t["clave"][:40], fill="black")
            for k, c in enumerate(cands[:4]):
                x = 40 + k * 245
                try:
                    time.sleep(0.5)
                    im = Image.open(BytesIO(urllib.request.urlopen(urllib.request.Request(c["thumb"], headers=UA), timeout=40).read())).convert("RGB")
                    im.thumbnail((240, 165)); img.paste(im, (x, y + 18))
                except Exception:
                    d.text((x + 5, y + 80), "ERROR", fill="red")
                d.rectangle((x, y + 18, x + 16, y + 32), fill="black"); d.text((x + 4, y + 20), str(k), fill="white")
            if not cands:
                d.text((60, y + 80), "SIN RESULTADOS", fill="red")
        img.save(os.path.join(SAL, f"{nombre}_{h // 8}.png"))
    print("hojas:", (len(filas) + 7) // 8, "· sin resultados:", [t["clave"] for t, c in filas if not c])


if __name__ == "__main__":
    main()
