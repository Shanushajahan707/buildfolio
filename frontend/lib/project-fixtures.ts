import type { PublicProject } from "@/types/project";

export const temporaryProjects: PublicProject[] = [
  {
    id: "belles-rental-management",
    slug: "belles-rental-management",
    title: "Belles Rental Management",
    tagline: "Rental operations for a retail business, minus the spreadsheet chaos.",
    shortDescription:
      "A management system for items, bookings, availability, and customer rental workflows.",
    fullDescription:
      "Belles Rental Management brings rental inventory, bookings, availability windows, and customer workflows into one operational surface. It is designed for a real retail workflow where timing, stock condition, and customer history all matter.",
    category: "client",
    status: "live",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "Node.js", category: "backend" },
      { name: "MongoDB", category: "database" },
    ],
    accentColor: "#5eead4",
    isFeatured: true,
    displayOrder: 1,
    publishedAt: "2026-01-12T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://belles-rental.vercel.app/", kind: "live" },
      { label: "Source code", url: "https://github.com/Shanushajahan707/belles-rental", kind: "source" },
    ],
    sections: [
      {
        id: "belles-overview",
        type: "rich-text",
        title: "The problem",
        body: "Rental shops often run on spreadsheets and paper logbooks. Availability windows, deposit tracking, and customer history get lost between shifts.",
      },
      {
        id: "belles-quote",
        type: "quote",
        body: "One place for inventory, bookings, and customer history — without the spreadsheet chaos.",
      },
      {
        id: "belles-approach",
        type: "custom",
        title: "Approach",
        body: "Bookings are modeled as time windows against items, so conflicts surface before they reach the customer.",
      },
    ],
    answers: [
      {
        questionKey: "biggest-challenge",
        label: "Biggest technical challenge",
        value: "Modeling overlapping availability windows without making the query layer complex.",
      },
      {
        questionKey: "proudest-part",
        label: "Proudest part",
        value: "The booking calendar — it finally made rental scheduling feel obvious.",
      },
    ],
    theme: null,
  },
  {
    id: "belles-avenue",
    slug: "belles-avenue",
    title: "Belles Avenue",
    tagline: "A fashion and beauty storefront with billing built into the flow.",
    shortDescription:
      "A shop experience for fashion and beauty retail with digital billing integration.",
    fullDescription:
      "Belles Avenue focuses on a clean retail experience where browsing, cart state, checkout, and billing are treated as one continuous customer journey rather than separate utilities.",
    category: "business",
    status: "maintaining",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "Tailwind CSS", category: "design" },
      { name: "Billing API", category: "backend" },
    ],
    accentColor: "#a7f3d0",
    isFeatured: true,
    displayOrder: 2,
    publishedAt: "2026-02-03T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://bellesavenue.vercel.app", kind: "live" },
      { label: "Source code", url: "https://github.com/Shanushajahan707/digitalbilling-frontend", kind: "source" },
    ],
    sections: [],
    answers: [],
    theme: null,
  },
  {
    id: "expense-tracker",
    slug: "expense-tracker",
    title: "Expense Tracker",
    tagline: "A calmer way to understand where money actually goes.",
    shortDescription:
      "A personal finance and expense tracking application with accounts, categories, and history.",
    fullDescription:
      "Expense Tracker is a personal finance tool built around fast entry, clear categorization, and enough history to make spending patterns visible without turning the interface into a spreadsheet.",
    category: "personal",
    status: "live",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "Node.js", category: "backend" },
      { name: "MongoDB", category: "database" },
    ],
    accentColor: "#2dd4bf",
    isFeatured: true,
    displayOrder: 3,
    publishedAt: "2026-03-18T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://myexpenses1.vercel.app/", kind: "live" },
      { label: "Source code", url: "https://github.com/avenuesbeautyhub/expenses", kind: "source" },
    ],
    sections: [],
    answers: [],
    theme: null,
  },
  {
    id: "live-streaming-platform",
    slug: "live-streaming-platform",
    title: "Live Streaming Platform",
    tagline: "One-to-many live video without turning the room into a broadcast truck.",
    shortDescription:
      "A live streaming experiment using WebRTC for real-time one-to-many sessions.",
    fullDescription:
      "This project explores live streaming as a product problem: publishing, joining, playback latency, reconnect behavior, and keeping the experience understandable for non-technical users.",
    category: "experimental",
    status: "development",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "Node.js", category: "backend" },
      { name: "WebRTC", category: "tool" },
    ],
    accentColor: "#99f6e4",
    isFeatured: true,
    displayOrder: 4,
    publishedAt: "2026-04-09T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://capture-live.vercel.app/", kind: "live" },
      { label: "Source code", url: "https://github.com/Shanushajahan707/Live-Stream-Frontend", kind: "source" },
    ],
    sections: [],
    answers: [],
    theme: null,
  },
  {
    id: "weather-app",
    slug: "weather-app",
    title: "Weather App",
    tagline: "Weather that feels like a glance, not a dashboard.",
    shortDescription:
      "A real-time weather application focused on readable conditions and fast lookups.",
    fullDescription:
      "The weather app is a compact realtime client for conditions, forecasts, and location-aware browsing. It is useful as a study in external APIs, caching, and keeping weather data legible on mobile.",
    category: "learning",
    status: "archived",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "OpenWeather API", category: "backend" },
    ],
    accentColor: "#6ee7b7",
    isFeatured: false,
    displayOrder: 5,
    publishedAt: "2026-05-21T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://weather-touch.vercel.app/login", kind: "live" },
      { label: "Source code", url: "https://github.com/Shanushajahan707/Weather-App-Frontend", kind: "source" },
    ],
    sections: [],
    answers: [],
    theme: null,
  },
  {
    id: "e-commerce-platform",
    slug: "e-commerce-platform",
    title: "E-Commerce Platform",
    tagline: "A storefront experiment with auth, orders, and payments in one flow.",
    shortDescription:
      "An e-commerce application exploring OTP authentication, product browsing, and payment integration.",
    fullDescription:
      "This project connects storefront browsing, account verification, order state, and payment flows. It is a useful reference for how commerce requirements multiply once real users touch the system.",
    category: "experimental",
    status: "live",
    technologies: [
      { name: "Angular", category: "frontend" },
      { name: "Node.js", category: "backend" },
      { name: "MongoDB", category: "database" },
      { name: "Payment gateway", category: "backend" },
    ],
    accentColor: "#5eead4",
    isFeatured: false,
    displayOrder: 6,
    publishedAt: "2026-06-30T00:00:00.000Z",
    links: [
      { label: "Live application", url: "https://onlineecart.onrender.com", kind: "live" },
      { label: "Source code", url: "https://github.com/Shanushajahan707/Ecommerce-Ecart", kind: "source" },
    ],
    sections: [],
    answers: [],
    theme: null,
  },
];
