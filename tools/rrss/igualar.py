"""
Iguala las redes de Hispanos en Suiza: sube a cada red los vídeos que ya están publicados
en otra y le faltan. No cambia ni el vídeo ni el texto.

    python tools/rrss/inventario.py      # (antes) lista y descarga los vídeos de IG y FB
    python tools/rrss/igualar.py --plan  # muestra qué falta en cada red
    python tools/rrss/igualar.py         # sube la tanda del día (YouTube hasta la cuota, IG y FB unos pocos)

- YouTube: credenciales de Nexus en D:/nexus_tools/credenciales/hispanos/ (canal @hispanosensuizach).
- Instagram y Facebook: por la API de Meta con el token de página de .env.local (nunca con el navegador).
- TikTok: en espera hasta que TikTok apruebe la app (hasta entonces solo saldría privado).
Lo subido se apunta en tools/rrss/cache/estado.json para no repetir nunca.
"""
import argparse, json, os, re, subprocess, sys, tempfile, time
from datetime import datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(AQUI, "cache")
INVENTARIO = os.path.join(CACHE, "inventario.json")
ESTADO = os.path.join(CACHE, "estado.json")
CRED = r"D:\nexus_tools\credenciales\hispanos"

# Facebook es la red de referencia: se completa primero y entero; el resto se iguala a Facebook.
POR_TANDA = {"facebook": 10, "instagram": 5, "youtube": 6}
ETIQUETAS_YT = ["Suiza", "vivir en Suiza", "emigrar a Suiza", "trabajar en Suiza", "Hispanos en Suiza"]

# Vídeos sin texto: título sacado del rótulo que aparece en el propio vídeo (fecha de su primera publicación).
TITULOS_SIN_TEXTO = {
    "2026-12-02T12:3": "Navidad en Lucerna y Zug 🎄",
    "2026-12-03T12:3": "Navidad en Basilea: el mercado más bonito 🎄",
    "2026-12-04T12:3": "Navidad en Berna: 4 mercadillos 🎄",
    "2026-12-05T12:3": "Aquí Papá Noel vuela sobre el lago: Montreux 🎄",
    "2026-12-06T12:3": "Navidad en Ginebra: pista de hielo y noria 🎄",
    "2026-12-07T12:3": "Navidad en el este de Suiza: 4 joyas 🎄",
    "2026-12-08T12:3": "Navidad en el Tesino: hasta enero 🎄",
    "2026-12-10T20:12": "Qué hacer en Suiza en 2027",
    "2026-12-10T20:16": "Más de 100 planes en Suiza",
    "2026-12-10T20:17": "¿Te han pagado bien? Revisa tu nómina en Suiza",
    "2026-12-10T20:18": "4 cosas que mirar en tu nómina en Suiza",
    "2026-12-11T12:0": "Qué hacer en Suiza en 2027",
}
# No se vuelven a publicar: plazos ya pasados o repetidos.
EXCLUIR_FECHAS = {
    "2026-11-17T13:50": "plazo del seguro médico (30 de noviembre) ya pasado",
    "2026-12-04T22:03": "repetido de «En Suiza llegar a la hora ya es llegar tarde»",
}
EXCLUIR_TEXTO = [
    (r"hasta el 30 de noviembre", "plazo del seguro médico ya pasado"),
    (r"Quedan pocos días para cambiar de seguro", "plazo del seguro médico ya pasado"),
    (r"emigrar a Suiza en 2026", "habla de 2026 y ya es diciembre"),
]
NAVIDAD = re.compile(r"Navidad|mercadillo|Papá Noel", re.I)
REDES = ("youtube", "instagram", "facebook", "tiktok")
YA_EN_YOUTUBE = {}


def cargar(ruta, defecto):
    try:
        return json.load(open(ruta, encoding="utf-8"))
    except FileNotFoundError:
        return defecto


def guardar_estado(e):
    tmp = ESTADO + ".tmp"
    json.dump(e, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, ESTADO)


def clave(v):
    return v["publicaciones"][0]["red"] + "_" + v["publicaciones"][0]["id"]


