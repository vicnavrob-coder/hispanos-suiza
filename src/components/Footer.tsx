import Link from "next/link";
import NewsletterForm from "./NewsletterForm";
import { REDES, CORREO_PROYECTO, type Red } from "@/lib/redes";
import BanderaSuiza from "./BanderaSuiza";

export default function Footer() {
  return (
    <footer className="bg-[#0A0A0A] text-[#6B7280]">
      <div className="max-w-[1200px] mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Marca */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-3">
              <BanderaSuiza size={24} />
              <span
                className="text-white font-bold text-xl"
                style={{ fontFamily: "var(--font-playfair), Georgia, serif" }}
              >
                HispanosEnSuiza
              </span>
            </div>
            <p
              className="text-xs font-medium mb-4"
              style={{ color: "#C8102E", fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Hecho para la comunidad hispana
            </p>
            <p
              className="text-sm text-[#6B7280] leading-relaxed"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Información práctica en español para quien vive en Suiza o está pensando en venir: trabajo, vivienda, seguros e impuestos.
            </p>
            {/* Redes sociales y contacto (fuente única: src/lib/redes.ts) */}
            <div className="flex items-center gap-2 mt-5" aria-label="Redes sociales">
              {REDES.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${r.nombre} ${r.usuario}`}
                  title={`${r.nombre} · ${r.usuario}`}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#C8102E] text-white flex items-center justify-center transition-colors"
                >
                  <IconoRed id={r.id} />
                </a>
              ))}
            </div>
            <a href={`mailto:${CORREO_PROYECTO}`} className="block mt-3 text-xs text-[#9CA3AF] hover:text-white transition-colors break-all">
              {CORREO_PROYECTO}
            </a>
          </div>

          {/* Contenido */}
          <div>
            <h4
              className="text-white font-semibold mb-4 text-sm uppercase tracking-wider"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Contenido
            </h4>
            <ul className="space-y-3 text-sm [&_a]:text-[#A3A8B0] [&_a:hover]:text-white" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
              <li>
                <Link href="/herramientas/revisor-nominas" className="hover:text-white transition-colors">Revisor de nóminas</Link>
              </li>
              <li>
                <Link href="/productos/swiss-starter-pack" className="hover:text-white transition-colors">Swiss Starter Pack</Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
              </li>
              <li>
                <Link href="/historias-reales" className="hover:text-white transition-colors">Historias reales</Link>
              </li>
              <li>
                <Link href="/herramientas" className="hover:text-white transition-colors">Herramientas</Link>
              </li>
            </ul>
          </div>

          {/* Temas */}
          <div>
            <h4
              className="text-white font-semibold mb-4 text-sm uppercase tracking-wider"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Temas
            </h4>
            <ul className="space-y-3 text-sm [&_a]:text-[#A3A8B0] [&_a:hover]:text-white" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
              <li><Link href="/latinoamericanos" className="hover:text-white transition-colors">Emigrar desde Latinoamérica</Link></li>
              <li><Link href="/categorias/emigrar" className="hover:text-white transition-colors">Emigrar a Suiza</Link></li>
              <li><Link href="/categorias/vivienda" className="hover:text-white transition-colors">Vivienda</Link></li>
              <li><Link href="/categorias/trabajo" className="hover:text-white transition-colors">Trabajo</Link></li>
              <li><Link href="/trabajo/unia" className="hover:text-white transition-colors">UNIA — Derechos laborales</Link></li>
              <li><Link href="/trabajo/esqui-suiza" className="hover:text-white transition-colors">Trabajo en estaciones de esquí</Link></li>
              <li><Link href="/categorias/banca" className="hover:text-white transition-colors">Banca y Finanzas</Link></li>
              <li><Link href="/categorias/seguros" className="hover:text-white transition-colors">Seguros</Link></li>
            </ul>
          </div>

          {/* Guías */}
          <div>
            <h4
              className="text-white font-semibold mb-4 text-sm uppercase tracking-wider"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Guías prácticas
            </h4>
            <ul className="space-y-3 text-sm [&_a]:text-[#A3A8B0] [&_a:hover]:text-white" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
              <li><Link href="/guias/rav-paro-suiza" className="hover:text-white transition-colors">Cobrar el paro (RAV)</Link></li>
              <li><Link href="/guias/divorcio-suiza" className="hover:text-white transition-colors">Divorcio en Suiza</Link></li>
              <li><Link href="/guias/volver-espana-desde-suiza" className="hover:text-white transition-colors">Volver a España desde Suiza</Link></li>
              <li><Link href="/herramientas/seguros-medicos" className="hover:text-white transition-colors">Comparador seguros médicos</Link></li>
              <li><Link href="/herramientas/salario-neto" className="hover:text-white transition-colors">Calculadora salario neto</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4
              className="text-white font-semibold mb-4 text-sm uppercase tracking-wider"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Newsletter semanal
            </h4>
            <p
              className="text-sm text-[#6B7280] mb-4 leading-relaxed"
              style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
            >
              Guías, noticias y experiencias reales cada semana.
            </p>
            <NewsletterForm />
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="mt-12 pt-6 flex flex-col md:flex-row justify-between items-center gap-3 text-xs text-[#6B7280]"
          style={{
            borderTop: "1px solid rgba(255,255,255,0.08)",
            fontFamily: "var(--font-dm-sans), system-ui, sans-serif",
          }}
        >
          <p>© 2026 HispanosEnSuiza · Hecho en Suiza para hispanohablantes</p>
          <div className="flex gap-5">
            <Link href="/aviso-legal" className="hover:text-[#9CA3AF] transition-colors">Aviso legal</Link>
            <Link href="/privacidad" className="hover:text-[#9CA3AF] transition-colors">Privacidad</Link>
            <Link href="/cookies" className="hover:text-[#9CA3AF] transition-colors">Cookies</Link>
            <Link href="/afiliados" className="hover:text-[#9CA3AF] transition-colors">Afiliados</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function IconoRed({ id }: { id: Red["id"] }) {
  const p = { className: "w-[18px] h-[18px]", fill: "currentColor", viewBox: "0 0 24 24", "aria-hidden": true } as const;
  if (id === "facebook")
    return <svg {...p}><path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" /></svg>;
  if (id === "instagram")
    return <svg {...p}><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm4.9-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 4.6c2.4 0 2.7 0 3.7.1 2.4.1 3.6 1.3 3.7 3.7.1 1 .1 1.3.1 3.7s0 2.7-.1 3.7c-.1 2.4-1.3 3.6-3.7 3.7-1 .1-1.3.1-3.7.1s-2.7 0-3.7-.1c-2.4-.1-3.6-1.3-3.7-3.7-.1-1-.1-1.3-.1-3.7s0-2.7.1-3.7C4.7 6 5.9 4.8 8.3 4.7c1-.1 1.3-.1 3.7-.1zM12 3c-2.4 0-2.8 0-3.8.1C5 3.2 3.2 5 3.1 8.2 3 9.2 3 9.6 3 12s0 2.8.1 3.8c.1 3.2 1.9 5 5.1 5.1 1 .1 1.4.1 3.8.1s2.8 0 3.8-.1c3.2-.1 5-1.9 5.1-5.1.1-1 .1-1.4.1-3.8s0-2.8-.1-3.8C20.8 5 19 3.2 15.8 3.1 14.8 3 14.4 3 12 3z" /></svg>;
  if (id === "youtube")
    return <svg {...p}><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" /></svg>;
  return <svg {...p}><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6z" /></svg>;
}
