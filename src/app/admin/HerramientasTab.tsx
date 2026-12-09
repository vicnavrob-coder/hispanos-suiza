"use client";

import { useEffect, useState } from "react";

/* Tipos de /api/admin/herramientas */
interface Dia { dia: string; n: number }
interface CasoRevisor { id: string; creado: string; documentos: Record<string, number>; reclamableNeto: number; pendienteNeto: number; puntos: number; pagado: boolean; carta?: boolean; importe?: number }
interface Compra { fecha: string; producto: string; importe: number; moneda: string; email: string | null; nombre: string | null }
interface Datos {
  generado: string;
  revisor: null | { modo: string; total: number; semana: number; cartas: number; pagos: number; ingresos: number; reclamableDetectado: number; porDia: Dia[]; ultimos: CasoRevisor[] };
  generadorCv: { total: number; eventos: Record<string, number>; ultimo: string | null; porDia: Dia[] };
  traductorCv: null | { total: number; porEstado: Record<string, number>; ultimo: string | null; totalSubmitted?: number; totalCompleted?: number };
  pagos: { error: string } | { totalCompras: number; totalImporte: number; porProducto: Record<string, { compras: number; importe: number; ultima: string | null }>; suscripciones: Record<string, number>; cvTraductor: null | { usuarios: number; totalTranslations: number; freeTranslations: number; paidTranslations: number }; compras: Compra[] };
}

