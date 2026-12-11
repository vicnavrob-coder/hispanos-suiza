"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { mdAHtml } from "@/lib/revisor/md";
import { REVISOR_GRATIS, PRECIO_CHF } from "@/lib/revisor/config";

/* ─── Configuración ─────────────────────────────────────────────── */

type Categoria = "nomina" | "contrato" | "banco" | "certificado" | "accidente";

const CASILLAS: { id: Categoria; titulo: string; ayuda: string; max: number; obligatoria?: boolean }[] = [
  { id: "nomina", titulo: "Nóminas", ayuda: "Lohnabrechnung de cada mes (lo único imprescindible)", max: 12, obligatoria: true },
  { id: "contrato", titulo: "Contrato", ayuda: "Arbeitsvertrag o Einsatzvertrag (agencia temporal)", max: 1 },
  { id: "banco", titulo: "Ingresos del banco", ayuda: "Capturas o extractos con los pagos recibidos de la empresa o del seguro", max: 12 },
  { id: "certificado", titulo: "Certificados médicos", ayuda: "Solo si has estado de baja (Arbeitsunfähigkeitszeugnis)", max: 6 },
  { id: "accidente", titulo: "Suva / seguro de accidentes", ayuda: "Solo si tuviste un accidente: declaración o cálculo del Taggeld", max: 2 },
];

const PRECIO = PRECIO_CHF;
const CLAVE_LS = "revisor-caso-v1";
const DIAS_CADUCIDAD = 30;
const MIMES_OK = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024;

interface Resumen { reclamableNeto: number; pendienteNeto: number; puntosAReclamar: number; puntosAComprobar: number; avisos?: { tipo: "debe" | "pendiente" | "revisar"; etiqueta: string }[] }
interface CasoGuardado { id: string; caso: string; resumen: Resumen; dudas: string[]; creado: number; sessionId?: string; hayCarta?: boolean; carta?: Carta }
interface Archivo { clave: string; file: File; categoria: Categoria; estado: "espera" | "leyendo" | "ok" | "error"; error?: string; doc?: string }
interface Carta { destinatario: string; asunto: string; cartaDe: string; cartaEs: string }

const chf = (n: number) => n.toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ─── Utilidades del navegador ──────────────────────────────────── */

/** Reduce fotos grandes (o en formatos raros, como HEIC) a JPEG para no pasar de 4 MB. */
async function prepararArchivo(f: File): Promise<File> {
  const esImagen = f.type.startsWith("image/");
  if (!esImagen) return f;
  if (MIMES_OK.includes(f.type) && f.size <= 1.5 * 1024 * 1024) return f;
  try {
    const bmp = await createImageBitmap(f);
    const escala = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return f;
  }
}

function leerGuardado(): CasoGuardado | null {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE_LS) ?? "null") as CasoGuardado | null;
    if (!g) return null;
    if (Date.now() - g.creado > DIAS_CADUCIDAD * 86_400_000) {
      localStorage.removeItem(CLAVE_LS);
      return null;
    }
    return g;
  } catch {
    return null;
  }
}

/* ─── Página ────────────────────────────────────────────────────── */

