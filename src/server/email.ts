import "server-only";
// Envoi des e-mails de connexion par Brevo (API transactionnelle, serveurs dans l'UE).
// Variables : BREVO_API_KEY, BREVO_EXPEDITEUR (adresse validée dans Brevo), BREVO_NOM_EXPEDITEUR.
import { appendFile } from "node:fs/promises";
import { typographieHtml } from "@/lib/typographie";

const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function contenuConnexion(lien: string, code: string) {
  const objet = `Votre code de connexion SupStage : ${code}`;
  // Logo en PNG (Gmail et Outlook n'affichent pas le SVG), servi par l'appli elle-même.
  let origine = "https://supstage.fr";
  try { origine = new URL(lien).origin; } catch { /* lien relatif : domaine par défaut */ }
  const html = typographieHtml(`<!doctype html><html lang="fr"><body style="margin:0;background:#f6f8fb;font-family:Arial,Helvetica,sans-serif;color:#0f2240">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px" cellpadding="0" cellspacing="0">
<tr><td style="padding:0 4px 16px"><img src="${echapper(origine)}/marque/supstage-email.png" width="180" height="46" alt="SupStage" style="display:block;border:0"></td></tr>
<tr><td style="background:#fff;border-radius:16px;border-top:4px solid #13a38f;padding:32px">
<h1 style="margin:0 0 16px;font-size:20px;color:#0f2240">Connexion à votre espace</h1>
<p style="margin:0 0 20px;font-size:14px;line-height:1.5">Cliquez sur le bouton pour vous connecter :</p>
<p style="margin:0 0 24px"><a href="${echapper(lien)}" style="display:inline-block;background:#1d4f91;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">Me connecter</a></p>
<p style="margin:0 0 8px;font-size:14px">Ou saisissez ce code dans l'application :</p>
<p style="margin:0 0 24px;font-size:30px;font-weight:bold;letter-spacing:8px;font-family:Consolas,monospace;color:#0f2240">${echapper(code)}</p>
<p style="margin:0;font-size:12px;color:#5b6780;line-height:1.5">Le lien et le code sont valables 15 minutes et ne servent qu'une fois. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>
</td></tr>
<tr><td style="padding:16px 4px 0;font-size:11px;color:#5b6780">SupStage · suivi de stage · supstage.fr</td></tr>
</table></td></tr></table></body></html>`);
  const texte = `Connexion à SupStage\n\nLien de connexion : ${lien}\n\nOu saisissez ce code : ${code}\n\nValable 15 minutes, une seule fois. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.`;
  return { objet, html, texte };
}

export async function envoyerEmailConnexion(email: string, lien: string, code: string) {
  const { objet, html, texte } = contenuConnexion(lien, code);
  // Tests automatisés uniquement (jamais en production)
  if (process.env.UE13_JOURNAL_CODES && process.env.VERCEL_ENV !== "production") {
    await appendFile(process.env.UE13_JOURNAL_CODES, JSON.stringify({ email, code, lien }) + "\n");
    return;
  }
  const cle = process.env.BREVO_API_KEY;
  const exp = process.env.BREVO_EXPEDITEUR;
  if (!cle || !exp) {
    if (process.env.NODE_ENV !== "production") { console.log(`[connexion] ${email} → code ${code} · ${lien}`); return; }
    throw new Error("Envoi d'e-mail non configuré (BREVO_API_KEY / BREVO_EXPEDITEUR).");
  }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: exp, name: process.env.BREVO_NOM_EXPEDITEUR || "SupStage" },
      to: [{ email }], subject: objet, htmlContent: html, textContent: texte,
      tags: ["connexion"],
    }),
  });
  if (!r.ok) throw new Error(`Brevo a refusé l'envoi (${r.status}) : ${(await r.text()).slice(0, 200)}`);
}
