"""
Copia las fichas de ciudad revisadas a src/data/ciudades/, quitando enlaces que no funcionan.

    python tools/web/importar_ciudades.py carpeta_origen
"""
import json, os, re, sys

MALOS = [
    "suiza.embajada.gob.ve", "esuiz.mrecic.gob.ar", "chileabroad.gov.cl",
    "MM_Neuer_Tarifzonenplan_Passepartout_15102014.pdf", "11000_dok_steuern-im-kanton-basel-stadt_d_v2020_bf.pdf", "empa.ch/web/s604/kontakt",
]
DESTINO = os.path.join(os.path.dirname(__file__), "..", "..", "src", "data", "ciudades")


def malo(u):
    return any(m in u for m in MALOS)


def limpiar(o, clave=""):
    if isinstance(o, dict):
        return {k: limpiar(v, k) for k, v in o.items()}
    if isinstance(o, list):
        if clave == "fuentes":
            partes = [p for x in o if isinstance(x, str) for p in re.split(r"\s*;\s*", x)]
            vistos = []
            for p in partes:
                if p and not malo(p) and p not in vistos:
                    vistos.append(p)
            return vistos
        return [limpiar(x) for x in o]
    if isinstance(o, str) and re.match(r"^https?://", o):
        buenos = [p for p in re.split(r"\s*;\s*", o) if p and not malo(p)]
        return " ; ".join(buenos) or None
    return o


def main():
    origen = sys.argv[1]
    os.makedirs(DESTINO, exist_ok=True)
    for f in sorted(os.listdir(origen)):
        if not f.endswith(".json"):
            continue
        d = limpiar(json.load(open(os.path.join(origen, f), encoding="utf-8")))
        json.dump(d, open(os.path.join(DESTINO, f), "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
        print("ok", f)


if __name__ == "__main__":
    main()
