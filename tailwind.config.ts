import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        // Identité SupStage « Jalon ». Bleu institutionnel #1D4F91 en 600 ;
        // remplace l'indigo par défaut dans toute l'application.
        indigo: { 50: "#eef3fa", 100: "#dbe5f3", 200: "#bccfe8", 300: "#8fb0d8", 400: "#5c8bc4", 500: "#346bb0", 600: "#1d4f91", 700: "#193f75", 800: "#16335e", 900: "#132a4d", 950: "#0c1a31" },
        // Marine #0F2240 en 900 : barre latérale, panneau de connexion
        nuit: { 700: "#1f3a63", 800: "#142c4f", 850: "#112645", 900: "#0f2240", 950: "#0a1830" },
        // Vert d'eau #13A38F en 500 : accent de marque (jalons, « Stage »)
        jalon: { 50: "#e7f7f4", 100: "#c8eee7", 200: "#97dfd3", 300: "#3fd1bb", 400: "#22b9a3", 500: "#13a38f", 600: "#0e8576", 700: "#0b6a5e", 800: "#0a554c", 900: "#08463f" },
      },
      boxShadow: {
        carte: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -6px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
