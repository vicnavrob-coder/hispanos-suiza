import Link from "next/link";

const F = "var(--font-dm-sans), system-ui, sans-serif";
const SERIF = "var(--font-playfair), Georgia, serif";

const CIUDADES = ["Zúrich", "Ginebra", "Basilea", "Berna", "Lausana", "Lugano", "Lucerna", "Winterthur", "San Galo", "Zug"];
const COCINAS = [
  { t: "Española", q: "restaurante español", icono: "🥘" },
  { t: "Tapas", q: "tapas bar", icono: "🍤" },
  { t: "Mexicana", q: "restaurante mexicano", icono: "🌮" },
  { t: "Argentina", q: "restaurante argentino parrilla", icono: "🥩" },
  { t: "Peruana", q: "restaurante peruano", icono: "🐟" },
  { t: "Colombiana", q: "restaurante colombiano", icono: "🫓" },
  { t: "Venezolana", q: "arepas restaurante venezolano", icono: "🫓" },
  { t: "Tienda latina", q: "tienda latina productos latinoamericanos", icono: "🛒" },
  { t: "Productos españoles", q: "tienda productos españoles", icono: "🛍️" },
];

function mapa(q: string, ciudad: string) {
  return `https://www.google.com/maps/search/${encodeURIComponent(`${q} ${ciudad} Schweiz`)}`;
}

export default function ComidaHispanaPage() {
  return (
    <div>
      <section style={{ background: "#0A0A0A" }}>
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14 text-white">
          <nav className="text-sm mb-6" style={{ fontFamily: F, color: "#9CA3AF" }}>
            <Link href="/" className="hover:underline" style={{ color: "#C7CBD1" }}>Inicio</Link> <span aria-hidden>›</span> Comida hispana
          </nav>
          <h1 className="font-black mb-4 leading-[1.1]" style={{ fontFamily: SERIF, fontSize: "clamp(2rem, 5vw, 3rem)" }}>
            Comida española y latina en Suiza
          </h1>
          <p className="max-w-2xl leading-relaxed" style={{ fontFamily: F, color: "#C7CBD1", fontSize: "1.05rem" }}>
            Elige tu ciudad y el tipo de cocina: te llevamos a Google Maps con la búsqueda hecha, con horarios, teléfonos y opiniones
            actualizadas de cada sitio.
          </p>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="space-y-4">
          {CIUDADES.map((c) => (
            <div key={c} className="bg-white rounded-2xl p-5 sm:p-6" style={{ border: "1px solid #E8E5E0" }}>
              <h2 className="font-bold text-xl mb-3" style={{ fontFamily: SERIF }}>{c}</h2>
              <div className="flex flex-wrap gap-2" style={{ fontFamily: F }}>
                {COCINAS.map((k) => (
                  <a
                    key={k.t}
                    href={mapa(k.q, c)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm transition-colors hover:bg-[#F8F6F3]"
                    style={{ border: "1px solid #E8E5E0", color: "#374151" }}
                  >
                    <span aria-hidden>{k.icono}</span> {k.t}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs" style={{ fontFamily: F, color: "#6B7280" }}>
          Los enlaces abren Google Maps en una pestaña nueva. No cobramos nada a los restaurantes ni les damos tus datos.
        </p>
      </section>

      <section style={{ background: "#ffffff", borderTop: "1px solid #E8E5E0", borderBottom: "1px solid #E8E5E0" }}>
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-bold text-2xl mb-3" style={{ fontFamily: SERIF }}>Productos de casa</h2>
            <ul className="space-y-2 text-sm leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>
              <li>· <strong>Migros, Coop y Manor</strong> tienen sección internacional con aceite de oliva, chorizo, harina de maíz o frijoles.</li>
              <li>· <strong>Tiendas latinas y españolas</strong> en las ciudades grandes: búscalas arriba con «Tienda latina» o «Productos españoles».</li>
              <li>· <strong>Aldi y Lidl</strong> traen productos españoles en sus semanas temáticas.</li>
            </ul>
          </div>
          <div className="rounded-2xl p-6" style={{ background: "#F8F6F3", border: "1px solid #E8E5E0" }}>
            <h2 className="font-bold text-xl mb-2" style={{ fontFamily: SERIF }}>¿Tienes un sitio favorito?</h2>
            <p className="text-sm mb-4 leading-relaxed" style={{ fontFamily: F, color: "#4B5563" }}>
              Estamos preparando una lista de restaurantes y tiendas recomendados por la comunidad. Cuéntanos cuál es el tuyo y por qué.
            </p>
            <a
              href="mailto:hispanosensuiza@gmail.com?subject=Restaurante%20recomendado"
              className="inline-block font-semibold px-5 py-3 rounded-full text-sm"
              style={{ background: "#C8102E", color: "#fff", fontFamily: F }}
            >
              Recomendar un sitio
            </a>
          </div>
        </div>
      </section>

      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-4" style={{ fontFamily: F }}>
        <Link href="/eventos" className="rounded-xl p-5 bg-white hover:shadow-md transition-shadow" style={{ border: "1px solid #E8E5E0" }}>
          <span className="block font-semibold" style={{ color: "#0A0A0A" }}>Eventos en Suiza →</span>
          <span className="block text-sm" style={{ color: "#6B7280" }}>Carnavales, festivales y mercadillos</span>
        </Link>
        <Link href="/blog/supermercados-baratos-suiza-donde-comprar" className="rounded-xl p-5 bg-white hover:shadow-md transition-shadow" style={{ border: "1px solid #E8E5E0" }}>
          <span className="block font-semibold" style={{ color: "#0A0A0A" }}>Supermercados baratos →</span>
          <span className="block text-sm" style={{ color: "#6B7280" }}>Dónde comprar sin pagar de más</span>
        </Link>
        <Link href="/historias-reales" className="rounded-xl p-5 bg-white hover:shadow-md transition-shadow" style={{ border: "1px solid #E8E5E0" }}>
          <span className="block font-semibold" style={{ color: "#0A0A0A" }}>Historias reales →</span>
          <span className="block text-sm" style={{ color: "#6B7280" }}>Experiencias de la comunidad</span>
        </Link>
      </section>
    </div>
  );
}