def titulo_de(v):
    if not v["texto"]:
        for pref, t in TITULOS_SIN_TEXTO.items():
            if v["primera_fecha"].startswith(pref):
                return t
        return None
    linea = v["texto"].strip().split("\n")[0]
    linea = re.sub(r"#\S+", "", linea).replace("<", "").replace(">", "").strip()
    frase = re.split(r"(?<=[.?!…])\s", linea)[0]
    t = frase if 15 <= len(frase) <= 95 else linea
    return (t[:92].rsplit(" ", 1)[0] + "…") if len(t) > 95 else t


def _norm_titulo(t):
    t = re.sub(r"#\S+", "", t)
    t = re.sub(r"[^\w\s]", "", t.lower())
    return " ".join(t.split())[:40]


def en_youtube():
    """Títulos de lo que ya hay en el canal (público o privado) para no duplicar."""
    try:
        from google.oauth2.credentials import Credentials
        from google.auth.transport.requests import Request
        from googleapiclient.discovery import build
        creds = Credentials.from_authorized_user_file(os.path.join(CRED, "youtube_token.json"))
        if not creds.valid:
            creds.refresh(Request())
        yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
        up = yt.channels().list(part="contentDetails", mine=True).execute()["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        ids, tok = [], None
        while True:
            r = yt.playlistItems().list(part="contentDetails", playlistId=up, maxResults=50, pageToken=tok).execute()
            ids += [it["contentDetails"]["videoId"] for it in r.get("items", [])]
            tok = r.get("nextPageToken")
            if not tok:
                break
        vistos = {}
        for i in range(0, len(ids), 50):
            for v in yt.videos().list(part="snippet,status", id=",".join(ids[i:i + 50])).execute().get("items", []):
                vistos[_norm_titulo(v["snippet"]["title"])] = {"id": v["id"], "privacidad": v["status"]["privacyStatus"], "programado": v["status"].get("publishAt")}
        return vistos
    except Exception as e:  # noqa: BLE001
        print("  (no se pudo leer el canal de YouTube:", str(e)[:120], ")")
        return {}


def plan():
    inv = cargar(INVENTARIO, None)
    if inv is None:
        sys.exit("Falta el inventario: ejecuta antes tools/rrss/inventario.py")
    estado = cargar(ESTADO, {})
    filas, excluidos, privados = [], [], []
    for v in inv:
        motivo = next((m for f, m in EXCLUIR_FECHAS.items() if v["primera_fecha"].startswith(f)), None)
        motivo = motivo or next((m for p, m in EXCLUIR_TEXTO if re.search(p, v["texto"], re.I)), None)
        titulo = titulo_de(v)
        if not motivo and not titulo:
            motivo = "sin texto ni título conocido"
        if motivo:
            excluidos.append((v, motivo)); continue
        hecho = estado.get(clave(v), {})
        faltan = [r for r in REDES if r not in v["redes"] and r not in hecho]
        if "youtube" in faltan:
            for cand in (titulo, v["texto"]):
                n = _norm_titulo(cand or "")
                ya = YA_EN_YOUTUBE.get(n) or next((d for k, d in YA_EN_YOUTUBE.items() if len(n) >= 18 and len(k) >= 18 and (k.startswith(n[:18]) or n.startswith(k[:18]))), None)
                if not ya and re.search(r"tren a precio completo", cand or "", re.I):
                    ya = next((d for k, d in YA_EN_YOUTUBE.items() if "tren a precio completo" in k), None)
                if cand and ya:
                    faltan.remove("youtube")
                    if ya["privacidad"] != "public":
                        privados.append((titulo, ya["id"], ya.get("programado")))
                    break
        filas.append({"v": v, "titulo": titulo, "faltan": faltan, "navidad": bool(NAVIDAD.search(titulo + " " + v["texto"]))})
    # Lo de Navidad primero (caduca el 24 de diciembre); después, del más antiguo al más nuevo.
    filas.sort(key=lambda f: (not f["navidad"], f["v"]["primera_fecha"]))
    return filas, excluidos, estado, privados


def subir_youtube(archivo, titulo, texto):
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    ruta_tok = os.path.join(CRED, "youtube_token.json")
    creds = Credentials.from_authorized_user_file(ruta_tok)
    if not creds.valid:
        creds.refresh(Request())
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    desc = (texto.strip() + "\n\n" if texto.strip() else "") + "Más información en https://hispanosensuiza.ch\n\n#Shorts #Suiza #HispanosEnSuiza"
    body = {"snippet": {"title": titulo, "description": desc[:4900], "tags": ETIQUETAS_YT, "categoryId": "27", "defaultLanguage": "es"},
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
    req = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(archivo, mimetype="video/mp4", resumable=True))
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    return {"id": resp["id"], "url": "https://www.youtube.com/shorts/" + resp["id"]}


G = "https://graph.facebook.com/v21.0"
GV = "https://graph-video.facebook.com/v21.0"


def _meta():
    env = {}
    for l in open(os.path.join(AQUI, "..", "..", ".env.local"), encoding="utf-8"):
        if "=" in l and not l.strip().startswith("#"):
            k, v = l.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env["META_PAGE_ACCESS_TOKEN"], env["META_PAGE_ID"], env["META_IG_USER_ID"]


def _ok(r):
    try:
        d = r.json()
    except ValueError:
        raise RuntimeError(f"HTTP {r.status_code}: {r.text[:300]}")
    if r.status_code >= 400 or (isinstance(d, dict) and d.get("error")):
        e = d.get("error", d)
        raise RuntimeError(e.get("message", str(e)) if isinstance(e, dict) else str(e))
    return d


def _para_instagram(archivo):
    """H.264 yuv420p 30 fps + AAC: el formato que Instagram acepta siempre (mismo vídeo, solo recodificado)."""
    salida = os.path.join(tempfile.gettempdir(), "hes_ig_" + os.path.basename(archivo))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", archivo, "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p",
                    "-r", "30", "-c:a", "aac", "-ar", "44100", "-b:a", "128k", "-movflags", "+faststart", salida], check=True)
    return salida


