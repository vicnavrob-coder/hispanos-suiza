/** Utilidades de fechas sin zona horaria (todo en días ISO). */

export function aDia(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function aIso(dia: number): string {
  return new Date(dia * 86_400_000).toISOString().slice(0, 10);
}

export function sumarDias(iso: string, n: number): string {
  return aIso(aDia(iso) + n);
}

/** Días naturales entre dos fechas, ambas incluidas. */
export function diasIncl(desde: string, hasta: string): number {
  return aDia(hasta) - aDia(desde) + 1;
}

export function fmtFecha(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** Conjunto de días (números) cubiertos por una lista de rangos. */
export function diasDeRangos(rangos: { desde: string; hasta: string }[]): Set<number> {
  const s = new Set<number>();
  for (const r of rangos) for (let d = aDia(r.desde); d <= aDia(r.hasta); d++) s.add(d);
  return s;
}

/** Agrupa días sueltos en rangos consecutivos. */
export function rangosDeDias(dias: Iterable<number>): { desde: string; hasta: string; dias: number }[] {
  const orden = [...dias].sort((a, b) => a - b);
  const out: { desde: string; hasta: string; dias: number }[] = [];
  for (const d of orden) {
    const ult = out[out.length - 1];
    if (ult && aDia(ult.hasta) === d - 1) {
      ult.hasta = aIso(d);
      ult.dias++;
    } else out.push({ desde: aIso(d), hasta: aIso(d), dias: 1 });
  }
  return out;
}

export function mesesEntre(desde: string, hasta: string): number {
  return (aDia(hasta) - aDia(desde) + 1) / 30.4375;
}
