"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

// Datos de coste de vida por ciudad (CHF/mes)
const CIUDADES_DATA = {
  zurich: {
    nombre: "Zürich",
    emoji: "🏔️",
    alquiler1hab: 2200,
    alquilerEstudio: 1800,
    alquilerWG: 1100,
    supermercado: 450,
    restaurante: 25,
    transporte: 87,
    seguroMedico: 420,
    gimnasio: 80,
    telefono: 50,
    internet: 55,
    ocio: 200,
  },
  ginebra: {
    nombre: "Ginebra",
    emoji: "🌊",
    alquiler1hab: 2400,
    alquilerEstudio: 1900,
    alquilerWG: 1200,
    supermercado: 480,
    restaurante: 28,
    transporte: 70,
    seguroMedico: 480,
    gimnasio: 90,
    telefono: 50,
    internet: 55,
    ocio: 220,
  },
  basilea: {
    nombre: "Basilea",
    emoji: "🏛️",
    alquiler1hab: 1800,
    alquilerEstudio: 1500,
    alquilerWG: 900,
    supermercado: 420,
    restaurante: 23,
    transporte: 88,
    seguroMedico: 400,
    gimnasio: 75,
    telefono: 50,
    internet: 55,
    ocio: 180,
  },
  berna: {
    nombre: "Berna",
    emoji: "🐻",
    alquiler1hab: 1700,
    alquilerEstudio: 1400,
    alquilerWG: 850,
    supermercado: 400,
    restaurante: 22,
    transporte: 86,
    seguroMedico: 390,
    gimnasio: 70,
    telefono: 50,
    internet: 55,
    ocio: 170,
  },
  lausana: {
    nombre: "Lausana",
    emoji: "🎓",
    alquiler1hab: 1900,
    alquilerEstudio: 1600,
    alquilerWG: 950,
    supermercado: 440,
    restaurante: 24,
    transporte: 74,
    seguroMedico: 440,
    gimnasio: 80,
    telefono: 50,
    internet: 55,
    ocio: 190,
  },
  lucerna: {
    nombre: "Lucerna",
    emoji: "🌉",
    alquiler1hab: 1800,
    alquilerEstudio: 1500,
    alquilerWG: 900,
    supermercado: 410,
    restaurante: 23,
    transporte: 80,
    seguroMedico: 380,
    gimnasio: 75,
    telefono: 50,
    internet: 55,
    ocio: 180,
  },
  zug: {
    nombre: "Zug",
    emoji: "💼",
    alquiler1hab: 2500,
    alquilerEstudio: 2000,
    alquilerWG: 1300,
    supermercado: 480,
    restaurante: 28,
    transporte: 90,
    seguroMedico: 350,
    gimnasio: 90,
    telefono: 50,
    internet: 55,
    ocio: 220,
  },
  winterthur: {
    nombre: "Winterthur",
    emoji: "🌿",
    alquiler1hab: 1600,
    alquilerEstudio: 1300,
    alquilerWG: 800,
    supermercado: 400,
    restaurante: 21,
    transporte: 85,
    seguroMedico: 390,
    gimnasio: 65,
    telefono: 50,
    internet: 55,
    ocio: 160,
  },
};

type CiudadKey = keyof typeof CIUDADES_DATA;
type TipoVivienda = "alquiler1hab" | "alquilerEstudio" | "alquilerWG";

const TIPO_VIVIENDA_LABELS: Record<TipoVivienda, string> = {
  alquiler1hab: "Piso 1 habitación",
  alquilerEstudio: "Estudio",
  alquilerWG: "Habitación compartida (WG)",
};

