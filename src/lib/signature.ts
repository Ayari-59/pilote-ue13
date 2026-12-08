// Signature électronique simple (règlement eIDAS, art. 25 ; Code civil, art. 1367)
// - le texte de la convention est figé à la première signature (contenuFige) ;
// - son empreinte SHA-256 (empreinteDoc) prouve qu'il n'a pas changé ensuite ;
// - chaque signature est chaînée à la précédente (empreinte) ;
// - en mode connecté, la base recalcule ces empreintes, horodate, relève l'e-mail
//   authentifié et l'adresse IP, et tient un journal non modifiable (supabase/signature.sql).
import type { AppState, ConventionStage, RoleSignataire, SignatureElectronique, Stage } from "./types";
import { ORDRE_SIGNATURE, REGLES, identiteDe, adresseEtablissement, texteDe, formatDate, gratificationObligatoire, promoLabel } from "./rules";

/* ---------- SHA-256 (synchrone, sur les octets UTF-8) ---------- */
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
export function sha256(texte: string): string {
  const msg = new TextEncoder().encode(texte);
  const l = msg.length;
  const n = ((l + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(n);
  buf.set(msg); buf[l] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(n - 8, Math.floor(l / 0x20000000)); dv.setUint32(n - 4, (l << 3) >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rot = (x: number, r: number) => (x >>> r) | (x << (32 - r));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
}

/* ---------- Texte de référence de la convention ---------- */
/** Texte brut, déterministe, qui sera figé et signé. Une ligne « Article … » ouvre un article. */
export function texteConvention(s: AppState, st: Stage, c: Pick<ConventionStage, "reference" | "horaires" | "gratificationHoraire" | "avantages"> | undefined = st.conventionDoc): string {
  const e = s.etudiants.find((x) => x.id === st.etudiantId);
  const t = s.tuteurs.find((x) => x.id === st.tuteurId);
  const tp = s.enseignants.find((x) => x.id === e?.tuteurPedagogiqueId);
  if (!c || !e) return "";
  const grat = c.gratificationHoraire > 0
    ? `Gratification de ${c.gratificationHoraire.toFixed(2).replace(".", ",")} € par heure de présence, versée mensuellement.`
    : gratificationObligatoire(s, st)
      ? `Gratification à préciser : elle est obligatoire pour une présence de plus de deux mois dans l'organisme au cours de l'année d'enseignement (minimum légal ${REGLES.gratificationHoraireMin.toFixed(2).replace(".", ",")} € par heure en ${REGLES.gratificationAnnee}).`
      : "Présence de deux mois au plus dans l'organisme au cours de l'année d'enseignement : pas de gratification obligatoire (Code de l'éducation, art. L124-6).";
  const etranger = st.pays && st.pays.toLowerCase() !== "france";
  return [
    `Référence ${c.reference}`,
    `Convention de stage tripartite — ${promoLabel(st.niveau)}`,
    (() => { const i = identiteDe(s); const adr = adresseEtablissement(i); return `Entre l'établissement de formation${i.nom ? ` ${i.nom}` : ""}${adr ? ` (${adr})` : ""}, représenté par ${i.representantNom ? `${i.representantNom}${i.representantFonction ? `, ${i.representantFonction}` : ""}` : "son chef d'établissement ou son délégataire"} ;`; })(),
    `l'organisme d'accueil ${st.entreprise} (${st.ville}), représenté par ${t ? `${t.prenom} ${t.nom}, ${t.fonction}` : "son représentant légal"} ;`,
    `et l'étudiant(e) ${e.prenom} ${e.nom}, inscrit(e) en ${promoLabel(e.promo)} — Diplôme de comptabilité et de gestion.`,
    "Article 1 — Objet",
    `La présente convention règle les rapports entre les parties pour le stage prévu dans le cadre de l'UE 13 « Communication professionnelle » du diplôme de comptabilité et de gestion (au moins ${REGLES.semainesMinimum} semaines sur le cursus, arrêté du 4 août 2025). Le stage a une finalité pédagogique ; il ne peut avoir pour objet l'exécution d'une tâche régulière correspondant à un poste de travail permanent.`,
    "Article 2 — Dates, durée et horaires",
    `Du ${formatDate(st.dateDebut)} au ${formatDate(st.dateFin)}, soit ${st.semaines} semaines${etranger ? `, en ${st.pays}` : ""}. Horaires : ${c.horaires}. La durée de présence hebdomadaire ne dépasse pas celle des salariés de l'organisme ; toute présence la nuit, le dimanche ou un jour férié est mentionnée ici.`,
    "Article 3 — Missions et lieu",
    `${st.service ? `Service d'accueil : ${st.service}. ` : ""}${st.fonction ? `Fonction : ${st.fonction}. ` : ""}${st.missions || "Missions à préciser."} Les missions relèvent des services comptables et financiers ou d'un cabinet d'expertise comptable ou de commissariat aux comptes. Le stagiaire pourra observer au moins une situation de communication professionnelle, dans le respect du secret professionnel.`,
    "Article 4 — Encadrement",
    `Tuteur organisme d'accueil : ${t ? `${t.prenom} ${t.nom} (${t.email})` : "à désigner"}. Tuteur pédagogique : ${tp ? `${tp.prenom} ${tp.nom}` : "coordination UE 13"}.`,
    "Article 5 — Gratification et avantages",
    `${grat}${c.avantages ? ` Avantages : ${c.avantages}.` : ""}`,
    "Article 6 — Protection sociale, assurance, congés et absences",
    "L'étudiant(e) conserve son statut et sa protection sociale d'étudiant. En cas d'accident survenu au cours du stage ou du trajet, l'organisme d'accueil le déclare à l'établissement dans les 48 heures. Chaque partie atteste être couverte en responsabilité civile. Les congés et autorisations d'absence sont accordés selon les règles applicables aux salariés de l'organisme ; toute absence est signalée à l'organisme d'accueil et à l'établissement.",
    "Article 6 bis — Règlement intérieur, suspension et fin anticipée",
    "Le stagiaire respecte le règlement intérieur et les règles d'hygiène et de sécurité de l'organisme d'accueil. En cas de manquement, d'interruption ou de difficulté, les parties se concertent ; la convention peut être suspendue ou résiliée par l'une d'elles après information des deux autres. En cas d'interruption, l'établissement fixe les modalités permettant de valider la période effectuée ou de la compléter.",
    "Article 7 — Confidentialité",
    "Le stagiaire s'engage à ne divulguer aucune information confidentielle ; le rapport est soumis au visa de confidentialité du tuteur.",
    "Article 8 — Attestation et évaluation",
    "À l'issue du stage, l'employeur ou le dirigeant de l'organisme d'accueil délivre une attestation de stage datée et signée, portant le logo ou le cachet de l'organisme, l'identité du stagiaire, les dates d'entrée et de sortie, la fonction occupée, les missions effectuées et, le cas échéant, le montant de la gratification versée. Le tuteur complète la fiche d'évaluation.",
    ...(etranger ? ["Article 8 bis — Stage à l'étranger", `Une fiche d'information présentant la réglementation de ${st.pays} sur les droits et devoirs du stagiaire est annexée à la présente convention. L'étudiant(e) vérifie sa couverture sociale et souscrit, si nécessaire, une assurance rapatriement.`] : []),
    ...(() => { const cl = texteDe(s, "clausesConvention").split("\n").map((x) => x.trim()).filter(Boolean); return cl.length ? ["Article 8 ter — Dispositions propres à l'établissement", ...cl] : []; })(),
    "Article 9 — Signature électronique",
    "Les parties conviennent de signer la présente convention par voie électronique. Chaque signataire est identifié par son adresse e-mail personnelle, à laquelle un lien de connexion lui est adressé. Chaque partie reconnaît que la signature électronique simple ainsi apposée l'engage et ne peut être écartée au seul motif de sa forme électronique (Code civil, art. 1367 ; règlement (UE) n° 910/2014, art. 25).",
  ].join("\n");
}

/* ---------- Empreintes ---------- */
export const empreinteDocument = (contenu: string) => sha256(contenu);
/** Empreinte d'une signature, chaînée à la précédente (ou au document pour la première). */
export const empreinteSignature = (precedente: string, role: RoleSignataire, nom: string, email: string, date: string) =>
  sha256([precedente, role, nom, email, date].join("|"));

/** Le nom tapé correspond-il au signataire ? (casse, accents et espaces ignorés) */
export const normaliserNom = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z]/g, "").toLowerCase();
export const nomConcorde = (saisi: string, attendu: string) => normaliserNom(saisi).length > 2 && normaliserNom(saisi) === normaliserNom(attendu);

export interface VerificationConvention {
  documentIntegre: boolean | null; // null : convention signée avant la mise en place (pas de texte figé)
  chaineIntegre: boolean | null;
}
/** Recalcule les empreintes pour vérifier que rien n'a été modifié depuis la signature. */
export function verifierConvention(c: ConventionStage | undefined): VerificationConvention {
  if (!c?.contenuFige || !c.empreinteDoc) return { documentIntegre: null, chaineIntegre: null };
  const documentIntegre = empreinteDocument(c.contenuFige) === c.empreinteDoc;
  let prec = c.empreinteDoc;
  let chaineIntegre = true;
  for (const r of ORDRE_SIGNATURE) {
    const sg = c.signatures[r];
    if (!sg) break;
    if (!sg.email || empreinteSignature(prec, r, sg.nom, sg.email, sg.date) !== sg.empreinte) { chaineIntegre = false; break; }
    prec = sg.empreinte;
  }
  return { documentIntegre, chaineIntegre };
}

/** Construit une signature (le serveur la recalcule et l'horodate en mode connecté). */
export function construireSignature(c: ConventionStage, role: RoleSignataire, nom: string, qualite: string, email: string, date: string, extra: Partial<SignatureElectronique> = {}): SignatureElectronique {
  const idx = ORDRE_SIGNATURE.indexOf(role);
  const prec = idx > 0 ? c.signatures[ORDRE_SIGNATURE[idx - 1]]?.empreinte ?? c.empreinteDoc! : c.empreinteDoc!;
  return { nom, qualite, email, date, empreinteDoc: c.empreinteDoc, empreinte: empreinteSignature(prec, role, nom, email, date), ...extra };
}

/** Démonstration : fige et scelle les conventions déjà signées du jeu d'essai. */
export function scellerDemo(s: AppState): AppState {
  for (const st of s.stages) {
    const c = st.conventionDoc;
    if (!c || Object.keys(c.signatures).length === 0) continue;
    c.contenuFige = texteConvention(s, st, c);
    c.empreinteDoc = empreinteDocument(c.contenuFige);
    const anciennes = { ...c.signatures };
    c.signatures = {};
    for (const r of ORDRE_SIGNATURE) {
      const a = anciennes[r];
      if (!a) break;
      const email = r === "etudiant" ? s.etudiants.find((x) => x.id === st.etudiantId)?.email
        : r === "tuteur" ? s.tuteurs.find((x) => x.id === st.tuteurId)?.email
        : s.enseignants[0]?.email;
      c.signatures[r] = construireSignature(c, r, a.nom, a.qualite, email ?? "inconnu@exemple.fr", a.date, { ip: "démonstration" });
    }
  }
  return s;
}
