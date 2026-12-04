export const siteConfig = {
  appName: "ShelfSense",
  tagline: "AI-Powered Retail Inventory & Demand Forecasting Platform",
  heroHeadline: "Smarter Inventory. Better Decisions. Higher Profits.",
  description:
    "Monitor stock in real time, forecast product demand with time-series intelligence, automate restock recommendations, and eliminate costly stockouts and overstocking.",
  developer: {
    name: "Prashant Kumar",
    email: "developer.prashant.kumar@gmail.com",
    mobile: "+91 8102985206",
    mobileHref: "tel:+918102985206",
    emailHref: "mailto:developer.prashant.kumar@gmail.com",
    role: "Full-Stack Developer & AI Engineer",
    github: "https://github.com/prashantkumardeveloper/shelfsense",
  },
  support: {
    hours: "Mon – Sat, 9:00 AM – 7:00 PM IST",
    responseTime: "Within 24 business hours",
    documentationUrl: "/#faq",
  },
  demoBanner:
    "Demo Workspace: Sample retail data is clearly labeled for evaluation. Forecasts are statistical estimates, not guaranteed sales.",
} as const;

export type SiteConfig = typeof siteConfig;
