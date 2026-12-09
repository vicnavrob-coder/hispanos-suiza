"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { generateSwissCV } from "@/lib/cv-generator";
import type { CVData, ExperienciaLaboral, Formacion, Idioma, Referencia } from "@/types/cv";
import { NIVELES_IDIOMA, CANTONES } from "@/types/cv";

type Step = "personal" | "experiencia" | "formacion" | "idiomas" | "extras" | "preview";

const STEPS = [
  { id: "personal", label: "Datos Personales", icon: "👤" },
  { id: "experiencia", label: "Experiencia", icon: "💼" },
  { id: "formacion", label: "Formación", icon: "🎓" },
  { id: "idiomas", label: "Idiomas & Habilidades", icon: "🗣️" },
  { id: "extras", label: "Extras", icon: "✨" },
  { id: "preview", label: "Previsualizar", icon: "👁️" },
];

const CV_USAGE_KEY = "hispanos_cv_usage_count";

export default function CVGeneratorClient() {
  const { data: session, status } = useSession();
  const [currentStep, setCurrentStep] = useState<Step>("personal");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [cvData, setCvData] = useState<CVData>({
    nombre: "",
    apellidos: "",
    fechaNacimiento: "",
    nacionalidad: "",
    email: "",
    telefono: "",
    direccion: "",
    ciudad: "",
    canton: "Zürich",
    objetivoProfesional: "",
    experiencia: [],
    formacion: [],
    idiomas: [],
    habilidades: [],
  });

  const updateData = (field: keyof CVData, value: any) => {
    setCvData(prev => ({ ...prev, [field]: value }));
  };

  // Check if user needs to pay
  const getCVUsageCount = (): number => {
    if (typeof window === "undefined") return 0;
    const count = localStorage.getItem(CV_USAGE_KEY);
    return count ? parseInt(count, 10) : 0;
  };

  const incrementCVUsage = () => {
    if (typeof window === "undefined") return;
    const currentCount = getCVUsageCount();
    localStorage.setItem(CV_USAGE_KEY, String(currentCount + 1));
  };

  const isFirstCV = () => getCVUsageCount() === 0;

  /** Registro anónimo de uso (sin datos personales) para el panel de administración. */
  const registrarUsoCV = (evento: string) => {
    fetch("/api/herramientas/uso", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ herramienta: "generador-cv", evento }),
      keepalive: true,
    }).catch(() => {});
  };

  const handleDownloadClick = () => {
    // Usuario premium: CVs ilimitados
    if (session?.user?.isPremium) {
      downloadPDF();
      registrarUsoCV("generado-premium");
      return;
    }

    // Usuario no premium: primer CV gratis, luego necesita premium
    if (isFirstCV()) {
      downloadPDF();
      incrementCVUsage();
      registrarUsoCV("generado-gratis");
    } else {
      // Mostrar modal para upgrade a premium
      setShowUpgradeModal(true);
      registrarUsoCV("limite-alcanzado");
    }
  };

  const downloadPDF = () => {
    const pdf = generateSwissCV(cvData);
    pdf.save(`CV_${cvData.nombre}_${cvData.apellidos}_Swiss.pdf`);
  };

  const handleUpgrade = async () => {
    if (!session?.user?.email) {
      alert("Por favor, inicia sesión primero");
      window.location.href = "/auth/signin?callbackUrl=" + encodeURIComponent(window.location.href);
      return;
    }

    setIsProcessingPayment(true);
    registrarUsoCV("pago-iniciado");

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session.user.email,
          nombre: session.user.name || cvData.nombre + " " + cvData.apellidos,
          plan: "premium",
          returnUrl: window.location.href,
        }),
      });

      const data = await response.json();

      if (data.url) {
        // Redirect to Stripe checkout
        window.location.href = data.url;
      } else {
        throw new Error(data.error || "Error al crear la sesión de pago");
      }
    } catch (error) {
      console.error("Payment error:", error);
      alert("Error al procesar el pago. Por favor, intenta de nuevo.");
      setIsProcessingPayment(false);
    }
  };

  // Check for payment success
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("payment") === "success") {
      // Payment successful, allow download and increment usage
      downloadPDF();
      incrementCVUsage();
      registrarUsoCV("generado-tras-pago");
      // Clean URL
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const stepIndex = STEPS.findIndex(s => s.id === currentStep);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8F6F3] to-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#2C3E50] to-[#34495E] text-white">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <Link href="/herramientas" className="text-white/80 hover:text-white text-sm mb-4 inline-block">
            ← Volver a herramientas
          </Link>
          <h1 className="text-4xl font-bold mb-3">Generador de CV Suizo</h1>
          <p className="text-white/90 text-lg">
            Crea tu CV profesional en formato suizo en minutos
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between py-6">
            {STEPS.map((step, idx) => (
              <div key={step.id} className="flex items-center flex-1">
                <button
                  onClick={() => setCurrentStep(step.id as Step)}
                  className={`flex items-center space-x-2 ${
                    idx <= stepIndex ? "text-[#3498DB]" : "text-gray-400"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                      step.id === currentStep
                        ? "bg-[#3498DB] text-white"
                        : idx < stepIndex
                        ? "bg-[#3498DB]/20 text-[#3498DB]"
                        : "bg-gray-200 text-gray-400"
                    }`}
                  >
                    {step.icon}
                  </div>
                  <span className="hidden md:inline text-sm font-medium">{step.label}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className={`flex-1 h-1 mx-2 ${idx < stepIndex ? "bg-[#3498DB]" : "bg-gray-200"}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {currentStep === "personal" && (
            <PersonalDataStep cvData={cvData} updateData={updateData} />
          )}

          {currentStep === "experiencia" && (
            <ExperienciaStep cvData={cvData} updateData={updateData} />
          )}

          {currentStep === "formacion" && (
            <FormacionStep cvData={cvData} updateData={updateData} />
          )}

          {currentStep === "idiomas" && (
            <IdiomasHabilidadesStep cvData={cvData} updateData={updateData} />
          )}

          {currentStep === "extras" && (
            <ExtrasStep cvData={cvData} updateData={updateData} />
          )}

          {currentStep === "preview" && (
            <PreviewStep cvData={cvData} downloadPDF={downloadPDF} />
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            {stepIndex > 0 && (
              <button
                onClick={() => setCurrentStep(STEPS[stepIndex - 1].id as Step)}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
              >
                ← Anterior
              </button>
            )}

            {stepIndex < STEPS.length - 1 ? (
              <button
                onClick={() => setCurrentStep(STEPS[stepIndex + 1].id as Step)}
                className="ml-auto px-6 py-3 bg-[#3498DB] text-white rounded-lg hover:bg-[#2980B9] transition"
              >
                Siguiente →
              </button>
            ) : (
              <button
                onClick={handleDownloadClick}
                className="ml-auto px-8 py-3 bg-gradient-to-r from-[#27AE60] to-[#229954] text-white rounded-lg hover:from-[#229954] hover:to-[#1E8449] transition font-bold"
              >
                📥 {isFirstCV() ? "Descargar CV Gratis" : "Descargar CV"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Premium Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8 relative">
            <button
              onClick={() => setShowUpgradeModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-2xl"
              disabled={isProcessingPayment}
            >
              ×
            </button>

            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <h3 className="text-3xl font-bold text-gray-800 mb-2">
                ¡Upgrade a Premium!
              </h3>
              <p className="text-gray-600 mb-4">
                Tu primer CV fue gratis. Para CVs ilimitados y todas las funciones premium:
              </p>
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl p-4 mb-6">
                <p className="text-4xl font-bold text-amber-600">
                  2,99 CHF<span className="text-lg text-gray-500">/mes</span>
                </p>
                <p className="text-sm text-gray-600 mt-1">Cancela cuando quieras</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 text-left">
                <h4 className="font-bold text-gray-800 mb-3">Con Premium obtienes:</h4>
                <div className="space-y-2 text-sm text-gray-700">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span><strong>CVs ilimitados</strong> (ahorra 6,99 CHF por CV)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Comparador de salarios en 26 cantones</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Comparador de 16 ciudades suizas</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Búsquedas ilimitadas de salarios</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Exportar informes PDF ilimitados</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Consejos personalizados de ahorro</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Soporte prioritario</span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleUpgrade}
                disabled={isProcessingPayment}
                className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:from-amber-600 hover:to-orange-600 transition font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                {isProcessingPayment ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Procesando...
                  </span>
                ) : (
                  `Suscribirme a Premium - 2,99 CHF/mes →`
                )}
              </button>

              <p className="text-xs text-gray-500 mt-4">
                Pago seguro con Stripe. Cancela cuando quieras. Sin compromisos.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// STEP COMPONENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function PersonalDataStep({ cvData, updateData }: any) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Datos Personales</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Nombre *</label>
          <input
            type="text"
            value={cvData.nombre}
            onChange={(e) => updateData("nombre", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Ej: Juan"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Apellidos *</label>
          <input
            type="text"
            value={cvData.apellidos}
            onChange={(e) => updateData("apellidos", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Ej: García Martínez"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Nacimiento *</label>
          <input
            type="date"
            value={cvData.fechaNacimiento}
            onChange={(e) => updateData("fechaNacimiento", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Nacionalidad *</label>
          <input
            type="text"
            value={cvData.nacionalidad}
            onChange={(e) => updateData("nacionalidad", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Ej: Española"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
          <input
            type="email"
            value={cvData.email}
            onChange={(e) => updateData("email", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono *</label>
          <input
            type="tel"
            value={cvData.telefono}
            onChange={(e) => updateData("telefono", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="+41 XX XXX XX XX"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Dirección *</label>
          <input
            type="text"
            value={cvData.direccion}
            onChange={(e) => updateData("direccion", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Ej: Bahnhofstrasse 123"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Ciudad *</label>
          <input
            type="text"
            value={cvData.ciudad}
            onChange={(e) => updateData("ciudad", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Ej: Zürich"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Cantón *</label>
          <select
            value={cvData.canton}
            onChange={(e) => updateData("canton", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
          >
            {CANTONES.map(canton => (
              <option key={canton} value={canton}>{canton}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            LinkedIn (opcional)
          </label>
          <input
            type="url"
            value={cvData.linkedinUrl || ""}
            onChange={(e) => updateData("linkedinUrl", e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="https://linkedin.com/in/tu-perfil"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Foto de perfil (opcional, recomendado para CVs suizos)
          </label>
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    // Verificar tamaño (máx 2MB)
                    if (file.size > 2 * 1024 * 1024) {
                      alert("La imagen es demasiado grande. Máximo 2MB.");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      updateData("foto", reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Formato JPG o PNG. Tamaño máximo 2MB. Foto profesional tipo pasaporte.
              </p>
            </div>
            {cvData.foto && (
              <div className="relative">
                <img
                  src={cvData.foto}
                  alt="Preview"
                  className="w-24 h-24 object-cover rounded-lg border-2 border-gray-300"
                />
                <button
                  onClick={() => updateData("foto", "")}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                >
                  ×
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Objetivo Profesional *
          </label>
          <textarea
            value={cvData.objetivoProfesional}
            onChange={(e) => updateData("objetivoProfesional", e.target.value)}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#3498DB] focus:border-transparent"
            placeholder="Profesional con X años de experiencia en... buscando oportunidades en..."
          />
        </div>
      </div>
    </div>
  );
}

function ExperienciaStep({ cvData, updateData }: any) {
  const [experiences, setExperiences] = useState<ExperienciaLaboral[]>(cvData.experiencia);

  const addExperience = () => {
    const newExp: ExperienciaLaboral = {
      puesto: "",
      empresa: "",
      ubicacion: "",
      fechaInicio: "",
      fechaFin: "",
      descripcion: "",
      logros: [],
    };
    const updated = [...experiences, newExp];
    setExperiences(updated);
    updateData("experiencia", updated);
  };

  const updateExperience = (index: number, field: keyof ExperienciaLaboral, value: any) => {
    const updated = [...experiences];
    updated[index] = { ...updated[index], [field]: value };
    setExperiences(updated);
    updateData("experiencia", updated);
  };

  const removeExperience = (index: number) => {
    const updated = experiences.filter((_, i) => i !== index);
    setExperiences(updated);
    updateData("experiencia", updated);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Experiencia Profesional</h2>

      {experiences.map((exp, idx) => (
        <div key={idx} className="mb-8 p-6 bg-gray-50 rounded-lg relative">
          <button
            onClick={() => removeExperience(idx)}
            className="absolute top-4 right-4 text-red-500 hover:text-red-700"
          >
            ✕
          </button>

          <h3 className="font-bold text-lg mb-4">Experiencia {idx + 1}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Puesto *</label>
              <input
                type="text"
                value={exp.puesto}
                onChange={(e) => updateExperience(idx, "puesto", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Desarrollador Full Stack"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Empresa *</label>
              <input
                type="text"
                value={exp.empresa}
                onChange={(e) => updateExperience(idx, "empresa", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Google Switzerland"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Ubicación *</label>
              <input
                type="text"
                value={exp.ubicacion}
                onChange={(e) => updateExperience(idx, "ubicacion", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Zürich, Suiza"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Desde *</label>
                <input
                  type="text"
                  value={exp.fechaInicio}
                  onChange={(e) => updateExperience(idx, "fechaInicio", e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="MM/AAAA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hasta *</label>
                <input
                  type="text"
                  value={exp.fechaFin}
                  onChange={(e) => updateExperience(idx, "fechaFin", e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="MM/AAAA o Actual"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Descripción *</label>
              <textarea
                value={exp.descripcion}
                onChange={(e) => updateExperience(idx, "descripcion", e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Describe tus responsabilidades principales..."
              />
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={addExperience}
        className="w-full py-3 border-2 border-dashed border-[#3498DB] text-[#3498DB] rounded-lg hover:bg-[#3498DB]/5 transition"
      >
        + Añadir experiencia
      </button>
    </div>
  );
}

function FormacionStep({ cvData, updateData }: any) {
  const [formacion, setFormacion] = useState<Formacion[]>(cvData.formacion);

  const addFormacion = () => {
    const newForm: Formacion = {
      titulo: "",
      institucion: "",
      ubicacion: "",
      fechaInicio: "",
      fechaFin: "",
    };
    const updated = [...formacion, newForm];
    setFormacion(updated);
    updateData("formacion", updated);
  };

  const updateFormacion = (index: number, field: keyof Formacion, value: any) => {
    const updated = [...formacion];
    updated[index] = { ...updated[index], [field]: value };
    setFormacion(updated);
    updateData("formacion", updated);
  };

  const removeFormacion = (index: number) => {
    const updated = formacion.filter((_, i) => i !== index);
    setFormacion(updated);
    updateData("formacion", updated);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Formación Académica</h2>

      {formacion.map((form, idx) => (
        <div key={idx} className="mb-8 p-6 bg-gray-50 rounded-lg relative">
          <button
            onClick={() => removeFormacion(idx)}
            className="absolute top-4 right-4 text-red-500 hover:text-red-700"
          >
            ✕
          </button>

          <h3 className="font-bold text-lg mb-4">Título {idx + 1}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Título *</label>
              <input
                type="text"
                value={form.titulo}
                onChange={(e) => updateFormacion(idx, "titulo", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Máster en Ingeniería Informática"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Institución *</label>
              <input
                type="text"
                value={form.institucion}
                onChange={(e) => updateFormacion(idx, "institucion", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: ETH Zürich"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Ubicación *</label>
              <input
                type="text"
                value={form.ubicacion}
                onChange={(e) => updateFormacion(idx, "ubicacion", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Ej: Zürich, Suiza"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Desde</label>
                <input
                  type="text"
                  value={form.fechaInicio}
                  onChange={(e) => updateFormacion(idx, "fechaInicio", e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="AAAA"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hasta</label>
                <input
                  type="text"
                  value={form.fechaFin}
                  onChange={(e) => updateFormacion(idx, "fechaFin", e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="AAAA"
                />
              </div>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={addFormacion}
        className="w-full py-3 border-2 border-dashed border-[#3498DB] text-[#3498DB] rounded-lg hover:bg-[#3498DB]/5 transition"
      >
        + Añadir título
      </button>
    </div>
  );
}

function IdiomasHabilidadesStep({ cvData, updateData }: any) {
  const [idiomas, setIdiomas] = useState<Idioma[]>(cvData.idiomas);
  const [habilidades, setHabilidades] = useState<string[]>(cvData.habilidades);
  const [nuevaHabilidad, setNuevaHabilidad] = useState("");

  const addIdioma = () => {
    const updated = [...idiomas, { idioma: "", nivel: "B2" as const }];
    setIdiomas(updated);
    updateData("idiomas", updated);
  };

  const updateIdioma = (index: number, field: keyof Idioma, value: any) => {
    const updated = [...idiomas];
    updated[index] = { ...updated[index], [field]: value };
    setIdiomas(updated);
    updateData("idiomas", updated);
  };

  const removeIdioma = (index: number) => {
    const updated = idiomas.filter((_, i) => i !== index);
    setIdiomas(updated);
    updateData("idiomas", updated);
  };

  const addHabilidad = () => {
    if (nuevaHabilidad.trim()) {
      const updated = [...habilidades, nuevaHabilidad.trim()];
      setHabilidades(updated);
      updateData("habilidades", updated);
      setNuevaHabilidad("");
    }
  };

  const removeHabilidad = (index: number) => {
    const updated = habilidades.filter((_, i) => i !== index);
    setHabilidades(updated);
    updateData("habilidades", updated);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-8">Idiomas y Habilidades</h2>

      {/* Idiomas */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Idiomas</h3>

        {idiomas.map((idioma, idx) => (
          <div key={idx} className="mb-4 p-4 bg-gray-50 rounded-lg flex gap-4 items-start">
            <div className="flex-1">
              <input
                type="text"
                value={idioma.idioma}
                onChange={(e) => updateIdioma(idx, "idioma", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-2"
                placeholder="Ej: Español, Alemán, Inglés..."
              />
              <select
                value={idioma.nivel}
                onChange={(e) => updateIdioma(idx, "nivel", e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                {NIVELES_IDIOMA.map(nivel => (
                  <option key={nivel.value} value={nivel.value}>{nivel.label}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => removeIdioma(idx)}
              className="text-red-500 hover:text-red-700 mt-2"
            >
              ✕
            </button>
          </div>
        ))}

        <button
          onClick={addIdioma}
          className="w-full py-3 border-2 border-dashed border-[#3498DB] text-[#3498DB] rounded-lg hover:bg-[#3498DB]/5 transition"
        >
          + Añadir idioma
        </button>
      </div>

      {/* Habilidades */}
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-4">Habilidades Técnicas</h3>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={nuevaHabilidad}
            onChange={(e) => setNuevaHabilidad(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addHabilidad()}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
            placeholder="Ej: React, Python, SQL..."
          />
          <button
            onClick={addHabilidad}
            className="px-6 py-2 bg-[#3498DB] text-white rounded-lg hover:bg-[#2980B9]"
          >
            Añadir
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {habilidades.map((hab, idx) => (
            <div
              key={idx}
              className="px-4 py-2 bg-[#3498DB]/10 text-[#3498DB] rounded-full flex items-center gap-2"
            >
              <span>{hab}</span>
              <button
                onClick={() => removeHabilidad(idx)}
                className="text-[#3498DB] hover:text-[#2980B9]"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ExtrasStep({ cvData, updateData }: any) {
  const [intereses, setIntereses] = useState<string[]>(cvData.intereses || []);
  const [nuevoInteres, setNuevoInteres] = useState("");

  const addInteres = () => {
    if (nuevoInteres.trim()) {
      const updated = [...intereses, nuevoInteres.trim()];
      setIntereses(updated);
      updateData("intereses", updated);
      setNuevoInteres("");
    }
  };

  const removeInteres = (index: number) => {
    const updated = intereses.filter((_, i) => i !== index);
    setIntereses(updated);
    updateData("intereses", updated);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Extras (Opcional)</h2>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-800">
          💡 <strong>Tip:</strong> Los CVs suizos suelen incluir intereses personales. Esto ayuda a mostrar tu personalidad y fit cultural.
        </p>
      </div>

      <h3 className="text-xl font-bold text-gray-800 mb-4">Intereses / Hobbies</h3>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={nuevoInteres}
          onChange={(e) => setNuevoInteres(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && addInteres()}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          placeholder="Ej: Senderismo, Fotografía, Voluntariado..."
        />
        <button
          onClick={addInteres}
          className="px-6 py-2 bg-[#3498DB] text-white rounded-lg hover:bg-[#2980B9]"
        >
          Añadir
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {intereses.map((int, idx) => (
          <div
            key={idx}
            className="px-4 py-2 bg-green-100 text-green-700 rounded-full flex items-center gap-2"
          >
            <span>{int}</span>
            <button
              onClick={() => removeInteres(idx)}
              className="text-green-700 hover:text-green-900"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PreviewStep({ cvData, downloadPDF }: any) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Vista Previa</h2>

      <div className="bg-gradient-to-br from-green-50 to-blue-50 border border-green-200 rounded-lg p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="text-4xl">✅</div>
          <div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">¡Tu CV está listo!</h3>
            <p className="text-gray-700 mb-4">
              Hemos generado tu CV en formato suizo profesional. Incluye todas las secciones estándar
              que esperan los reclutadores suizos.
            </p>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>✓ Formato profesional suizo</li>
              <li>✓ Diseño limpio y minimalista</li>
              <li>✓ Estructura cronológica inversa</li>
              <li>✓ Listo para enviar</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Resumen */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="font-bold text-lg mb-4">Resumen de tu CV:</h3>

        <div className="space-y-3 text-sm">
          <div>
            <span className="font-medium">Nombre:</span> {cvData.nombre} {cvData.apellidos}
          </div>
          <div>
            <span className="font-medium">Email:</span> {cvData.email}
          </div>
          <div>
            <span className="font-medium">Teléfono:</span> {cvData.telefono}
          </div>
          <div>
            <span className="font-medium">Ubicación:</span> {cvData.ciudad}, {cvData.canton}
          </div>
          <div>
            <span className="font-medium">Experiencias:</span> {cvData.experiencia.length}
          </div>
          <div>
            <span className="font-medium">Formación:</span> {cvData.formacion.length}
          </div>
          <div>
            <span className="font-medium">Idiomas:</span> {cvData.idiomas.length}
          </div>
          <div>
            <span className="font-medium">Habilidades:</span> {cvData.habilidades.length}
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          <strong>Importante:</strong> Revisa tu CV descargado antes de enviarlo. Asegúrate de que
          toda la información es correcta y está actualizada.
        </p>
      </div>
    </div>
  );
}
