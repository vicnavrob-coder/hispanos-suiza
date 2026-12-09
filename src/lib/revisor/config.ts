/**
 * Interruptor de cobro del revisor laboral.
 * true  → gratis: informe completo y carta sin pagar (sin precios en la web).
 * false → resumen gratis e informe + carta por PRECIO_CHF (Stripe).
 * Víctor decide cuándo se pone a cobrar (09-dic-2026: cobro activado por Víctor).
 */
export const REVISOR_GRATIS = false;
export const PRECIO_CHF = 49;
