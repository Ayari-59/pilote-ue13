// Construit un aperçu autonome en un seul fichier HTML (preview/dist/appli-ue13.html)
import { build } from "esbuild";
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
mkdirSync(path.join(root, "preview/dist"), { recursive: true });
execSync("npx tailwindcss -i src/app/globals.css -o preview/dist/app.css --minify", { cwd: root, stdio: "inherit" });
// Clés publiques Supabase lues dans .env (le site en ligne fonctionne en mode connecté ; l'aperçu reste en démo)
const env = Object.fromEntries((() => { try { return readFileSync(path.join(root, ".env"), "utf8"); } catch { return ""; } })()
  .split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const bundle = (apercu) => build({
  entryPoints: [path.join(root, "preview/entry.tsx")],
  bundle: true, minify: true, write: false, format: "iife", target: "es2020",
  jsx: "automatic", tsconfig: path.join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"', __APERCU__: String(apercu), "process.env.NEXT_PUBLIC_STATIC_SITE": '"1"', "process.env.NEXT_PUBLIC_VERSION": JSON.stringify(new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })),
    // Site statique (démonstration) : pas de serveur, donc jamais de mode connecté
    "process.env.NEXT_PUBLIC_MODE_CONNECTE": '""',
    // Sélecteurs Google Drive / OneDrive : identifiants publics d'application (jamais de secret ici)
    ...Object.fromEntries(["NEXT_PUBLIC_GOOGLE_CLIENT_ID", "NEXT_PUBLIC_GOOGLE_API_KEY", "NEXT_PUBLIC_GOOGLE_APP_ID", "NEXT_PUBLIC_ONEDRIVE_CLIENT_ID", "NEXT_PUBLIC_DROPBOX_APP_KEY"]
      .map((k) => [`process.env.${k}`, JSON.stringify(apercu ? "" : env[k] ?? process.env[k] ?? "")])) },
  alias: { "next/link": path.join(root, "preview/shims/link.tsx"), "next/navigation": path.join(root, "preview/shims/router.ts") },
  logLevel: "error",
});
const esc = (r) => r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const js = esc(await bundle(true));
const jsSite = esc(await bundle(false));
const css = readFileSync(path.join(root, "preview/dist/app.css"), "utf8");
const html = `<title>SupStage</title>
<style>${css}</style>
<div id="root"></div>
<script>${js}</script>
`;
writeFileSync(path.join(root, "preview/dist/appli-ue13.html"), html);
// Version site web autonome (Cloudflare Pages, Netlify, tout hébergement statique)
mkdirSync(path.join(root, "preview/dist/site"), { recursive: true });
writeFileSync(path.join(root, "preview/dist/site/index.html"), `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0f2240"><link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2048%2048%22%3E%3Crect%20width%3D%2248%22%20height%3D%2248%22%20rx%3D%2212%22%20fill%3D%22%230F2240%22/%3E%3Cpath%20d%3D%22M33%2013H20.5a6.5%206.5%200%200%200%200%2013h7a6.5%206.5%200%200%201%200%2013H15%22%20fill%3D%22none%22%20stroke%3D%22%23FFFFFF%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22/%3E%3Ccircle%20cx%3D%2233%22%20cy%3D%2213%22%20r%3D%224%22%20fill%3D%22%2313A38F%22/%3E%3Ccircle%20cx%3D%2215%22%20cy%3D%2239%22%20r%3D%224%22%20fill%3D%22%2313A38F%22/%3E%3C/svg%3E"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet">
<title>SupStage — suivi de stage DCG (UE 13)</title>
<meta name="robots" content="noindex">
<style>${css}</style></head>
<body><div id="root"></div><script>if(!/[?&]onedrive=1/.test(location.search)){${jsSite}}else{document.title="OneDrive";var s=document.createElement("script");s.src="https://js.live.net/v7.2/OneDrive.js";document.head.appendChild(s);}</script></body></html>
`);
writeFileSync(path.join(root, "preview/dist/site/_headers"), "/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n");
console.log("OK", (html.length / 1024).toFixed(0), "Ko");
