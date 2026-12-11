import { toNextJsHandler } from "better-auth/next-js";
import { auth, limiteParAdresse } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const h = () => toNextJsHandler(auth());
export const GET = (req: Request) => h().GET(req);

// Demande de code : limite par adresse e-mail (une classe entière partage la même adresse IP,
// la limite par IP de Better Auth est donc large ; ici on évite d'inonder une même boîte).
export async function POST(req: Request) {
  if (new URL(req.url).pathname.endsWith("/email-otp/send-verification-otp")) {
    const corps = (await req.clone().json().catch(() => null)) as { email?: unknown } | null;
    const email = typeof corps?.email === "string" ? corps.email : "";
    if (email) {
      const attente = await limiteParAdresse(email).catch(() => null);
      if (attente !== null) {
        return new Response(JSON.stringify({ message: "Too many requests. Please try again later." }), {
          status: 429, headers: { "Content-Type": "application/json", "X-Retry-After": String(attente) },
        });
      }
    }
  }
  return h().POST(req);
}