def _req(metodo, url, intentos=5, **kw):
    """Petición con reintentos si no se llega a conectar (la red del PC a Meta se corta a ratos).
    Los POST solo se reintentan si la conexión ni se abrió, para no publicar dos veces."""
    import requests
    for i in range(intentos):
        try:
            return requests.request(metodo, url, **kw)
        except requests.exceptions.ConnectTimeout:
            pass
        except (requests.exceptions.ConnectionError, requests.exceptions.ReadTimeout):
            if metodo.upper() != "GET":
                raise
        if i == intentos - 1:
            raise RuntimeError(f"Sin conexión con {url.split('/')[2]} tras {intentos} intentos")
        time.sleep(15 * (i + 1))


def subir_meta(red, archivo, texto):
    token, page, ig = _meta()
    cab = {"Authorization": "Bearer " + token}
    if red == "facebook":
        with open(archivo, "rb") as f:
            d = _ok(_req("post", f"{GV}/{page}/videos", headers=cab, data={"description": texto}, files={"source": f}, timeout=1800))
        return {"id": d["id"], "url": f"https://www.facebook.com/{d['id']}"}
    # Instagram: el vídeo se deja 1 hora en un alojamiento temporal público (Litterbox, se borra solo) y se le pasa el enlace.
    # Probado el 12-dic-2026: Instagram no descarga los enlaces de vídeo de Facebook (error 2207076) y la subida directa
    # (rupload) devuelve «ProcessingFailedError» para esta cuenta; con un enlace público normal funciona.
    preparado = _para_instagram(archivo)
    try:
        ultimo = None
        for intento in range(3):
            url = _enlace_temporal(preparado)
            cid = _ok(_req("post", f"{G}/{ig}/media", headers=cab, timeout=60,
                           data={"media_type": "REELS", "video_url": url, "caption": texto, "share_to_feed": "true"}))["id"]
            t0, estado = time.time(), None
            while time.time() - t0 < 900:
                estado = _ok(_req("get", f"{G}/{cid}", headers=cab, params={"fields": "status_code,status"}, timeout=30))
                if estado.get("status_code") in ("FINISHED", "ERROR", "EXPIRED"):
                    break
                time.sleep(8)
            if estado and estado.get("status_code") == "FINISHED":
                mid = _ok(_req("post", f"{G}/{ig}/media_publish", headers=cab, data={"creation_id": cid}, timeout=120))["id"]
                link = _ok(_req("get", f"{G}/{mid}", headers=cab, params={"fields": "permalink"}, timeout=30)).get("permalink")
                return {"id": mid, "url": link}
            ultimo = estado
            time.sleep(30)
        raise RuntimeError(f"Instagram no pudo procesar el vídeo: {ultimo}")
    finally:
        try:
            os.unlink(preparado)
        except OSError:
            pass


