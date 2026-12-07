// Routeur par hash pour l'aperçu autonome (remplace next/navigation et next/link)
import { useSyncExternalStore } from "react";

export const ROUTES = ["/plateforme", "/admin", "/admin/import", "/admin/reglages", "/equipe", "/equipe/dcg1", "/equipe/conventions", "/equipe/dcg2", "/equipe/dcg3", "/equipe/dcg23", "/equipe/soutenances", "/equipe/tutorats", "/equipe/visites", "/equipe/tuteurs", "/equipe/cours", "/equipe/guides", "/equipe/calendrier", "/equipe/etudiants", "/equipe/entreprises", "/equipe/evaluations", "/equipe/statistiques", "/etudiant", "/etudiant/cours", "/etudiant/guides", "/tuteur", "/tuteur/livret", "/equipe/rapport", "/etudiant/rapport", "/equipe/alternance"];

export const pathToHash = (p: string) => (p === "/" ? "" : p.replace(/^\//, "").replace(/\//g, "-"));
export function hashToPath(h: string) {
  const s = h.replace(/^#/, "");
  if (!s) return "/";
  if (s.startsWith("magic-")) return "/magic/" + s.slice(6);
  const found = ROUTES.find((r) => pathToHash(r) === s);
  return found ?? "/";
}
const sub = (l: () => void) => { window.addEventListener("hashchange", l); return () => window.removeEventListener("hashchange", l); };
export const usePathname = () => useSyncExternalStore(sub, () => hashToPath(window.location.hash), () => "/");
export const go = (p: string) => { window.location.hash = pathToHash(p); };
export const useRouter = () => ({ push: go, replace: go, back: () => history.back(), refresh: () => {}, prefetch: () => {} });
export function useParams<T>(): T {
  const p = usePathname();
  return { token: p.startsWith("/magic/") ? p.slice(7) : "" } as unknown as T;
}
