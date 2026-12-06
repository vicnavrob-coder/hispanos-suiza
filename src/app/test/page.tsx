"use client";

import { useState } from "react";
import Link from "next/link";

type Pregunta = {
  id: number;
  texto: string;
  opciones: { texto: string; puntos: number }[];
};

const PREGUNTAS: Pregunta[] = [
  {
    id: 1,
    texto: "¿Tienes algún nivel de alemán, francés o italiano?",
    opciones: [
      { texto: "Sí, hablo uno de ellos con fluidez (B2+)", puntos: 10 },
      { texto: "Tengo nivel intermedio (A2-B1)", puntos: 7 },
      { texto: "Solo básico (A1)", puntos: 4 },
      { texto: "No, solo hablo español/inglés", puntos: 2 },
    ],
  },
  {
    id: 2,
    texto: "¿Cuántos ahorros tienes disponibles para la mudanza?",
    opciones: [
      { texto: "Más de 15.000€", puntos: 10 },
      { texto: "Entre 8.000€ y 15.000€", puntos: 8 },
      { texto: "Entre 3.000€ y 8.000€", puntos: 5 },
      { texto: "Menos de 3.000€", puntos: 2 },
    ],
  },
  {
    id: 3,
    texto: "¿Tienes experiencia laboral en tu sector?",
    opciones: [
      { texto: "Más de 5 años de experiencia", puntos: 10 },
      { texto: "Entre 2 y 5 años", puntos: 8 },
      { texto: "Menos de 2 años", puntos: 5 },
      { texto: "Recién graduado / sin experiencia", puntos: 3 },
    ],
  },
  {
    id: 4,
    texto: "¿Tu profesión tiene demanda en Suiza?",
    opciones: [
      { texto: "Sí, alta demanda (IT, sanidad, construcción)", puntos: 10 },
      { texto: "Demanda media (hostelería, logística)", puntos: 7 },
      { texto: "No estoy seguro", puntos: 4 },
      { texto: "Probablemente no (sector muy específico)", puntos: 2 },
    ],
  },
  {
    id: 5,
    texto: "¿Tienes título universitario o formación profesional homologable?",
    opciones: [
      { texto: "Sí, título universitario", puntos: 10 },
      { texto: "FP / título técnico", puntos: 8 },
      { texto: "Cursos y certificaciones", puntos: 5 },
      { texto: "Sin formación formal", puntos: 3 },
    ],
  },
  {
    id: 6,
    texto: "¿Cómo manejas la incertidumbre y los cambios?",
    opciones: [
      { texto: "Me adapto muy bien, me gusta el cambio", puntos: 10 },
      { texto: "Me cuesta al principio pero me adapto", puntos: 7 },
      { texto: "Prefiero la estabilidad", puntos: 4 },
      { texto: "Me genera mucha ansiedad", puntos: 2 },
    ],
  },
  {
    id: 7,
    texto: "¿Tienes red de contactos o conocidos en Suiza?",
    opciones: [
      { texto: "Sí, familia o amigos cercanos", puntos: 10 },
      { texto: "Algunos contactos profesionales", puntos: 7 },
      { texto: "Conozco gente por internet", puntos: 4 },
      { texto: "No conozco a nadie", puntos: 2 },
    ],
  },
  {
    id: 8,
    texto: "¿Estás dispuesto a empezar con un trabajo temporal o por debajo de tu nivel?",
    opciones: [
      { texto: "Sí, haré lo que haga falta para empezar", puntos: 10 },
      { texto: "Temporalmente sí, máximo 6 meses", puntos: 7 },
      { texto: "Preferiría no, pero si no hay opción...", puntos: 4 },
      { texto: "No, solo aceptaría mi nivel profesional", puntos: 2 },
    ],
  },
  {
    id: 9,
    texto: "¿Cómo afrontas el frío y los inviernos largos?",
    opciones: [
      { texto: "Me encanta el frío, no es problema", puntos: 10 },
      { texto: "Me adapto bien con la ropa adecuada", puntos: 8 },
      { texto: "No me gusta pero lo aguantaría", puntos: 5 },
      { texto: "Odio el frío, necesito sol", puntos: 2 },
    ],
  },
  {
    id: 10,
    texto: "¿Has investigado sobre el coste de vida y los trámites en Suiza?",
    opciones: [
      { texto: "Sí, tengo todo muy claro", puntos: 10 },
      { texto: "He leído bastante pero aún tengo dudas", puntos: 7 },
      { texto: "Algo he visto por encima", puntos: 4 },
      { texto: "No, aún no he investigado mucho", puntos: 2 },
    ],
  },
];

