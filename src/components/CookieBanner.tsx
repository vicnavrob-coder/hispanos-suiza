"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "hs_cookie_consent";

export type ConsentValue = "all" | "essential" | null;

export function getConsent(): ConsentValue {
  if (typeof window === "undefined") return null;
  return (localStorage.getItem(CONSENT_KEY) as ConsentValue) ?? null;
}

export function setConsent(value: "all" | "essential") {
  localStorage.setItem(CONSENT_KEY, value);
  window.dispatchEvent(new CustomEvent("hs-consent-change", { detail: value }));
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Client-only localStorage check
    if (!stored) setVisible(true);
  }, []);

  const accept = (type: "all" | "essential") => {
    setConsent(type);
    setVisible(false);

    if (type === "all") {
      // GA4 will be loaded by the analytics component listening to the event
    }
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 p-2 sm:p-4 md:p-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      role="dialog"
      aria-label="Aviso de cookies"
    >
      <div
        className="max-w-3xl mx-auto rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-2xl"
        style={{ background: "#0A0A0A", border: "1px solid rgba(255,255,255,0.12)" }}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
          <p className="flex-1 min-w-0 text-xs text-[#C7CBD1] leading-relaxed">
            <span className="text-white font-semibold">Cookies:</span> usamos las esenciales para que la web funcione y, si aceptas, Google Analytics para saber qué páginas se leen.{" "}
            <Link href="/cookies" className="underline text-[#C7CBD1] hover:text-white">Más información</Link>
          </p>
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              onClick={() => accept("essential")}
              className="px-4 rounded-lg text-sm font-semibold text-white transition-all hover:bg-white/15 active:scale-[0.98]"
              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", minHeight: "44px" }}
            >
              Solo esenciales
            </button>
            <button
              onClick={() => accept("all")}
              className="px-4 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
              style={{ background: "#C8102E", minHeight: "44px" }}
            >
              Aceptar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
