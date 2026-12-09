"""
Genera el dashboard de HispanosEnSuiza: recoge los datos y escribe dashboard-ejecutivo.html en la carpeta del proyecto.
Uso: python generar.py   (lo lanza abrir_dashboard.bat, el icono del escritorio)
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import datos  # noqa: E402
import vista  # noqa: E402

SALIDA = os.path.join(datos.PROYECTO, "dashboard-ejecutivo.html")
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "ultimos_datos.json")

if __name__ == "__main__":
    t0 = time.time()
    print("Recogiendo datos de HispanosEnSuiza...")
    d = datos.recoger_todo()
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    json.dump(d, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, default=str)
    html = vista.pagina(d)
    open(SALIDA, "w", encoding="utf-8").write(html)
    # Copia en la ruta del dashboard antiguo, para que una pestaña o marcador viejo muestre el nuevo al recargar
    antigua = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Nexus", "hispanos_dashboard.html")
    if os.environ.get("LOCALAPPDATA") and os.path.isdir(os.path.dirname(antigua)):
        open(antigua, "w", encoding="utf-8").write(html)
    print("Dashboard generado en %.0f s: %s" % (time.time() - t0, SALIDA))
    if d["errores"]:
        print("Fuentes con error:", ", ".join(d["errores"]))