export default function RevisorNominasPage() {
  const [archivos, setArchivos] = useState<Archivo[]>([]);
  const [consentimiento, setConsentimiento] = useState(false);
  const [fase, setFase] = useState<"cargando" | "subir" | "leyendo" | "resumen" | "informe">("cargando");
  const [guardado, setGuardado] = useState<CasoGuardado | null>(null);
  const [error, setError] = useState("");
  const [informe, setInforme] = useState("");
  const [pagando, setPagando] = useState(false);
  const [cancelado, setCancelado] = useState(false);
  const adminRef = useRef<string | null>(null);

  // Al cargar: volver de Stripe, caso guardado o token de administrador.
  useEffect(() => {
    // En una microtarea: el estado inicial depende del navegador (URL y localStorage).
    void Promise.resolve().then(iniciar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function iniciar() {
    const params = new URLSearchParams(window.location.search);
    const admin = params.get("admin");
    if (admin) sessionStorage.setItem("revisor-admin", admin);
    adminRef.current = sessionStorage.getItem("revisor-admin");

    // Enlace del email: #caso=...&s=... reabre la revisión pagada en cualquier navegador.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const casoEnlace = hash.get("caso");
    const sesionEnlace = hash.get("s");
    if (casoEnlace && sesionEnlace) {
      window.history.replaceState(null, "", window.location.pathname);
      void cargarInforme({ id: "", caso: casoEnlace, resumen: { reclamableNeto: 0, pendienteNeto: 0, puntosAReclamar: 0, puntosAComprobar: 0 }, dudas: [], creado: Date.now(), sessionId: sesionEnlace }, { recuperar: true });
      return;
    }

    const g = leerGuardado();
    const sessionId = params.get("session_id");
    if (params.get("cancelado")) setCancelado(true);
    if (sessionId || admin || params.get("cancelado")) window.history.replaceState(null, "", window.location.pathname);

    if (g) {
      const conSesion = sessionId ? { ...g, sessionId } : g;
      if (sessionId) localStorage.setItem(CLAVE_LS, JSON.stringify(conSesion));
      setGuardado(conSesion);
      if (REVISOR_GRATIS || conSesion.sessionId || adminRef.current) void cargarInforme(conSesion, { enviarEmail: !!sessionId });
      else setFase("resumen");
    } else {
      setFase("subir");
      if (sessionId)
        setError("Has pagado, pero no encuentro tu revisión en este navegador. Ábrela desde el mismo móvil u ordenador donde subiste los documentos, o escríbenos a hispanosensuiza@gmail.com con el justificante de pago.");
    }
  }

  async function cargarInforme(g: CasoGuardado, opts: { enviarEmail?: boolean; recuperar?: boolean } = {}) {
    setError("");
    try {
      const res = await fetch("/api/revisor/informe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caso: g.caso, sessionId: g.sessionId, adminToken: adminRef.current, enviarEmail: !!opts.enviarEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (opts.recuperar) {
          setFase("subir");
          setError(data.error ?? "No se ha podido abrir la revisión del enlace.");
          return;
        }
        setFase("resumen");
        if (res.status !== 402) setError(data.error ?? "No se ha podido cargar el informe.");
        return;
      }
      if (opts.recuperar) {
        // Revisión abierta desde el enlace del email: guardarla en este navegador (sin pisar la carta si ya estaba).
        const previo = leerGuardado();
        const g2: CasoGuardado = { ...g, id: data.id, resumen: data.resumen, dudas: data.dudas ?? [], hayCarta: data.hayCarta !== false, carta: previo?.id === data.id ? previo?.carta : undefined };
        localStorage.setItem(CLAVE_LS, JSON.stringify(g2));
        setGuardado(g2);
      }
      setInforme(data.informe);
      setFase("informe");
      window.scrollTo({ top: 0 });
    } catch {
      setFase("resumen");
      setError("Sin conexión. Recarga la página para ver tu informe.");
    }
  }

  /** Recibe los archivos YA copiados a un array (la FileList del input se vacía al resetearlo). */
  function anadir(categoria: Categoria, files: File[]) {
    if (!files.length) return;
    const max = CASILLAS.find((c) => c.id === categoria)!.max;
    const ya = archivos.filter((a) => a.categoria === categoria).length;
    const nuevos = files.slice(0, Math.max(0, max - ya));
    setError(files.length > nuevos.length ? `Como máximo ${max} archivo${max > 1 ? "s" : ""} en esa casilla.` : "");
    setArchivos((prev) => [
      ...prev,
      ...nuevos.map((file) => ({ clave: `${Date.now()}-${Math.random()}`, file, categoria, estado: "espera" as const })),
    ]);
  }

  const hayNominas = archivos.some((a) => a.categoria === "nomina");

  async function revisarDocumentos() {
    if (!consentimiento) return setError("Marca la casilla de consentimiento para continuar.");
    if (!hayNominas) return setError("Sube al menos una nómina.");
    setError("");
    setFase("leyendo");

    const lista: Archivo[] = archivos.map((a) => ({ ...a, estado: a.estado === "ok" ? "ok" : "espera", error: undefined }));
    setArchivos(lista);
    const actualizar = (clave: string, cambios: Partial<Archivo>) => {
      const i = lista.findIndex((a) => a.clave === clave);
      lista[i] = { ...lista[i], ...cambios };
      setArchivos([...lista]);
    };

    // Leer cada documento por separado, 3 a la vez.
    const cola = lista.filter((a) => a.estado !== "ok");
    async function trabajador() {
      while (cola.length) {
        const a = cola.shift()!;
        actualizar(a.clave, { estado: "leyendo" });
        try {
          const f = await prepararArchivo(a.file);
          if (!MIMES_OK.includes(f.type)) throw new Error("Usa PDF, JPG o PNG.");
          if (f.size > MAX_BYTES) throw new Error("Pesa más de 4 MB. Haz una foto o divide el PDF.");
          const fd = new FormData();
          fd.append("archivo", f);
          fd.append("categoria", a.categoria);
          fd.append("consentimiento", "si");
          const res = await fetch("/api/revisor/extraer", { method: "POST", body: fd });
          const data = await res.json().catch(() => ({ error: "Ha tardado demasiado. Inténtalo otra vez." }));
          if (!res.ok) throw new Error(data.error ?? "No se ha podido leer.");
          actualizar(a.clave, { estado: "ok", doc: data.doc });
        } catch (e) {
          actualizar(a.clave, { estado: "error", error: e instanceof Error ? e.message : "Error" });
        }
      }
    }
    await Promise.all([trabajador(), trabajador(), trabajador()]);

    const docs = lista.filter((a) => a.estado === "ok").map((a) => a.doc!);
    if (!lista.some((a) => a.estado === "ok" && a.categoria === "nomina")) {
      setFase("subir");
      return setError("No se ha podido leer ninguna nómina. Revisa los errores, quita o cambia esos archivos y vuelve a intentarlo.");
    }
    if (lista.some((a) => a.estado === "error")) {
      setFase("subir");
      return setError("Algunos documentos no se han podido leer (marcados en rojo). Quítalos o cámbialos y pulsa otra vez «Revisar»: los ya leídos no se vuelven a leer.");
    }

    try {
      const res = await fetch("/api/revisor/analizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error en la revisión.");
      const g: CasoGuardado = { id: data.id, caso: data.caso, resumen: data.resumen, dudas: data.dudas ?? [], creado: Date.now(), hayCarta: data.hayCarta !== false };
      localStorage.setItem(CLAVE_LS, JSON.stringify(g));
      setGuardado(g);
      setArchivos([]);
      if (REVISOR_GRATIS || adminRef.current) await cargarInforme(g);
      else setFase("resumen");
      window.scrollTo({ top: 0 });
    } catch (e) {
      setFase("subir");
      setError(e instanceof Error ? e.message : "Error en la revisión.");
    }
  }

  async function pagar() {
    if (!guardado) return;
    setPagando(true);
    setError("");
    try {
      const res = await fetch("/api/revisor/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caso: guardado.caso }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? "No se ha podido iniciar el pago.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido iniciar el pago.");
      setPagando(false);
    }
  }

  function empezarDeNuevo() {
    // Una revisión pagada solo vive en este navegador: avisar antes de borrarla.
    if (guardado?.sessionId && !window.confirm("Vas a borrar tu revisión pagada de este navegador. Si no has descargado el informe y la carta, no podrás recuperarlos. ¿Seguro que quieres empezar otra?")) return;
    localStorage.removeItem(CLAVE_LS);
    setGuardado(null);
    setInforme("");
    setArchivos([]);
    setError("");
    setCancelado(false);
    setFase("subir");
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10">
      <nav className="text-xs text-gray-400 mb-4">
        <Link href="/herramientas" className="hover:text-red-700">Herramientas</Link> › Revisor de nóminas
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">¿Te han pagado bien?</h1>
        <p className="text-gray-600 text-sm sm:text-base">
          Sube tus nóminas y, si los tienes, el contrato, los ingresos del banco y los papeles de la baja. Comprobamos las cuentas
          con la ley suiza y te decimos <strong>qué está bien, qué te llega solo y qué puedes reclamar</strong>.
        </p>
        <Link
          href="/blog/caso-real-recupere-1500-chf-baja-accidente-suiza"
          className="mt-4 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3 sm:p-4 hover:bg-green-100 transition-colors"
        >
          <span className="shrink-0 rounded-lg bg-green-700 text-white text-sm font-bold px-2.5 py-1.5 whitespace-nowrap">1.500 CHF</span>
          <span className="text-sm text-green-900 leading-snug">
            <strong>Caso real:</strong> tras un accidente laboral, el fundador de HispanosEnSuiza revisó sus nóminas aquí,
            reclamó con la carta en alemán y la empresa le pagó 1.500 CHF. <span className="underline whitespace-nowrap">Leer el caso →</span>
          </span>
        </Link>
      </header>

      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm p-3">{error}</div>}

      {fase === "cargando" ? (
        <div className="py-16 flex justify-center">
          <span className="inline-block w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : fase === "subir" || fase === "leyendo" ? (
        <Subida
          archivos={archivos}
          leyendo={fase === "leyendo"}
          consentimiento={consentimiento}
          setConsentimiento={setConsentimiento}
          anadir={anadir}
          quitar={(clave) => setArchivos((p) => p.filter((a) => a.clave !== clave))}
          revisar={revisarDocumentos}
          hayNominas={hayNominas}
        />
      ) : fase === "resumen" && guardado ? (
        <ResumenGratis g={guardado} pagar={pagar} pagando={pagando} cancelado={cancelado} empezarDeNuevo={empezarDeNuevo} />
      ) : fase === "informe" && guardado ? (
        <Informe g={guardado} informe={informe} adminToken={adminRef.current} empezarDeNuevo={empezarDeNuevo} />
      ) : null}

      <footer className="mt-10 text-xs text-gray-400 leading-relaxed border-t border-gray-100 pt-4">
        Revisión hecha con tus documentos, fundamentada y contrastada con bases legales. Tus documentos no se guardan: se
        leen y se descartan. El resultado se guarda cifrado solo en tu navegador y se borra a los {DIAS_CADUCIDAD} días. Si pagas, te enviamos el informe y un enlace para recuperarlo al email que pongas en el pago.
      </footer>
    </div>
  );
}

/* ─── Miniatura de un archivo (foto o 1.ª página del PDF) ───────── */

let pdfjsPromesa: Promise<typeof import("pdfjs-dist")> | null = null;
function cargarPdfjs() {
  pdfjsPromesa ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return pdfjs;
  });
  return pdfjsPromesa;
}

function Miniatura({ file }: { file: File }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallo, setFallo] = useState(false);
  const esPdf = file.type === "application/pdf";

  useEffect(() => {
    if (!esPdf) {
      const url = URL.createObjectURL(file);
      if (imgRef.current) imgRef.current.src = url;
      return () => URL.revokeObjectURL(url);
    }
    let cancelado = false;
    (async () => {
      try {
        const pdfjs = await cargarPdfjs();
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        const pagina = await pdf.getPage(1);
        const base = pagina.getViewport({ scale: 1 });
        const viewport = pagina.getViewport({ scale: 320 / base.width });
        const canvas = canvasRef.current;
        if (cancelado || !canvas) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await pagina.render({ canvas, viewport }).promise;
        void pdf.destroy();
      } catch {
        if (!cancelado) setFallo(true);
      }
    })();
    return () => { cancelado = true; };
  }, [file, esPdf]);

  if (fallo)
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
        <span className="text-3xl">{esPdf ? "📄" : "🖼️"}</span>
        <span className="text-[10px] font-semibold mt-1">{esPdf ? "PDF" : "Imagen"}</span>
      </div>
    );
  return esPdf ? (
    <canvas ref={canvasRef} className="w-full h-full object-cover object-top bg-white" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={imgRef} alt={file.name} className="w-full h-full object-cover" onError={() => setFallo(true)} />
  );
}

