"use client";

import { useEffect } from "react";

/**
 * Pide al servidor que traiga comentarios nuevos de Facebook/Instagram (una vez por visita).
 * El servidor solo sincroniza si han pasado más de 30 minutos desde la última vez.
 */
export default function SyncComentariosRedes() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("hs_sync_redes")) return;
      sessionStorage.setItem("hs_sync_redes", "1");
    } catch {}
    fetch("/api/social/sync", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}
