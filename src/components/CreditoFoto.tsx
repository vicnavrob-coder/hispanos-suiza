import { FOTOS, type FotoInfo } from "@/lib/fotos";

const POR_SRC: Record<string, FotoInfo> = Object.fromEntries(
  Object.values(FOTOS as Record<string, FotoInfo>).flatMap((f) => [[f.src, f], [f.srcPeq, f]])
);

/** Datos de la foto propia (Wikimedia Commons) a partir de su ruta, o undefined si no es de las nuestras. */
export function infoFoto(src: string): FotoInfo | undefined {
  return POR_SRC[src];
}

/**
 * Crédito obligatorio de las fotos de Wikimedia Commons (autor + licencia + enlace).
 * Se coloca dentro de un contenedor con position: relative. Si la foto no es de Commons, no pinta nada.
 */
export default function CreditoFoto({ src, posicion = "abajo-derecha", enlace = true }: { src: string; posicion?: "abajo-derecha" | "arriba-derecha"; enlace?: boolean }) {
  const f = infoFoto(src);
  if (!f) return null;
  const pos = posicion === "arriba-derecha" ? "top-1.5 right-2" : "bottom-1.5 right-2";
  const clase = `absolute ${pos} z-10 max-w-[70%] truncate rounded px-1.5 py-0.5 text-[10px] leading-tight text-white/85`;
  if (!enlace) {
    // Dentro de una tarjeta que ya es un enlace: texto sin enlace (no se pueden anidar <a>)
    return <span className={clase} style={{ background: "rgba(0,0,0,0.45)" }}>Foto: {f.autor} · {f.licencia}</span>;
  }
  return (
    <a
      href={f.fuente}
      target="_blank"
      rel="noopener noreferrer license"
      className={`absolute ${pos} z-10 max-w-[70%] truncate rounded px-1.5 py-0.5 text-[10px] leading-tight text-white/85 hover:text-white`}
      style={{ background: "rgba(0,0,0,0.45)" }}
      title={`Foto: ${f.autor} · ${f.licencia} · Wikimedia Commons`}
    >
      Foto: {f.autor} · {f.licencia}
    </a>
  );
}