export default function CosteVidaPage() {
  const [ciudad, setCiudad] = useState<CiudadKey>("zurich");
  const [tipoVivienda, setTipoVivienda] = useState<TipoVivienda>("alquiler1hab");
  const [comidasFuera, setComidasFuera] = useState(4); // por semana
  const [tieneGimnasio, setTieneGimnasio] = useState(true);
  const [nivelOcio, setNivelOcio] = useState<"bajo" | "medio" | "alto">("medio");
  const [tieneAbono, setTieneAbono] = useState(true);

  const ciudadData = CIUDADES_DATA[ciudad];

  const costes = useMemo(() => {
    const ocioMultiplier = { bajo: 0.5, medio: 1, alto: 1.5 };

    const alquiler = ciudadData[tipoVivienda];
    const supermercado = ciudadData.supermercado;
    const restaurantes = comidasFuera * 4 * ciudadData.restaurante; // 4 semanas
    const transporte = tieneAbono ? ciudadData.transporte : 40; // sin abono, billetes sueltos
    const seguro = ciudadData.seguroMedico;
    const gimnasio = tieneGimnasio ? ciudadData.gimnasio : 0;
    const telefono = ciudadData.telefono;
    const internet = ciudadData.internet;
    const ocio = ciudadData.ocio * ocioMultiplier[nivelOcio];

    const total = alquiler + supermercado + restaurantes + transporte + seguro + gimnasio + telefono + internet + ocio;

    return {
      alquiler,
      supermercado,
      restaurantes,
      transporte,
      seguro,
      gimnasio,
      telefono,
      internet,
      ocio,
      total,
    };
  }, [ciudad, tipoVivienda, comidasFuera, tieneGimnasio, nivelOcio, tieneAbono, ciudadData]);

  const fmt = (n: number) => Math.round(n).toLocaleString("de-CH");

  return (
    <main className="min-h-screen bg-[#F8F6F3]">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#0A0A0A] to-[#1a1a1a] text-white py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-4xl mb-4">💰</div>
          <h1 className="text-3xl md:text-4xl font-bold mb-4" style={{ fontFamily: "var(--font-playfair)" }}>
            Calculadora de Coste de Vida en Suiza
          </h1>
          <p className="text-lg text-gray-300">
            Descubre cuánto necesitas para vivir en cada ciudad suiza. Personaliza tus gastos.
          </p>
        </div>
      </section>

      {/* Calculadora */}
      <section className="max-w-4xl mx-auto px-4 py-10">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Configuración */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4">📍 Elige tu ciudad</h2>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(CIUDADES_DATA).map(([key, data]) => (
                  <button
                    key={key}
                    onClick={() => setCiudad(key as CiudadKey)}
                    className={`p-3 rounded-lg text-left transition ${
                      ciudad === key
                        ? "bg-[#C8102E] text-white"
                        : "bg-gray-50 hover:bg-gray-100"
                    }`}
                  >
                    <span className="mr-2">{data.emoji}</span>
                    {data.nombre}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4">🏠 Tipo de vivienda</h2>
              <div className="space-y-2">
                {Object.entries(TIPO_VIVIENDA_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTipoVivienda(key as TipoVivienda)}
                    className={`w-full p-3 rounded-lg text-left transition flex justify-between items-center gap-3 ${
                      tipoVivienda === key
                        ? "bg-[#C8102E] text-white"
                        : "bg-gray-50 hover:bg-gray-100"
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-semibold whitespace-nowrap">
                      CHF {fmt(ciudadData[key as TipoVivienda])}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4">🍽️ Comidas fuera (por semana)</h2>
              <input
                type="range"
                min="0"
                max="14"
                value={comidasFuera}
                onChange={(e) => setComidasFuera(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-600 mt-2">
                <span>0 (cocino todo)</span>
                <span className="font-bold text-[#C8102E]">{comidasFuera} comidas</span>
                <span>14 (como siempre fuera)</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold mb-2">⚙️ Opciones</h2>

              <label className="flex items-center justify-between">
                <span>Abono transporte mensual</span>
                <input
                  type="checkbox"
                  checked={tieneAbono}
                  onChange={(e) => setTieneAbono(e.target.checked)}
                  className="w-5 h-5 accent-[#C8102E]"
                />
              </label>

              <label className="flex items-center justify-between">
                <span>Gimnasio</span>
                <input
                  type="checkbox"
                  checked={tieneGimnasio}
                  onChange={(e) => setTieneGimnasio(e.target.checked)}
                  className="w-5 h-5 accent-[#C8102E]"
                />
              </label>

              <div>
                <span className="block mb-2">Nivel de ocio</span>
                <div className="flex gap-2">
                  {(["bajo", "medio", "alto"] as const).map((nivel) => (
                    <button
                      key={nivel}
                      onClick={() => setNivelOcio(nivel)}
                      className={`flex-1 py-2 rounded-lg capitalize transition ${
                        nivelOcio === nivel
                          ? "bg-[#C8102E] text-white"
                          : "bg-gray-50 hover:bg-gray-100"
                      }`}
                    >
                      {nivel}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Resultados */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm sticky top-20">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">{ciudadData.emoji}</span>
                <h2 className="text-xl font-bold">Coste de vida en {ciudadData.nombre}</h2>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🏠 Alquiler</span>
                  <span className="font-semibold">CHF {fmt(costes.alquiler)}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🛒 Supermercado</span>
                  <span className="font-semibold">CHF {fmt(costes.supermercado)}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🍽️ Restaurantes</span>
                  <span className="font-semibold">CHF {fmt(costes.restaurantes)}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🚃 Transporte</span>
                  <span className="font-semibold">CHF {fmt(costes.transporte)}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🏥 Seguro médico</span>
                  <span className="font-semibold">CHF {fmt(costes.seguro)}</span>
                </div>
                {tieneGimnasio && (
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">💪 Gimnasio</span>
                    <span className="font-semibold">CHF {fmt(costes.gimnasio)}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">📱 Teléfono + Internet</span>
                  <span className="font-semibold">CHF {fmt(costes.telefono + costes.internet)}</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-gray-600">🎉 Ocio</span>
                  <span className="font-semibold">CHF {fmt(costes.ocio)}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t-2 border-[#C8102E]">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">Total mensual</span>
                  <span className="text-2xl font-bold text-[#C8102E]">
                    CHF {fmt(costes.total)}
                  </span>
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  ≈ €{fmt(costes.total * 0.95)}/mes
                </div>
              </div>

              <div className="mt-6 p-4 bg-green-50 rounded-lg">
                <div className="text-sm text-green-800">
                  <strong>Salario recomendado:</strong> CHF {fmt(costes.total * 1.3)} - {fmt(costes.total * 1.5)} brutos/mes
                </div>
                <div className="text-xs text-green-600 mt-1">
                  Para ahorrar entre 20-30% de tu sueldo
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Link
                  href="/herramientas/salario-neto"
                  className="block w-full text-center bg-[#C8102E] text-white py-3 rounded-lg font-semibold hover:bg-[#a00d24] transition"
                >
                  💰 Calcular salario neto
                </Link>
                <Link
                  href="/trabajo"
                  className="block w-full text-center border border-gray-300 py-3 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  🔍 Buscar trabajo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparativa ciudades */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-6 text-center">📊 Comparativa entre ciudades</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2">Ciudad</th>
                  <th className="text-right py-3 px-2">1 hab</th>
                  <th className="text-right py-3 px-2">Estudio</th>
                  <th className="text-right py-3 px-2">WG</th>
                  <th className="text-right py-3 px-2">Super</th>
                  <th className="text-right py-3 px-2">Seguro</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(CIUDADES_DATA).map(([key, data]) => (
                  <tr key={key} className={`border-b ${ciudad === key ? "bg-red-50" : ""}`}>
                    <td className="py-3 px-2 font-medium">
                      {data.emoji} {data.nombre}
                    </td>
                    <td className="text-right py-3 px-2">{fmt(data.alquiler1hab)}</td>
                    <td className="text-right py-3 px-2">{fmt(data.alquilerEstudio)}</td>
                    <td className="text-right py-3 px-2">{fmt(data.alquilerWG)}</td>
                    <td className="text-right py-3 px-2">{fmt(data.supermercado)}</td>
                    <td className="text-right py-3 px-2">{fmt(data.seguroMedico)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 mt-4 text-center">
            * Precios en CHF/mes. Datos actualizados a 2026. Los precios pueden variar según zona y temporada.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 bg-gradient-to-br from-[#C8102E] to-[#8B0000] text-white">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-4">¿Listo para dar el paso?</h2>
          <p className="mb-6 text-white/80">
            Descarga nuestra checklist gratuita con los 47 pasos para emigrar a Suiza.
          </p>
          <Link
            href="/recursos/checklist-emigrar"
            className="inline-block bg-white text-[#C8102E] px-8 py-3 rounded-lg font-bold hover:bg-gray-100 transition"
          >
            📥 Descargar checklist gratis
          </Link>
        </div>
      </section>
    </main>
  );
}
