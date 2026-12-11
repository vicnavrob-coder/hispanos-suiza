/**
 * El impuesto a la fuente suizo es progresivo: el porcentaje sube con el salario.
 * Las tasas por cantón de la web son una referencia relativa entre cantones (soltero, tarifa A0).
 * Este factor la ajusta según el salario. Calibrado para que Zúrich (11,8 %) dé ~9 % a 6.000 CHF/mes,
 * en línea con las tarifas publicadas. Es una estimación, no la tarifa oficial del cantón.
 */
const PUNTOS: [number, number][] = [
  [0, 0], [2000, 0.09], [3000, 0.29], [4000, 0.48], [5000, 0.64], [6000, 0.78],
  [8000, 0.99], [10000, 1.15], [15000, 1.4], [25000, 1.64],
];

export function factorProgresivo(brutoMensual: number): number {
  if (brutoMensual <= 0) return 0;
  for (let i = 1; i < PUNTOS.length; i++) {
    const [x1, y1] = PUNTOS[i];
    if (brutoMensual <= x1) {
      const [x0, y0] = PUNTOS[i - 1];
      return y0 + ((brutoMensual - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return PUNTOS[PUNTOS.length - 1][1];
}

/** Tasa efectiva estimada para un salario bruto mensual a partir de la tasa del cantón a 6.000 CHF. */
export function tasaEfectiva(tasaCanton: number, brutoMensual: number): number {
  return tasaCanton * factorProgresivo(brutoMensual);
}

/** Neto mensual estimado: AHV/IV/EO 5,3 %, paro 1,1 % (con tope), accidentes ~1 %, 2.º pilar e impuesto a la fuente. */
export function netoMensual(brutoMensual: number, tasaCanton: number): number {
  const avs = brutoMensual * 0.053;
  const paro = Math.min(brutoMensual, 148200 / 12) * 0.011;
  const accidente = brutoMensual * 0.01;
  const anual = brutoMensual * 12;
  const coordinado = anual < 22680 ? 0 : Math.max(Math.min(anual, 90720) - 26460, 3780);
  const bvg = (coordinado * 0.045) / 12;
  const base = brutoMensual - avs - paro - accidente - bvg;
  return brutoMensual - avs - paro - accidente - bvg - base * tasaEfectiva(tasaCanton, brutoMensual);
}