type Resultado = {
  rango: [number, number];
  titulo: string;
  emoji: string;
  mensaje: string;
  color: string;
  recomendacion: string;
};

const RESULTADOS: Resultado[] = [
  {
    rango: [0, 40],
    titulo: "Necesitas prepararte más",
    emoji: "🎓",
    mensaje: "Tienes ganas pero te faltan algunos elementos clave. No te desanimes — con preparación todo es posible.",
    color: "bg-yellow-100 text-yellow-800 border-yellow-300",
    recomendacion: "Te recomendamos empezar por estudiar alemán y ahorrar más antes de dar el paso. Nuestra checklist te ayudará.",
  },
  {
    rango: [41, 60],
    titulo: "Vas por buen camino",
    emoji: "🚀",
    mensaje: "Tienes buena base pero hay áreas que mejorar. Con 3-6 meses de preparación podrías estar listo.",
    color: "bg-blue-100 text-blue-800 border-blue-300",
    recomendacion: "Enfócate en mejorar el idioma y ampliar tu red de contactos. Nuestras guías te ayudarán.",
  },
  {
    rango: [61, 80],
    titulo: "¡Estás muy preparado!",
    emoji: "💪",
    mensaje: "Tienes casi todos los ingredientes para triunfar en Suiza. Solo necesitas afinar algunos detalles.",
    color: "bg-green-100 text-green-800 border-green-300",
    recomendacion: "Es buen momento para empezar a buscar trabajo y preparar la documentación.",
  },
  {
    rango: [81, 100],
    titulo: "¡Suiza te espera!",
    emoji: "🇨🇭",
    mensaje: "Estás en una posición excelente para emigrar. Tienes idiomas, ahorros, experiencia y mentalidad.",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
    recomendacion: "Empieza a aplicar a ofertas y prepara tu mudanza. La checklist te ayudará con los trámites.",
  },
];