/* ─── Paso 1: subir documentos ──────────────────────────────────── */

function Subida(p: {
  archivos: Archivo[];
  leyendo: boolean;
  consentimiento: boolean;
  setConsentimiento: (v: boolean) => void;
  anadir: (c: Categoria, files: File[]) => void;
  quitar: (clave: string) => void;
  revisar: () => void;
  hayNominas: boolean;
}) {
  const hechos = p.archivos.filter((a) => a.estado === "ok" || a.estado === "error").length;

  return (
    <div className="space-y-4">
      {CASILLAS.map((c) => {
        const suyos = p.archivos.filter((a) => a.categoria === c.id);
        const lleno = suyos.length >= c.max;
        return (
          <section key={c.id} className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-gray-900 text-sm sm:text-base">
                  {c.titulo} {c.obligatoria ? <span className="text-red-600">*</span> : <span className="text-gray-400 font-normal text-xs">(opcional)</span>}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">{c.ayuda} · máx. {c.max}</p>
              </div>
              <label
                className={`flex-shrink-0 text-sm font-semibold px-3 py-2 rounded-full ${lleno || p.leyendo ? "bg-gray-100 text-gray-400" : "bg-red-600 text-white active:bg-red-700 cursor-pointer"}`}
              >
                + Añadir
                <input
                  type="file"
                  className="hidden"
                  accept="application/pdf,image/*"
                  multiple={c.max > 1}
                  disabled={lleno || p.leyendo}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []); // copiar ANTES de vaciar el input
                    e.target.value = "";
                    p.anadir(c.id, files);
                  }}
                />
              </label>
            </div>
            {suyos.length > 0 && (
              <ul className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {suyos.map((a) => (
                  <li key={a.clave} className="min-w-0">
                    <div
                      className={`relative aspect-[3/4] rounded-xl overflow-hidden border-2 bg-gray-50 ${a.estado === "error" ? "border-red-400" : a.estado === "ok" ? "border-green-400" : "border-gray-200"}`}
                    >
                      <Miniatura file={a.file} />
                      {a.estado === "leyendo" && (
                        <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                          <span className="w-6 h-6 border-[3px] border-red-600 border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      {a.estado === "ok" && <span className="absolute bottom-1 left-1 text-sm leading-none">✅</span>}
                      {a.estado === "error" && <span className="absolute bottom-1 left-1 text-sm leading-none">⚠️</span>}
                      {!p.leyendo && (
                        <button
                          type="button"
                          onClick={() => p.quitar(a.clave)}
                          className="absolute top-1 right-1 w-7 h-7 rounded-full bg-black/60 text-white text-base leading-none flex items-center justify-center active:bg-black/80"
                          aria-label={`Borrar ${a.file.name}`}
                        >
                          ×
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-gray-600 truncate" title={a.file.name}>{a.file.name}</p>
                    {a.error && <p className="text-[11px] text-red-700 leading-tight">{a.error}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <label className="flex items-start gap-3 rounded-2xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-700 cursor-pointer">
        <input type="checkbox" className="mt-1 w-4 h-4 accent-red-600 flex-shrink-0" checked={p.consentimiento} onChange={(e) => p.setConsentimiento(e.target.checked)} disabled={p.leyendo} />
        <span>
          Doy mi consentimiento para que se lean estos documentos, que pueden incluir <strong>datos de salud</strong> (certificados
          médicos), con el único fin de hacer esta revisión. Los archivos no se guardan y el resultado solo se queda en mi navegador.
        </span>
      </label>

      <button
        onClick={p.revisar}
        disabled={p.leyendo || !p.hayNominas || !p.consentimiento}
        className="w-full bg-red-600 text-white font-bold py-3.5 rounded-full disabled:opacity-40 active:bg-red-700 transition-colors"
      >
        {p.leyendo ? `Leyendo documentos… ${hechos}/${p.archivos.length}` : REVISOR_GRATIS ? "Revisar mis documentos (gratis)" : "Revisar mis documentos gratis"}
      </button>
      {p.leyendo && <p className="text-xs text-center text-gray-500">Cada documento tarda entre 20 segundos y un minuto. No cierres esta página.</p>}
    </div>
  );
}

/* ─── Paso 2: resumen gratis ────────────────────────────────────── */

const GRUPOS_AVANCE = [
  { tipo: "debe", titulo: "Te deben (se puede reclamar)", icono: "💰", color: "border-red-200 bg-red-50" },
  { tipo: "pendiente", titulo: "Te falta por cobrar (debería llegarte)", icono: "⏳", color: "border-amber-200 bg-amber-50" },
  { tipo: "revisar", titulo: "Irregularidades para revisar", icono: "⚠️", color: "border-orange-200 bg-orange-50" },
] as const;

function ResumenGratis({ g, pagar, pagando, cancelado, empezarDeNuevo }: { g: CasoGuardado; pagar: () => void; pagando: boolean; cancelado: boolean; empezarDeNuevo: () => void }) {
  const r = g.resumen;
  const avisos = r.avisos ?? [];
  const reclamar = r.reclamableNeto > 0 || r.puntosAReclamar > 0;
  const hayAlgo = reclamar || r.pendienteNeto > 0 || r.puntosAComprobar > 0 || avisos.length > 0;
  const nRevisar = avisos.filter((a) => a.tipo === "revisar").length || r.puntosAComprobar;

  return (
    <div className="space-y-4">
      {cancelado && <div className="rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3">El pago se ha cancelado. Tu revisión sigue guardada aquí.</div>}

      {/* Titular */}
      <section className={`rounded-2xl p-5 sm:p-6 text-center border ${reclamar ? "bg-red-50 border-red-200" : hayAlgo ? "bg-amber-50 border-amber-200" : "bg-green-50 border-green-200"}`}>
        {reclamar ? (
          <>
            <p className="text-sm text-gray-600">Podrías tener sin cobrar</p>
            <p className="text-4xl sm:text-5xl font-extrabold text-red-700 my-2">{chf(r.reclamableNeto)} CHF</p>
            <p className="text-sm text-gray-600">netos aproximados que puedes reclamar</p>
          </>
        ) : hayAlgo ? (
          <>
            <p className="text-3xl mb-1">⚠️</p>
            <p className="font-bold text-amber-900 text-lg">Hemos encontrado cosas que conviene revisar</p>
            <p className="text-sm text-gray-600 mt-1">No hay un importe claro que reclamar ahora, pero hay puntos de tus nóminas que no están del todo bien o que tienes que vigilar.</p>
          </>
        ) : (
          <>
            <p className="text-3xl mb-1">✅</p>
            <p className="font-bold text-green-800 text-lg">Todo en orden</p>
            <p className="text-sm text-gray-600 mt-1">Con los documentos que has subido, las cuentas cuadran y no hemos visto irregularidades.</p>
          </>
        )}
        {r.pendienteNeto > 0 && (
          <p className="mt-3 text-sm text-gray-700">
            Además, te falta por cobrar <strong>{chf(r.pendienteNeto)} CHF</strong> que deberían llegarte.
          </p>
        )}
      </section>

      {/* Qué hemos encontrado (sin detalle) */}
      {hayAlgo && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <h2 className="font-bold text-gray-900 mb-1">Qué hemos encontrado</h2>
          <p className="text-xs text-gray-500 mb-3">La explicación de cada punto, cuánto es, la base legal y qué hacer están en el informe completo.</p>
          {avisos.length > 0 ? (
            <div className="space-y-3">
              {GRUPOS_AVANCE.map((gr) => {
                const lista = avisos.filter((a) => a.tipo === gr.tipo);
                if (!lista.length) return null;
                return (
                  <div key={gr.tipo} className={`rounded-xl border p-3 ${gr.color}`}>
                    <p className="text-sm font-semibold text-gray-900 mb-1.5">{gr.icono} {gr.titulo} · {lista.length}</p>
                    <ul className="space-y-1">
                      {lista.map((a) => (
                        <li key={a.etiqueta} className="flex items-start gap-2 text-sm text-gray-800">
                          <span className="flex-shrink-0" aria-hidden>🔒</span>
                          <span>{a.etiqueta}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-700">
              {r.puntosAReclamar} punto{r.puntosAReclamar === 1 ? "" : "s"} para reclamar y {nRevisar} para revisar.
            </p>
          )}
        </section>
      )}

      {/* Pago (solo si hay algo que contar) */}
      {!REVISOR_GRATIS && hayAlgo && (
        <section className="rounded-2xl border-2 border-red-200 bg-white p-5">
          <h2 className="font-bold text-gray-900 mb-2">{g.hayCarta === false ? "Informe completo" : "Informe completo + carta legal en alemán"} · {PRECIO} CHF</h2>
          <ul className="text-sm text-gray-700 space-y-1.5 mb-4">
            <li>✔️ Cada punto explicado en español: cuánto es, por qué y con qué base legal</li>
            <li>✔️ Qué reclamar a la empresa, qué al seguro y qué vigilar</li>
            {g.hayCarta === false ? (
              <li>ℹ️ Con estos documentos no hay nada que reclamar a la empresa, así que no incluye carta de reclamación</li>
            ) : (
              <li>✔️ Carta de reclamación en alemán formal, con su traducción, lista para enviar</li>
            )}
            <li>✔️ Pago único y seguro con Stripe, sin suscripción</li>
          </ul>
          <button onClick={pagar} disabled={pagando} className="w-full bg-red-600 text-white font-bold py-3.5 rounded-full disabled:opacity-50 active:bg-red-700">
            {pagando ? "Abriendo el pago…" : reclamar ? `Reclamar mis ${chf(r.reclamableNeto)} CHF · ${PRECIO} CHF` : `Ver el informe completo · ${PRECIO} CHF`}
          </button>
        </section>
      )}

      {g.dudas.length > 0 && (
        <p className="text-xs text-gray-500">Hay {g.dudas.length} dato{g.dudas.length === 1 ? "" : "s"} que no se ha{g.dudas.length === 1 ? "" : "n"} podido leer bien; el informe completo los detalla.</p>
      )}

      <button onClick={empezarDeNuevo} className="text-sm text-gray-500 underline">Empezar una revisión nueva</button>
    </div>
  );
}
/* ─── Paso 3: informe y carta (pagado) ──────────────────────────── */

function Informe({ g, informe, adminToken, empezarDeNuevo }: { g: CasoGuardado; informe: string; adminToken: string | null; empezarDeNuevo: () => void }) {
  const html = useMemo(() => mdAHtml(informe), [informe]);
  return (
    <div className="space-y-6">
      <article className="informe-revisor rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 text-sm text-gray-800" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="flex flex-wrap gap-3 print:hidden">
        <BotonesDocumento md={informe} titulo="Revisión de tus nóminas y pagos" archivo="revision-nominas.pdf" />
        <button onClick={empezarDeNuevo} className="text-sm text-gray-500 underline">Empezar una revisión nueva</button>
      </div>
      {g.hayCarta === false ? (
        <section className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-900 print:hidden">
          <strong>No hace falta carta de reclamación:</strong> con estos documentos no hay nada que reclamar a la empresa. Si tienes más nóminas o papeles, empieza una revisión nueva con todos.
        </section>
      ) : (
        <FormCarta g={g} adminToken={adminToken} />
      )}
      <style>{ESTILOS}</style>
    </div>
  );
}

function FormCarta({ g, adminToken }: { g: CasoGuardado; adminToken: string | null }) {
  const [rem, setRem] = useState(() => ({
    nombre: "", direccion: "", lugar: "", email: "", telefono: "", afiliacionSindicato: "",
    plazo: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
  }));
  const [carta, setCarta] = useState<Carta | null>(g.carta ?? null);
  const [idioma, setIdioma] = useState<"de" | "es">("de");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);

  async function generar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      const res = await fetch("/api/revisor/carta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caso: g.caso, sessionId: g.sessionId, adminToken, remitente: rem }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se ha podido redactar la carta.");
      setCarta(data.carta);
      // Guardar la carta con la revisión: se puede volver a ver y descargar, pero no generar otra.
      try {
        const guardado = JSON.parse(localStorage.getItem(CLAVE_LS) ?? "null") as CasoGuardado | null;
        if (guardado?.id === g.id) localStorage.setItem(CLAVE_LS, JSON.stringify({ ...guardado, carta: data.carta }));
      } catch {}
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setCargando(false);
    }
  }

  const campo = (k: keyof typeof rem, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm">
      <span className="text-gray-600 text-xs">{label}</span>
      <input
        {...props}
        value={rem[k]}
        onChange={(e) => setRem({ ...rem, [k]: e.target.value })}
        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
      />
    </label>
  );

  if (carta) {
    const texto = idioma === "de" ? carta.cartaDe : carta.cartaEs;
    return (
      <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3 print:hidden">
          <h2 className="font-bold text-gray-900">Carta para {carta.destinatario}</h2>
          <div className="flex rounded-full border border-gray-300 overflow-hidden text-sm flex-shrink-0">
            <button onClick={() => setIdioma("de")} className={`px-3 py-1.5 ${idioma === "de" ? "bg-gray-900 text-white" : ""}`}>Alemán</button>
            <button onClick={() => setIdioma("es")} className={`px-3 py-1.5 ${idioma === "es" ? "bg-gray-900 text-white" : ""}`}>Español</button>
          </div>
        </div>
        {idioma === "es" && <p className="text-xs text-gray-500 mb-3 print:hidden">La traducción es para que la entiendas: a la empresa se envía la versión en alemán.</p>}
        <div className="informe-revisor text-sm text-gray-800" dangerouslySetInnerHTML={{ __html: mdAHtml(texto) }} />
        <div className="flex flex-wrap gap-3 mt-4 print:hidden">
          <button
            onClick={async () => { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}
            className="text-sm font-semibold px-4 py-2 rounded-full bg-gray-900 text-white"
          >
            {copiado ? "¡Copiada!" : "Copiar texto"}
          </button>
          <BotonesDocumento md={texto} titulo={carta.asunto} archivo={`carta-reclamacion-${idioma}.pdf`} />
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={generar} className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 space-y-3 print:hidden">
      <h2 className="font-bold text-gray-900">Carta de reclamación en alemán</h2>
      <p className="text-xs text-gray-500">Tus datos solo se usan para escribir la carta; no se guardan. Te enviaremos una copia de la carta a tu email.</p>
      <p className="text-xs rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-900 p-2.5">⚠️ <strong>Solo se puede generar una carta por revisión.</strong> Revisa bien tus datos antes de pulsar el botón: después no se pueden cambiar.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {campo("nombre", "Nombre y apellidos *", { required: true, autoComplete: "name" })}
        {campo("lugar", "Ciudad desde la que escribes *", { required: true, placeholder: "Ej. Luzern" })}
      </div>
      {campo("direccion", "Dirección completa *", { required: true, autoComplete: "street-address", placeholder: "Calle y número, código postal y ciudad" })}
      <div className="grid sm:grid-cols-2 gap-3">
        {campo("email", "Email (opcional)", { type: "email", autoComplete: "email" })}
        {campo("telefono", "Teléfono (opcional)", { type: "tel", autoComplete: "tel" })}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {campo("plazo", "Plazo para que respondan *", { type: "date", required: true })}
        {campo("afiliacionSindicato", "Sindicato (opcional)", { placeholder: "Ej. Unia Luzern, nº de socio" })}
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={cargando} className="w-full bg-red-600 text-white font-bold py-3 rounded-full disabled:opacity-50 active:bg-red-700">
        {cargando ? "Redactando la carta (1–2 minutos)…" : "Escribir la carta"}
      </button>
    </form>
  );
}

/* ─── Descargar PDF / imprimir (solo el documento, sin la web) ──── */

const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Imprime solo el documento, desde un iframe oculto con su propio HTML. */
function imprimirDocumento(titulo: string, html: string) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(
    `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${escHtml(titulo)}</title><style>` +
      `body{font-family:Arial,Helvetica,sans-serif;color:#111827;font-size:12px;margin:0;padding:0}` +
      `@page{size:A4;margin:16mm}${ESTILOS}</style></head><body><div class="informe-revisor">` +
      html.replace(/<details>/g, "<details open>") +
      `</div></body></html>`
  );
  doc.close();
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 60_000);
  }, 250);
}

function BotonesDocumento({ md, titulo, archivo }: { md: string; titulo: string; archivo: string }) {
  const [generando, setGenerando] = useState(false);
  const [fallo, setFallo] = useState(false);
  return (
    <>
      <button
        type="button"
        disabled={generando}
        onClick={async () => {
          setGenerando(true);
          setFallo(false);
          try {
            const { descargarPdfMarkdown } = await import("@/lib/revisor/pdf");
            await descargarPdfMarkdown(md, archivo);
          } catch {
            setFallo(true);
          } finally {
            setGenerando(false);
          }
        }}
        className="text-sm font-semibold px-4 py-2 rounded-full bg-gray-900 text-white disabled:opacity-50"
      >
        {generando ? "Generando PDF…" : "⬇️ Descargar PDF"}
      </button>
      <button type="button" onClick={() => imprimirDocumento(titulo, mdAHtml(md))} className="text-sm font-semibold px-4 py-2 rounded-full border border-gray-300 bg-white">
        🖨️ Imprimir
      </button>
      {fallo && <span className="text-xs text-red-700 self-center">No se ha podido crear el PDF. Usa «Imprimir» y elige «Guardar como PDF».</span>}
    </>
  );
}

const ESTILOS = `
.informe-revisor h1{font-size:1.35rem;font-weight:800;margin:0 0 .5rem;color:#111827}
.informe-revisor h2{font-size:1.1rem;font-weight:700;margin:1.5rem 0 .6rem;color:#111827}
.informe-revisor h3{font-size:1rem;font-weight:700;margin:1rem 0 .4rem}
.informe-revisor p{margin:.5rem 0;line-height:1.6}
.informe-revisor ul,.informe-revisor ol{margin:.5rem 0 .5rem 1.25rem;list-style:disc}
.informe-revisor ol{list-style:decimal}
.informe-revisor li{margin:.25rem 0}
.informe-revisor small{color:#6b7280;font-size:.75rem}
.informe-revisor hr{margin:1.25rem 0;border-color:#e5e7eb}
.informe-revisor .tabla{overflow-x:auto;margin:.75rem 0;-webkit-overflow-scrolling:touch}
.informe-revisor table{border-collapse:collapse;width:100%;font-size:.8rem}
.informe-revisor th,.informe-revisor td{border-bottom:1px solid #e5e7eb;padding:.45rem .5rem;text-align:left;vertical-align:top}
.informe-revisor th{background:#f9fafb;font-weight:600;white-space:nowrap}
.informe-revisor details{margin:1rem 0;background:#f9fafb;border-radius:.75rem;padding:.75rem}
.informe-revisor summary{cursor:pointer;font-weight:600}
@media print{header.sticky,footer,nav{display:none!important}}
`;
