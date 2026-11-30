"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  JOB_CATEGORIES, CIUDADES_SUIZA, CIUDAD_EMOJIS,
  type JobCategory,
} from "@/lib/buscador";

// Tipo de trabajo desde la API
type JobItem = {
  title: string;
  titleEs?: string;
  sectorEs?: string;
  company: string;
  location: string;
  url: string;
  description: string;
  descriptionFull?: string;
  pubDate: string;
  source: string;
  contractType?: string;
  workload?: string;
  salary?: string;
  languageRequired?: string;
  isEtt?: boolean;
  applyEmail?: string;
  applyPhone?: string;
  companyWebsite?: string;
  requirements?: string[];
  startDate?: string;
};

type ApiResponse = {
  jobs: JobItem[];
  total: number;
  sources: Record<string, number>;
};

const fmt = (n: number) =>
  new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF", maximumFractionDigits: 0 }).format(n);

type TipoContrato = "todos" | "fijo" | "temporal";
type Modalidad = "todos" | "ett" | "directo";

export default function BuscadorTrabajoPage() {
  // Estado del formulario
  const [categoria, setCategoria] = useState<JobCategory | null>(null);
  const [ciudad, setCiudad] = useState("Zürich");
  const [busquedaLibre, setBusquedaLibre] = useState("");

  // Filtros
  const [tipoContrato, setTipoContrato] = useState<TipoContrato>("todos");
  const [modalidad, setModalidad] = useState<Modalidad>("todos");
  const [soloConContacto, setSoloConContacto] = useState(false);
  const [soloConSalario, setSoloConSalario] = useState(false);

  // Estado de resultados
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<Record<string, number>>({});
  const [totalResults, setTotalResults] = useState(0);
  const [hasBuscado, setHasBuscado] = useState(false);

  // Paginación
  const [pagina, setPagina] = useState(1);
  const JOBS_POR_PAGINA = 20;

  // Favoritos
  const [favoritos, setFavoritos] = useState<Set<string>>(new Set());

  // Job expandido para ver detalles
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  // Función de búsqueda
  const buscar = useCallback(async () => {
    const termino = busquedaLibre || (categoria?.terms[0] ?? "");
    if (!termino) return;

    setLoading(true);
    setError(null);
    setHasBuscado(true);
    setPagina(1);

    try {
      const params = new URLSearchParams({
        term: termino,
        city: ciudad,
        ...(categoria?.slug ? { sectorFilter: categoria.slug } : {}),
      });

      const res = await fetch(`/api/jobs?${params}`);
      if (!res.ok) throw new Error("Error al buscar trabajos");

      const data: ApiResponse = await res.json();
      setJobs(data.jobs);
      setTotalResults(data.total);
      setSources(data.sources);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [busquedaLibre, categoria, ciudad]);

  // Filtrar jobs localmente
  const jobsFiltrados = jobs.filter(job => {
    // Filtro por tipo de contrato
    if (tipoContrato === "fijo" && job.contractType?.toLowerCase().includes("temporal")) return false;
    if (tipoContrato === "temporal" && !job.contractType?.toLowerCase().includes("temporal")) return false;

    // Filtro ETT vs directo
    if (modalidad === "ett" && !job.isEtt) return false;
    if (modalidad === "directo" && job.isEtt) return false;

    // Filtro solo con contacto
    if (soloConContacto && !job.applyEmail && !job.applyPhone) return false;

    // Filtro solo con salario
    if (soloConSalario && !job.salary) return false;

    return true;
  });

  // Paginación
  const totalPaginas = Math.ceil(jobsFiltrados.length / JOBS_POR_PAGINA);
  const jobsPaginados = jobsFiltrados.slice(
    (pagina - 1) * JOBS_POR_PAGINA,
    pagina * JOBS_POR_PAGINA
  );

  const toggleFavorito = (url: string) => {
    setFavoritos(prev => {
      const next = new Set(prev);
      if (next.has(url)) next.delete(url);
      else next.add(url);
      return next;
    });
  };

  // Formatear fecha
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) return "Hoy";
      if (diffDays === 1) return "Ayer";
      if (diffDays < 7) return `Hace ${diffDays} días`;
      return date.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
    } catch {
      return dateStr;
    }
  };

  // Color del badge de fuente
  const sourceColor = (source: string) => {
    const colors: Record<string, string> = {
      "jobs.ch": "bg-blue-100 text-blue-800",
      "LinkedIn": "bg-sky-100 text-sky-800",
      "Indeed": "bg-purple-100 text-purple-800",
      "Tempservice": "bg-orange-100 text-orange-800",
      "tempoX": "bg-amber-100 text-amber-800",
      "JobScout24": "bg-green-100 text-green-800",
      "Jobup": "bg-teal-100 text-teal-800",
      "job-room": "bg-red-100 text-red-800",
      "Adzuna": "bg-indigo-100 text-indigo-800",
    };
    return colors[source] ?? "bg-gray-100 text-gray-800";
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="text-sm text-gray-400 mb-6 flex items-center gap-2">
        <Link href="/" className="hover:text-red-700">Inicio</Link>
        <span>›</span>
        <Link href="/trabajo" className="hover:text-red-700">Trabajo</Link>
        <span>›</span>
        <span className="text-gray-600">Buscador</span>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          🔍 Buscador de Trabajo Real en Suiza
        </h1>
        <p className="text-gray-600">
          Ofertas reales de <strong>10+ fuentes</strong> con contacto directo. No solo links,
          aquí ves los trabajos disponibles ahora mismo.
        </p>

        {/* Stats */}
        <div className="flex gap-6 mt-4">
          {[
            { n: "10+", l: "fuentes" },
            { n: "11", l: "sectores" },
            { n: "50+", l: "ciudades" },
            { n: "24/7", l: "actualizado" },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-xl font-bold text-red-700">{s.n}</div>
              <div className="text-xs text-gray-500">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* FORMULARIO DE BÚSQUEDA */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 mb-6 shadow-sm">

        {/* Búsqueda libre */}
        <div className="mb-5">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            🔎 Búsqueda libre (opcional)
          </label>
          <input
            type="text"
            value={busquedaLibre}
            onChange={(e) => setBusquedaLibre(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && buscar()}
            placeholder="Ej: cocinero, electricista, software developer..."
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
          />
          <p className="text-xs text-gray-400 mt-1">
            Escribe cualquier término o selecciona un sector abajo
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Ciudad */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              📍 Ciudad o cantón
            </label>
            <select
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-red-400 bg-white"
            >
              {CIUDADES_SUIZA.map((c) => (
                <option key={c} value={c}>
                  {CIUDAD_EMOJIS[c] ?? "📍"} {c}
                </option>
              ))}
            </select>
          </div>

          {/* Sector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              💼 Sector (opcional)
            </label>
            <select
              value={categoria?.slug ?? ""}
              onChange={(e) => {
                const cat = JOB_CATEGORIES.find(c => c.slug === e.target.value);
                setCategoria(cat ?? null);
              }}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-red-400 bg-white"
            >
              <option value="">Todos los sectores</option>
              {JOB_CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.icono} {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Categorías como grid visual (alternativa rápida) */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-gray-500 mb-2">
            O selecciona un sector rápido:
          </label>
          <div className="flex flex-wrap gap-2">
            {JOB_CATEGORIES.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => setCategoria(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  categoria?.slug === cat.slug
                    ? "bg-red-600 text-white shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-red-50 hover:text-red-700"
                }`}
              >
                <span>{cat.icono}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Info del sector seleccionado */}
        {categoria && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{categoria.icono}</span>
                <div>
                  <h3 className="font-bold text-gray-800">{categoria.label}</h3>
                  <p className="text-sm text-gray-600">{categoria.description}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-xs text-gray-500">Salario ref.</div>
                <div className="font-bold text-green-700">
                  {fmt(categoria.salarioMin)} – {fmt(categoria.salarioMax)}
                </div>
                <div className="text-xs text-gray-400">/mes bruto</div>
              </div>
            </div>
          </div>
        )}

        {/* Filtros avanzados */}
        <div className="bg-gray-50 rounded-xl p-4 mb-5">
          <div className="text-xs font-semibold text-gray-500 mb-3">⚙️ Filtros</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

            {/* Tipo contrato */}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Contrato</label>
              <select
                value={tipoContrato}
                onChange={(e) => setTipoContrato(e.target.value as TipoContrato)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"
              >
                <option value="todos">Todos</option>
                <option value="fijo">Indefinido</option>
                <option value="temporal">Temporal</option>
              </select>
            </div>

            {/* ETT vs directo */}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Tipo</label>
              <select
                value={modalidad}
                onChange={(e) => setModalidad(e.target.value as Modalidad)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white"
              >
                <option value="todos">Todos</option>
                <option value="directo">Empresa directa</option>
                <option value="ett">ETT / Agencia</option>
              </select>
            </div>

            {/* Con contacto */}
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={soloConContacto}
                  onChange={(e) => setSoloConContacto(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">Con contacto directo</span>
              </label>
            </div>

            {/* Con salario */}
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={soloConSalario}
                  onChange={(e) => setSoloConSalario(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">Con salario visible</span>
              </label>
            </div>
          </div>
        </div>

        {/* Botón buscar */}
        <button
          onClick={buscar}
          disabled={loading || (!busquedaLibre && !categoria)}
          className={`w-full font-bold py-4 rounded-xl text-base transition-all flex items-center justify-center gap-2 ${
            loading || (!busquedaLibre && !categoria)
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-200"
          }`}
        >
          {loading ? (
            <>
              <span className="animate-spin">⏳</span>
              <span>Buscando en 10+ fuentes...</span>
            </>
          ) : (
            <>
              <span>🔍</span>
              <span>Buscar trabajos reales</span>
            </>
          )}
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-red-700">❌ {error}</p>
        </div>
      )}

      {/* RESULTADOS */}
      {hasBuscado && !loading && (
        <div className="space-y-6">

          {/* Stats de resultados */}
          <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-2xl font-bold text-gray-800">{jobsFiltrados.length}</span>
              <span className="text-gray-500 ml-2">ofertas encontradas</span>
              {jobsFiltrados.length !== totalResults && (
                <span className="text-gray-400 text-sm ml-2">
                  ({totalResults} antes de filtrar)
                </span>
              )}
            </div>

            {/* Fuentes */}
            <div className="flex flex-wrap gap-2">
              {Object.entries(sources)
                .filter(([, count]) => count > 0)
                .map(([source, count]) => (
                  <span
                    key={source}
                    className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600"
                  >
                    {source}: {count}
                  </span>
                ))}
            </div>
          </div>

          {/* Lista de trabajos */}
          {jobsFiltrados.length === 0 ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center">
              <p className="text-yellow-800 text-lg mb-2">
                No se encontraron ofertas con estos filtros
              </p>
              <p className="text-yellow-700 text-sm">
                Prueba a ampliar tu búsqueda o quitar algunos filtros
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {jobsPaginados.map((job, idx) => (
                <div
                  key={`${job.url}-${idx}`}
                  className="bg-white border border-gray-100 rounded-xl p-4 hover:shadow-md hover:border-gray-200 transition-all"
                >
                  <div className="flex items-start gap-4">

                    {/* Contenido principal */}
                    <div className="flex-1 min-w-0">

                      {/* Header: título + badges */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-800 text-lg leading-tight">
                            {job.titleEs || job.title}
                          </h3>
                          {job.titleEs && job.title !== job.titleEs && (
                            <p className="text-sm text-gray-400 truncate">{job.title}</p>
                          )}
                        </div>

                        {/* Badges */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${sourceColor(job.source)}`}>
                            {job.source}
                          </span>
                          {job.isEtt && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-800">
                              ETT
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Empresa + ubicación */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 mb-2">
                        <span className="font-medium">{job.company || "Empresa confidencial"}</span>
                        <span className="flex items-center gap-1">
                          <span>📍</span> {job.location}
                        </span>
                        {job.pubDate && (
                          <span className="text-gray-400">{formatDate(job.pubDate)}</span>
                        )}
                      </div>

                      {/* Info extra: salario, contrato, idiomas */}
                      <div className="flex flex-wrap gap-2 mb-2">
                        {job.salary && (
                          <span className="text-xs px-2 py-1 rounded-lg bg-green-50 text-green-700 font-medium">
                            💰 {job.salary}
                          </span>
                        )}
                        {job.contractType && (
                          <span className="text-xs px-2 py-1 rounded-lg bg-blue-50 text-blue-700">
                            📋 {job.contractType}
                          </span>
                        )}
                        {job.workload && (
                          <span className="text-xs px-2 py-1 rounded-lg bg-purple-50 text-purple-700">
                            ⏰ {job.workload}
                          </span>
                        )}
                        {job.languageRequired && (
                          <span className="text-xs px-2 py-1 rounded-lg bg-amber-50 text-amber-700">
                            🗣️ {job.languageRequired}
                          </span>
                        )}
                        {job.sectorEs && (
                          <span className="text-xs px-2 py-1 rounded-lg bg-gray-100 text-gray-600">
                            {job.sectorEs}
                          </span>
                        )}
                      </div>

                      {/* Descripción */}
                      <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                        {job.description}
                      </p>

                      {/* CONTACTO DIRECTO - Lo más importante */}
                      {(job.applyEmail || job.applyPhone || job.companyWebsite) && (
                        <div className="bg-green-50 border border-green-100 rounded-lg p-3 mb-3">
                          <div className="text-xs font-semibold text-green-800 mb-2">
                            ✅ Contacto directo disponible:
                          </div>
                          <div className="flex flex-wrap gap-3">
                            {job.applyEmail && (
                              <a
                                href={`mailto:${job.applyEmail}`}
                                className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-900 font-medium"
                              >
                                <span>📧</span>
                                <span className="underline">{job.applyEmail}</span>
                              </a>
                            )}
                            {job.applyPhone && (
                              <a
                                href={`tel:${job.applyPhone.replace(/\s/g, "")}`}
                                className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-900 font-medium"
                              >
                                <span>📞</span>
                                <span className="underline">{job.applyPhone}</span>
                              </a>
                            )}
                            {job.companyWebsite && (
                              <a
                                href={job.companyWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm text-green-700 hover:text-green-900 font-medium"
                              >
                                <span>🌐</span>
                                <span className="underline">Web empresa</span>
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Requisitos (expandible) */}
                      {job.requirements && job.requirements.length > 0 && (
                        <div className="mb-3">
                          <button
                            onClick={() => setExpandedJob(expandedJob === job.url ? null : job.url)}
                            className="text-xs text-gray-500 hover:text-red-600 flex items-center gap-1"
                          >
                            <span>{expandedJob === job.url ? "▼" : "▶"}</span>
                            <span>Ver requisitos ({job.requirements.length})</span>
                          </button>
                          {expandedJob === job.url && (
                            <ul className="mt-2 space-y-1 text-sm text-gray-600 pl-4">
                              {job.requirements.map((req, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-gray-400">•</span>
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      {/* Acciones */}
                      <div className="flex items-center gap-3">
                        <a
                          href={job.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                        >
                          <span>Ver oferta completa</span>
                          <span>→</span>
                        </a>
                        <button
                          onClick={() => toggleFavorito(job.url)}
                          className={`p-2 rounded-lg border transition-all ${
                            favoritos.has(job.url)
                              ? "border-red-300 bg-red-50 text-red-600"
                              : "border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-500"
                          }`}
                        >
                          {favoritos.has(job.url) ? "❤️" : "🤍"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paginación */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-center gap-2 py-4">
              <button
                onClick={() => setPagina(p => Math.max(1, p - 1))}
                disabled={pagina === 1}
                className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ← Anterior
              </button>
              <span className="px-4 py-2 text-gray-600">
                Página {pagina} de {totalPaginas}
              </span>
              <button
                onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))}
                disabled={pagina === totalPaginas}
                className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Siguiente →
              </button>
            </div>
          )}

          {/* Tips */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
            <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2">
              <span>💡</span>
              <span>Consejos para tu búsqueda</span>
            </h3>
            <ul className="space-y-2 text-sm text-blue-700">
              <li className="flex items-start gap-2">
                <span className="text-blue-500">✓</span>
                <span><strong>Contacta directamente</strong> a las empresas con email o teléfono visible — es más rápido que a través de portales.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">✓</span>
                <span><strong>Regístrate en ETTs</strong> (Adecco, Randstad, Manpower) — contratan miles de trabajadores en Suiza cada mes.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">✓</span>
                <span><strong>Responde rápido</strong> — las buenas ofertas en Suiza se cierran en 1-2 semanas.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">✓</span>
                <span><strong>CV en formato europeo</strong> — máximo 2 páginas, sin foto obligatoria, destaca tu experiencia relevante.</span>
              </li>
            </ul>
          </div>

          {/* CTAs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              href="/herramientas/cv-suizo"
              className="bg-white border border-gray-100 rounded-xl p-5 flex items-center gap-4 hover:shadow-md hover:border-green-200 transition-all group"
            >
              <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-2xl">
                📄
              </div>
              <div>
                <div className="font-bold text-gray-800 group-hover:text-green-700">
                  Genera tu CV suizo
                </div>
                <div className="text-sm text-gray-500">
                  Formato profesional adaptado a Suiza
                </div>
              </div>
            </Link>
            <Link
              href="/herramientas/salario-neto"
              className="bg-white border border-gray-100 rounded-xl p-5 flex items-center gap-4 hover:shadow-md hover:border-blue-200 transition-all group"
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-2xl">
                💰
              </div>
              <div>
                <div className="font-bold text-gray-800 group-hover:text-blue-700">
                  Calcula tu salario neto
                </div>
                <div className="text-sm text-gray-500">
                  Descubre cuánto cobrarás realmente
                </div>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Estado inicial (antes de buscar) */}
      {!hasBuscado && !loading && (
        <div className="bg-gray-50 rounded-2xl p-8 text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Busca entre miles de ofertas reales
          </h2>
          <p className="text-gray-600 max-w-lg mx-auto mb-6">
            Agregamos ofertas de <strong>jobs.ch</strong>, <strong>LinkedIn</strong>, <strong>Indeed</strong>,
            <strong>JobScout24</strong>, <strong>Jobup</strong>, <strong>job-room</strong> y más.
            Incluye contacto directo cuando está disponible.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {["jobs.ch", "LinkedIn", "Indeed", "JobScout24", "Jobup", "job-room", "Adzuna", "Tempservice", "tempoX"].map(s => (
              <span key={s} className="text-xs px-3 py-1 rounded-full bg-white border border-gray-200 text-gray-600">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
