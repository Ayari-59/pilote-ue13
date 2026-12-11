import "server-only";
// Authentification sans mot de passe (Better Auth) : un e-mail contient à la fois un lien
// de connexion et un code à 6 chiffres. Le lien porte le même code : il le saisit pour vous.
// Seules les adresses connues (compte actif dans un établissement, ou administrateur de la
// plateforme) reçoivent un e-mail : cela évite les envois abusifs vers n'importe quelle adresse.
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { pool, requeteServeur } from "./db";
import { envoyerEmailConnexion } from "./email";
import { waitUntil } from "@vercel/functions";

const hote = (h?: string) => (h ? (h.startsWith("http") ? h : `https://${h}`) : undefined);

export function urlSite(): string {
  if (process.env.BETTER_AUTH_URL) return hote(process.env.BETTER_AUTH_URL)!;
  // Version de test (preview) : les liens des e-mails pointent vers la version de test elle-même
  const vercel = process.env.VERCEL_ENV === "production"
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_BRANCH_URL ?? process.env.VERCEL_URL;
  return hote(vercel) ?? "http://localhost:3000";
}

/**
 * Limite par adresse e-mail (et non par IP) : au plus `max` demandes de code par fenêtre.
 * Renvoie le nombre de secondes à attendre si la limite est dépassée, sinon null.
 * Utilise la table « rateLimit » de Better Auth (clé dédiée, purgée avec les autres lignes).
 */
export async function limiteParAdresse(email: string, max = 4, fenetre = 300): Promise<number | null> {
  const maintenant = Date.now();
  const debut = maintenant - fenetre * 1000;
  const { rows } = await requeteServeur(
    `insert into "rateLimit" (id, key, count, "lastRequest") values (gen_random_uuid()::text, $1, 1, $2)
     on conflict (key) do update set
       count = case when "rateLimit"."lastRequest" < $3 then 1 else "rateLimit".count + 1 end,
       "lastRequest" = case when "rateLimit"."lastRequest" < $3 then $2 else "rateLimit"."lastRequest" end
     returning count, "lastRequest"`,
    [`otp-adresse:${email.trim().toLowerCase()}`, maintenant, debut]);
  const r = rows[0] as { count: number; lastRequest: string | number } | undefined;
  if (!r || r.count <= max) return null;
  return Math.max(1, Math.ceil((Number(r.lastRequest) + fenetre * 1000 - maintenant) / 1000));
}

export async function adresseConnue(email: string): Promise<boolean> {
  const { rows } = await requeteServeur(
    `select exists (select 1 from ue13_comptes c join ue13_etablissements e on e.id = c.etablissement_id
                    where lower(c.email) = $1 and c.actif and e.actif)
         or exists (select 1 from ue13_superadmins where lower(email) = $1) as ok`, [email.toLowerCase()]);
  return rows[0]?.ok === true;
}

function creer() {
  // Domaine du projet (production, www et version de test), puis adresses Vercel et UE13_ORIGINES
  const origines = ["supstage.fr", "www.supstage.fr", "test.supstage.fr", process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, ...(process.env.UE13_ORIGINES ?? "").split(",")]
    .map((x) => hote(x?.trim())).filter((x): x is string => Boolean(x));
  return betterAuth({
    appName: "SupStage",
    baseURL: urlSite(),
    basePath: "/api/auth",
    secret: process.env.BETTER_AUTH_SECRET,
    database: pool(),
    trustedOrigins: origines,
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    // Limites par adresse IP. Attention : toute une classe (ou tout un lycée) sort sur Internet
    // avec UNE SEULE adresse IP. Les limites doivent donc tenir une classe entière qui se connecte
    // en même temps (≈ 40 étudiants). La protection fine se fait par adresse e-mail
    // (voir limiteParAdresse) et par code (5 essais au plus, code valable 15 min).
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60, max: 1000,
      customRules: {
        "/email-otp/send-verification-otp": { window: 300, max: 300 },
        "/sign-in/email-otp": { window: 300, max: 400 },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip", "x-forwarded-for"] } },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 15 * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== "sign-in") return;
          const adresse = email.trim().toLowerCase();
          // Envoi en arrière-plan : la réponse est la même (et aussi rapide) que l'adresse soit connue ou non
          waitUntil((async () => {
            if (!(await adresseConnue(adresse))) return;
            const lien = `${urlSite()}/?connexion=${encodeURIComponent(adresse)}&code=${otp}`;
            await envoyerEmailConnexion(adresse, lien, otp);
          })().catch((e) => console.error("[connexion] envoi impossible :", e instanceof Error ? e.message : e)));
        },
      }),
    ],
  });
}

const g = globalThis as unknown as { __ue13Auth?: ReturnType<typeof creer> };
export const auth = () => (g.__ue13Auth ??= creer());

/** Adresse e-mail vérifiée de la personne connectée, ou null */
export async function emailSession(headers: Headers): Promise<string | null> {
  const s = await auth().api.getSession({ headers });
  return s?.user?.email ? s.user.email.toLowerCase() : null;
}

export function ipDe(headers: Headers): string | null {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}
