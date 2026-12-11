import type { PlaygroundModule, PlaygroundModuleConfig } from "@/types/playground";

export function configForType(type: PlaygroundModule["type"]): PlaygroundModuleConfig {
  switch (type) {
    case "interactive-ui":
      return { type, items: [], options: {} };
    case "api-playground":
      return { type, endpoints: [] };
    case "simulated-app":
      return {
        type,
        appKind: "ecommerce",
        currency: "USD",
        shipping: { flatCents: 0 },
        products: [],
        coupons: [],
      };
    case "data-visualization":
      return { type, columns: [], rows: [], charts: [] };
    case "guided-demo":
      return { type, steps: [] };
    case "external-sandbox":
      return { type, provider: "codepen", embedUrl: "", title: "Sandbox" };
  }
}