export default function TestPage() {
  const [preguntaActual, setPreguntaActual] = useState(0);
  const [respuestas, setRespuestas] = useState<number[]>([]);
  const [mostrarResultado, setMostrarResultado] = useState(false);
  const [email, setEmail] = useState("");
  const [nombre, setNombre] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [emailEnviado, setEmailEnviado] = useState(false);

  const pregunta = PREGUNTAS[preguntaActual];
  const progreso = ((preguntaActual + 1) / PREGUNTAS.length) * 100;

  const handleRespuesta = (puntos: number) => {
    const nuevasRespuestas = [...respuestas, puntos];
    setRespuestas(nuevasRespuestas);

    if (preguntaActual < PREGUNTAS.length - 1) {
      setPreguntaActual(preguntaActual + 1);
    } else {
      setMostrarResultado(true);
    }
  };

  const puntuacionTotal = respuestas.reduce((sum, p) => sum + p, 0);
  const resultado = RESULTADOS.find(
    (r) => puntuacionTotal >= r.rango[0] && puntuacionTotal <= r.rango[1]
  ) || RESULTADOS[0];

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);

    try {
      await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          nombre: nombre.trim(),
          origen: "test-suiza",
          puntuacion: puntuacionTotal,
        }),
      });
      setEmailEnviado(true);
    } catch {
      // Silently fail
    } finally {
      setEnviando(false);
    }
  };

  const reiniciar = () => {
    setPreguntaActual(0);
    setRespuestas([]);
    setMostrarResultado(false);
    setEmail("");
    setNombre("");
    setEmailEnviado(false);
  };

  if (mostrarResultado) {
    return (
      <main className="min-h-screen bg-[#F8F6F3] py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className={`rounded-2xl p-8 border-2 ${resultado.color} mb-8`}>
            <div className="text-center">
              <div className="text-6xl mb-4">{resultado.emoji}</div>
              <h1 className="text-2xl font-bold mb-2">{resultado.titulo}</h1>
              <div className="text-4xl font-bold mb-4">{puntuacionTotal}/100 puntos</div>
              <p className="text-lg mb-4">{resultado.mensaje}</p>
              <p className="text-sm opacity-80">{resultado.recomendacion}</p>
            </div>
          </div>

          {!emailEnviado ? (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 text-center">
                📧 Recibe tu resultado detallado + guía personalizada
              </h2>
              <form onSubmit={handleSubmitEmail} className="space-y-4">
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Tu nombre"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-[#C8102E] focus:outline-none"
                  required
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-[#C8102E] focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full bg-[#C8102E] text-white py-3 rounded-lg font-bold hover:bg-[#a00d24] transition disabled:opacity-50"
                >
                  {enviando ? "Enviando..." : "📥 Recibir mi guía personalizada"}
                </button>
              </form>
              <p className="text-xs text-gray-500 text-center mt-3">
                Sin spam. Te enviaremos recursos adaptados a tu situación.
              </p>
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
              <div className="text-4xl mb-3">✅</div>
              <h2 className="text-lg font-bold text-green-800 mb-2">¡Email enviado!</h2>
              <p className="text-green-700">Revisa tu bandeja de entrada.</p>
            </div>
          )}

          <div className="mt-8 text-center space-y-4">
            <button
              onClick={reiniciar}
              className="text-[#C8102E] font-semibold hover:underline"
            >
              🔄 Hacer el test de nuevo
            </button>

            <div className="flex gap-4 justify-center">
              <Link
                href="/recursos/checklist-emigrar"
                className="bg-white border border-gray-300 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 transition"
              >
                📥 Descargar checklist
              </Link>
              <Link
                href="/herramientas/salario-neto"
                className="bg-white border border-gray-300 px-6 py-2 rounded-lg font-semibold hover:bg-gray-50 transition"
              >
                💰 Calcular salario
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F6F3]">
      {/* Hero */}
      <section className="bg-gradient-to-b from-[#0A0A0A] to-[#1a1a1a] text-white py-10">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="text-4xl mb-3">🇨🇭</div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2" style={{ fontFamily: "var(--font-playfair)" }}>
            ¿Estás listo para emigrar a Suiza?
          </h1>
          <p className="text-gray-300">
            Responde 10 preguntas y descubre tu nivel de preparación
          </p>
        </div>
      </section>

      {/* Progreso */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Pregunta {preguntaActual + 1} de {PREGUNTAS.length}</span>
          <span>{Math.round(progreso)}%</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#C8102E] transition-all duration-300"
            style={{ width: `${progreso}%` }}
          />
        </div>
      </div>

      {/* Pregunta */}
      <section className="max-w-2xl mx-auto px-4 pb-12">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h2 className="text-xl font-bold mb-6 text-center">
            {pregunta.texto}
          </h2>

          <div className="space-y-3">
            {pregunta.opciones.map((opcion, index) => (
              <button
                key={index}
                onClick={() => handleRespuesta(opcion.puntos)}
                className="w-full p-4 text-left rounded-lg border-2 border-gray-200 hover:border-[#C8102E] hover:bg-red-50 transition"
              >
                {opcion.texto}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