def _enlace_temporal(ruta):
    """Sube el archivo a Litterbox (catbox.moe), que lo borra a la hora, y devuelve el enlace directo."""
    for i in range(3):
        try:
            with open(ruta, "rb") as f:
                r = _req("post", "https://litterbox.catbox.moe/resources/internals/api.php", timeout=600,
                         data={"reqtype": "fileupload", "time": "1h"}, files={"fileToUpload": (os.path.basename(ruta), f, "video/mp4")})
            if r.status_code == 200 and r.text.startswith("https://"):
                return r.text.strip()
            err = f"HTTP {r.status_code}: {r.text[:200]}"
        except Exception as e:  # noqa: BLE001
            err = str(e)
        time.sleep(20)
    raise RuntimeError("No se pudo dejar el vídeo en el alojamiento temporal: " + err)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", action="store_true", help="solo muestra lo que falta")
    ap.add_argument("--redes", default="facebook,instagram,youtube")
    ap.add_argument("--max", type=int, help="como mucho N vídeos por red en esta tanda (para probar)")
    args = ap.parse_args()
    global YA_EN_YOUTUBE
    YA_EN_YOUTUBE = en_youtube()
    filas, excluidos, estado, privados = plan()
    prog = [p for p in privados if p[2]]
    sin = [p for p in privados if not p[2]]
    if prog:
        print(f"Ya están en YouTube PROGRAMADOS ({len(prog)}): salen solos")
        for t, vid, cuando in sorted(prog, key=lambda x: x[2]):
            print(f"  {cuando[:16]}  {t}")
    if sin:
        print(f"Ya están en YouTube en PRIVADO sin programar ({len(sin)}): hacerlos públicos desde YouTube Studio")
        for t, vid, _ in sin:
            print(f"  https://studio.youtube.com/video/{vid}/edit  {t}")

    total = {r: sum(1 for f in filas if r in f["faltan"]) for r in REDES}
    print("Faltan por subir:", ", ".join(f"{r} {n}" for r, n in total.items()))
    if args.plan:
        for f in filas:
            if f["faltan"]:
                print(f'  {f["v"]["primera_fecha"][:10]} {"🎄" if f["navidad"] else "  "} {",".join(f["faltan"]):32} {f["titulo"]}')
        print("No se publican:")
        for v, m in excluidos:
            print(f'  {v["primera_fecha"][:10]} {m}: {(v["texto"] or "(sin texto)")[:60]}')
        return

    redes = [r for r in args.redes.split(",") if r in POR_TANDA]
    if args.max is not None:
        POR_TANDA.update({r: min(POR_TANDA[r], args.max) for r in POR_TANDA})
    hechos = {r: 0 for r in redes}
    intentos = {r: 0 for r in redes}
    for f in filas:
        for red in list(redes):
            if red not in redes or red not in f["faltan"] or hechos[red] >= POR_TANDA[red]:
                continue
            if args.max is not None and intentos[red] >= args.max:
                continue
            intentos[red] += 1
            v = f["v"]
            try:
                if red == "youtube":
                    res = subir_youtube(v["archivo"], f["titulo"], v["texto"])
                else:
                    res = subir_meta(red, v["archivo"], v["texto"])
            except Exception as e:  # noqa: BLE001
                msg = str(e)
                print(f"  ✗ {red}: {f['titulo']}: {msg[:300]}")
                if red == "youtube" and ("quota" in msg.lower() or "uploadLimitExceeded" in msg):
                    print("  ⏸ YouTube: cuota del día agotada; se sigue mañana")
                    redes = [r for r in redes if r != "youtube"]
                continue
            estado.setdefault(clave(v), {})[red] = {**res, "fecha": datetime.now().isoformat(timespec="minutes"), "titulo": f["titulo"]}
            guardar_estado(estado)
            hechos[red] += 1
            print(f"  ✓ {red}: {f['titulo']} → {res.get('url')}")
            time.sleep(5)
    print("Subidos en esta tanda:", hechos)


if __name__ == "__main__":
    main()
