// Client-safe: no server-side imports, no secret keys
export const PLANS = {
  premium: {
    name: "Premium",
    price_chf: 9,
    features: [
      "Comparador de salario neto en los 26 cantones a la vez",
      "Ranking de cantones y ahorro anual si te mudas al mejor",
      "Soporte prioritario por email",
      "Ayudas a que las guías y herramientas sigan siendo gratis",
    ],
    highlight: "Descubre en qué cantón te quedaría más sueldo neto",
  },
} as const;

export type PlanKey = keyof typeof PLANS;
