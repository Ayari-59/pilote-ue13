import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["\"Plus Jakarta Sans\"", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        // Bleu académique (remplace l'indigo par défaut dans toute l'application)
        indigo: { 50: "#eef4ff", 100: "#dce7fe", 200: "#c0d4fd", 300: "#94b5fb", 400: "#618ef7", 500: "#3d6cf1", 600: "#2752e3", 700: "#1f41c9", 800: "#1f37a2", 900: "#1f3480", 950: "#16214e" },
        // Barre latérale
        nuit: { 700: "#22305a", 800: "#17213f", 850: "#121a33", 900: "#0d1429", 950: "#090e1e" },
      },
      boxShadow: {
        carte: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -6px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