const fecha = (s?: string | null) => (s ? new Date(s).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const chf = (n: number) => n.toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const NOMBRES_DOC: Record<string, string> = { nomina: "nóminas", contrato: "contrato", banco: "banco", certificado: "certificados", accidente: "Suva" };

function Barras({ datos, color }: { datos: Dia[]; color: string }) {
  const max = Math.max(1, ...datos.map((d) => d.n));
  return (
    <div>
      <div className="flex items-end gap-[3px] h-16">
        {datos.map((d) => (
          <div key={d.dia} className="flex-1 rounded-t" style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, background: d.n ? color : "#334155" }} title={`${d.dia}: ${d.n}`} />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 mt-1">
        <span>hace 30 días</span>
        <span>hoy</span>
      </div>
    </div>
  );
}

function Cifra({ titulo, valor, nota, color = "text-white" }: { titulo: string; valor: string | number; nota?: string; color?: string }) {
  return (
    <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-700/40">
      <p className="text-xs text-slate-400">{titulo}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{valor}</p>
      {nota && <p className="text-[11px] text-slate-500 mt-1">{nota}</p>}
    </div>
  );
}

function Bloque({ icono, titulo, insignia, children }: { icono: string; titulo: string; insignia?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <span className="text-2xl">{icono}</span>
        <h3 className="text-lg font-semibold" style={{ color: "#fff", fontFamily: "inherit" }}>{titulo}</h3>
        {insignia}
      </div>
      {children}
    </section>
  );
}

const th = "text-left text-xs font-medium text-slate-400 py-2 px-2 border-b border-slate-700/60 whitespace-nowrap";
const td = "text-sm text-slate-200 py-2 px-2 border-b border-slate-800/80";

export default function HerramientasTab({ token }: { token: string }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let cancelado = false;
    fetch(`/api/admin/herramientas?token=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (cancelado) return;
        if (r.status === 401) setError("Esta sección necesita el ADMIN_TOKEN de Vercel en la dirección (/admin?token=…).");
        else if (!r.ok) setError(j.error ?? "Error cargando los datos.");
        else { setDatos(j); setError(""); }
      })
      .catch(() => !cancelado && setError("Sin conexión."))
      .finally(() => !cancelado && setCargando(false));
    return () => { cancelado = true; };
  }, [token, recarga]);

  if (cargando && !datos) return <div className="py-20 flex justify-center"><span className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (error) return <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-2xl p-6">{error}</div>;
  if (!datos) return null;

  const { revisor, generadorCv: gen, traductorCv: trad, pagos } = datos;
  const ev = gen.eventos;
  const generados = (ev["generado-gratis"] ?? 0) + (ev["generado-premium"] ?? 0) + (ev["generado-tras-pago"] ?? 0);
  const generadosSemana = gen.porDia.slice(-7).reduce((s, d) => s + d.n, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">Datos de {fecha(datos.generado)}</p>
        <button onClick={() => { setCargando(true); setRecarga((n) => n + 1); }} className="text-sm px-4 py-2 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700">
          {cargando ? "Actualizando…" : "🔄 Actualizar"}
        </button>
      </div>

      {/* Revisor de nóminas */}
      <Bloque
        icono="🔍"
        titulo="Revisor de nóminas, contrato y pagos"
        insignia={revisor && <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${revisor.modo === "gratis" ? "bg-emerald-500/20 text-emerald-300" : "bg-indigo-500/20 text-indigo-300"}`}>{revisor.modo.toUpperCase()}</span>}
      >
        {!revisor ? (
          <p className="text-slate-400 text-sm">No se ha podido leer el registro.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
              <Cifra titulo="Revisiones" valor={revisor.total} nota={`${revisor.semana} en los últimos 7 días`} />
              <Cifra titulo="Cartas generadas" valor={revisor.cartas} nota="una por revisión" color="text-amber-300" />
              <Cifra titulo="Pagos" valor={revisor.pagos} nota={`${chf(revisor.ingresos)} CHF`} color="text-emerald-300" />
              <Cifra titulo="Reclamable detectado" valor={`${chf(revisor.reclamableDetectado)}`} nota="CHF netos, suma de todas" color="text-rose-300" />
              <Cifra titulo="Última revisión" valor={revisor.ultimos[0] ? fecha(revisor.ultimos[0].creado).split(",")[0] : "—"} nota={revisor.ultimos[0] ? fecha(revisor.ultimos[0].creado).split(",")[1] : undefined} />
            </div>
            <p className="text-xs text-slate-400 mb-2">Revisiones por día</p>
            <Barras datos={revisor.porDia} color="#818cf8" />
            <div className="overflow-x-auto mt-5">
              <table className="w-full">
                <thead><tr><th className={th}>Fecha</th><th className={th}>Documentos</th><th className={`${th} text-right`}>Reclamable</th><th className={`${th} text-right`}>Pendiente</th><th className={th}>Carta</th><th className={th}>Pagado</th></tr></thead>
                <tbody>
                  {revisor.ultimos.map((c) => (
                    <tr key={c.id}>
                      <td className={`${td} whitespace-nowrap`}>{fecha(c.creado)}</td>
                      <td className={td}>{Object.entries(c.documentos).map(([k, n]) => `${n} ${NOMBRES_DOC[k] ?? k}`).join(", ") || "—"}</td>
                      <td className={`${td} text-right`}>{chf(c.reclamableNeto)}</td>
                      <td className={`${td} text-right`}>{chf(c.pendienteNeto)}</td>
                      <td className={td}>{c.carta ? "✅" : "—"}</td>
                      <td className={td}>{c.pagado ? `✅ ${c.importe ? chf(c.importe) : ""}` : "—"}</td>
                    </tr>
                  ))}
                  {!revisor.ultimos.length && <tr><td className={td} colSpan={6}>Todavía no hay revisiones.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 mt-3">Registro anónimo: sin nombres, empresas ni datos de salud.</p>
          </>
        )}
      </Bloque>

      {/* Generador de CV */}
      <Bloque icono="📝" titulo="Generador de CV suizo">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <Cifra titulo="CV generados" valor={generados} nota={`${generadosSemana} en los últimos 7 días`} />
          <Cifra titulo="Gratis (1.º CV)" valor={ev["generado-gratis"] ?? 0} />
          <Cifra titulo="Premium / tras pagar" valor={(ev["generado-premium"] ?? 0) + (ev["generado-tras-pago"] ?? 0)} color="text-emerald-300" />
          <Cifra titulo="Llegaron al límite" valor={ev["limite-alcanzado"] ?? 0} nota="vieron el aviso de pago" color="text-amber-300" />
          <Cifra titulo="Pagos iniciados" valor={ev["pago-iniciado"] ?? 0} nota={`último uso: ${fecha(gen.ultimo)}`} />
        </div>
        <p className="text-xs text-slate-400 mb-2">CV generados por día</p>
        <Barras datos={gen.porDia} color="#34d399" />
        <p className="text-[11px] text-slate-500 mt-3">Se registra desde el 09/12/2026 (antes no se guardaba el uso). Anónimo: sin nombres ni emails.</p>
      </Bloque>

      {/* Traductor de CV */}
      <Bloque icono="🌐" titulo="Traductor de CV">
        {trad ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Cifra titulo="CV enviados" valor={trad.totalSubmitted ?? trad.total} />
            <Cifra titulo="Traducidos" valor={trad.porEstado.completed ?? 0} color="text-emerald-300" />
            <Cifra titulo="Pendientes" valor={trad.porEstado.pending ?? 0} color="text-amber-300" />
            <Cifra titulo="Con error" valor={trad.porEstado.error ?? 0} nota={`último: ${fecha(trad.ultimo)}`} color="text-rose-300" />
          </div>
        ) : (
          <p className="text-slate-400 text-sm">No se ha podido leer la cola.</p>
        )}
      </Bloque>

      {/* Pagos */}
      <Bloque icono="💳" titulo="Pagos de las herramientas (Stripe)">
        {"error" in pagos ? (
          <p className="text-red-300 text-sm">No se han podido leer los pagos: {pagos.error}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
              <Cifra titulo="Compras" valor={pagos.totalCompras} />
              <Cifra titulo="Ingresos" valor={`${chf(pagos.totalImporte)} CHF`} color="text-emerald-300" />
              <Cifra titulo="Suscripciones activas" valor={Object.values(pagos.suscripciones).reduce((s, n) => s + n, 0)} nota={Object.entries(pagos.suscripciones).map(([k, n]) => `${k}: ${n}`).join(" · ") || "ninguna"} />
            </div>
            <div className="overflow-x-auto mb-5">
              <table className="w-full">
                <thead><tr><th className={th}>Producto</th><th className={`${th} text-right`}>Compras</th><th className={`${th} text-right`}>CHF</th><th className={th}>Última</th></tr></thead>
                <tbody>
                  {Object.entries(pagos.porProducto).sort((a, b) => b[1].importe - a[1].importe).map(([p, v]) => (
                    <tr key={p}><td className={td}>{p}</td><td className={`${td} text-right`}>{v.compras}</td><td className={`${td} text-right`}>{chf(v.importe)}</td><td className={td}>{fecha(v.ultima)}</td></tr>
                  ))}
                  {!Object.keys(pagos.porProducto).length && <tr><td className={td} colSpan={4}>Todavía no hay compras.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-400 mb-2">Últimas compras</p>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr><th className={th}>Fecha</th><th className={th}>Producto</th><th className={`${th} text-right`}>Importe</th><th className={th}>Cliente</th></tr></thead>
                <tbody>
                  {pagos.compras.slice(0, 20).map((c, i) => (
                    <tr key={i}><td className={`${td} whitespace-nowrap`}>{fecha(c.fecha)}</td><td className={td}>{c.producto}</td><td className={`${td} text-right whitespace-nowrap`}>{chf(c.importe)} {c.moneda}</td><td className={td}>{[c.nombre, c.email].filter(Boolean).join(" · ") || "—"}</td></tr>
                  ))}
                  {!pagos.compras.length && <tr><td className={td} colSpan={4}>Sin compras.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Bloque>
    </div>
  );
}
