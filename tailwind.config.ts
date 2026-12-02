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
        // Gris de texte secondaire : slate-500 assombri (#64748b → #5b6779) pour atteindre 4,5:1
        // sur le fond chaud #F4F4F0 comme sur blanc (audit d'accessibilité du 01/12/2026)
        slate: { 50: "#f8fafc", 100: "#f1f5f9", 200: "#e2e8f0", 300: "#cbd5e1", 400: "#94a3b8", 500: "#5b6779", 600: "#475569", 700: "#334155", 800: "#1e293b", 900: "#0f172a", 950: "#020617" },
        // Marine #0F2240 en 900 : barre latérale, panneau de connexion
        nuit: { 700: "#1f3a63", 800: "#142c4f", 850: "#112645", 900: "#0f2240", 950: "#0a1830" },
        // Vert d'eau #13A38F en 500 : accent de marque (jalons, « Stage »)
        // Violet « iris » : bandeau de l'espace tuteur (piste couleurs du 02/12/2026)
        iris: { 50: "#f1effa", 100: "#e2ddf5", 300: "#b3a8e6", 600: "#4a3a9a", 700: "#3d3082", 800: "#32286b", 900: "#2a2160" },
        jalon: { 50: "#e7f7f4", 100: "#c8eee7", 200: "#97dfd3", 300: "#3fd1bb", 400: "#22b9a3", 500: "#13a38f", 600: "#0e8576", 700: "#0b6a5e", 800: "#0a554c", 900: "#08463f" },
      },
      boxShadow: {
        // Ombres « papier » : un filet net + une diffusion très légère, sans effet de halo
        carte: "0 1px 0 rgba(15, 34, 64, 0.03), 0 1px 3px rgba(15, 34, 64, 0.05)",
        flottant: "0 1px 2px rgba(15, 34, 64, 0.06), 0 12px 32px -12px rgba(15, 34, 64, 0.22)",
        bouton: "inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 1px 2px rgba(15, 34, 64, 0.18)",
      },
      fontSize: {
        // Échelle typographique resserrée (titres Manrope)
        "titre-page": ["1.75rem", { lineHeight: "2.15rem", letterSpacing: "-0.02em" }],
        "titre-page-mobile": ["1.375rem", { lineHeight: "1.8rem", letterSpacing: "-0.015em" }],
        surtitre: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.08em" }],
      },
    },
  },
  plugins: [],
};
export default config;
