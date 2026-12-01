"use client";
// Import des listes exportées d'École Directe ou de Pronote (CSV, TXT, Excel, ou liste collée)
// HYPOTHÈSE : les intitulés de colonnes varient selon le logiciel et l'export ; ils sont détectés
// automatiquement et peuvent être corrigés à la main avant l'import.
import * as XLSX from "xlsx";
import type { AppState, Promo } from "./types";

export type TypeImport = "eleves" | "entreprises";

export const CHAMPS: Record<TypeImport, { key: string; libelle: string; requis: boolean; alias: string[] }[]> = {
  eleves: [
    { key: "nom", libelle: "Nom", requis: true, alias: ["nom", "nom eleve", "nom de l eleve", "nom de famille", "nom usage", "nom d usage", "nom prenom", "nom et prenom", "nom prenom eleve", "eleve", "eleves", "identite", "apprenant", "etudiant"] },
    { key: "prenom", libelle: "Prénom", requis: true, alias: ["prenom", "prenom eleve", "prenom de l eleve", "prenoms", "prenom s"] },
    { key: "email", libelle: "E-mail", requis: false, alias: ["email", "e mail", "mail", "courriel", "adresse mail", "adresse email", "adresse e mail", "adresse electronique", "email eleve", "e mail eleve", "mail eleve", "email de l eleve", "e mail de l eleve", "adresse e mail de l eleve", "e mail personnel", "email personnel"] },
    { key: "classe", libelle: "Classe", requis: false, alias: ["classe", "classes", "classe s", "division", "groupe", "formation", "niveau", "libelle classe", "code classe", "classe de rattachement"] },
    { key: "alternance", libelle: "Alternance", requis: false, alias: ["alternance", "alternant", "statut alternance", "apprenti", "apprentissage", "type de contrat", "contrat", "contrat alternance", "voie", "voie de formation", "statut apprenant", "statut de l apprenant"] },
  ],
  entreprises: [
    { key: "entreprise", libelle: "Entreprise", requis: true, alias: ["entreprise", "raison sociale", "societe", "organisme", "structure", "etablissement", "nom entreprise", "employeur"] },
    { key: "nom", libelle: "Nom du tuteur", requis: true, alias: ["nom tuteur", "nom du tuteur", "nom contact", "nom du contact", "contact nom", "nom maitre de stage", "nom"] },
    { key: "prenom", libelle: "Prénom du tuteur", requis: true, alias: ["prenom tuteur", "prenom du tuteur", "prenom contact", "prenom du contact", "contact prenom", "prenom maitre de stage", "prenom"] },
    { key: "fonction", libelle: "Fonction", requis: false, alias: ["fonction", "poste", "qualite", "fonction tuteur", "fonction contact"] },
    { key: "email", libelle: "E-mail", requis: false, alias: ["email", "e mail", "mail", "courriel", "email contact", "mail contact", "email tuteur"] },
    { key: "telephone", libelle: "Téléphone", requis: false, alias: ["telephone", "tel", "portable", "telephone contact", "tel contact", "mobile"] },
    { key: "ville", libelle: "Ville", requis: false, alias: ["ville", "commune", "localite"] },
  ],
};

export const normaliser = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export interface Feuille {
  colonnes: string[];
  lignes: Record<string, string>[];
  /** numéro de ligne Excel de chaque ligne de données (pour les messages) */
  numeros: number[];
  /** informations lues dans l'en-tête de l'export (« Classe : … », « Année scolaire : … ») */
  meta: { classe?: string; annee?: string; ligneEntete: number };
}

/** Adresse provisoire attribuée quand l'export ne contient pas d'e-mail (cas des listes de classe École Directe) */
export const DOMAINE_PROVISOIRE = "a-completer.fr";
export const emailProvisoire = (e?: string) => !e || e.toLowerCase().endsWith("@" + DOMAINE_PROVISOIRE);
/** Valeur spéciale du champ Prénom : prénom déduit de la colonne « Nom » (format École Directe « NOM Prénom ») */
export const PRENOM_DANS_NOM = "__nom_prenom__";

/** « AIT MOHA Kawtar » → { nom: "AIT MOHA", prenom: "Kawtar" } ; null si le format n'est pas reconnu */
export function separerNomPrenom(complet: string): { nom: string; prenom: string } | null {
  const mots = complet.trim().split(/\s+/);
  const majuscule = (m: string) => /\p{L}/u.test(m) && m === m.toUpperCase();
  let i = 0;
  while (i < mots.length && majuscule(mots[i])) i++;
  if (i === 0 || i === mots.length) return null;
  return { nom: mots.slice(0, i).join(" "), prenom: mots.slice(i).join(" ") };
}

/** Adresse construite à partir d'un domaine : prenom.nom@domaine */
export function emailDepuisDomaine(prenom: string, nom: string, domaine: string) {
  const p = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${p(prenom)}.${p(nom)}@${domaine.trim().replace(/^@/, "").toLowerCase()}`;
}

/** Colonnes présentes dans les exports mais non importées (données non nécessaires au suivi : minimisation RGPD) */
const COLONNES_IGNOREES = ["date de naissance", "date naissance", "date de naiss", "ne e le", "ne le", "sexe", "genre", "regime", "option", "options", "lv1", "lv2",
  // colonnes habituelles des listes Pronote
  "groupes", "groupe s", "ine", "numero national", "identifiant national", "projets d accompagnement", "entree", "sortie", "majeur", "redoublant", "age", "telephone portable", "portable eleve"];
/** Colonnes des responsables légaux (Pronote) : jamais confondues avec les nom, prénom ou e-mail de l'élève */
const COLONNE_RESPONSABLE = /\b(responsable|responsables|resp|parent|parents|pere|mere|legal|legaux|representant)\b/;
const tousLesAlias = () => new Set([...Object.values(CHAMPS).flat().flatMap((c) => c.alias), ...COLONNES_IGNOREES]);

/** Lecture d'un fichier CSV (UTF-8 ou Windows-1252, séparateur ; ou ,) ou Excel. */
export async function lireFichier(file: File): Promise<Feuille> {
  const buf = new Uint8Array(await file.arrayBuffer());
  // Pronote nomme parfois .xls un simple fichier texte : on regarde le contenu, pas seulement l'extension
  const binaire = (buf[0] === 0x50 && buf[1] === 0x4b) || (buf[0] === 0xd0 && buf[1] === 0xcf);
  const texte = /\.(csv|txt|tsv)$/i.test(file.name) || (!binaire && !/^\s*</.test(new TextDecoder("utf-8").decode(buf.slice(0, 64))));
  if (texte) {
    let txt = new TextDecoder("utf-8").decode(buf);
    if (txt.includes("\uFFFD")) txt = new TextDecoder("windows-1252").decode(buf); // exports Excel FR, Pronote
    return lireTexte(txt);
  }
  return lireClasseur(XLSX.read(buf, { type: "array" }));
}

/** Lecture d'une liste collée (copiée depuis Pronote, École Directe ou un tableur) ou d'un fichier texte décodé. */
export function lireTexte(texte: string): Feuille {
  const txt = texte.replace(/^\uFEFF/, "");
  // le séparateur est déduit des 20 premières lignes (les exports commencent parfois par un bandeau sans séparateur)
  const debut = txt.split(/\r?\n/).slice(0, 20).join("\n");
  const compte = (c: string) => debut.split(c).length - 1;
  const sep = compte("\t") > compte(";") && compte("\t") > compte(",") ? "\t" : compte(";") >= compte(",") ? ";" : ",";
  return lireClasseur(XLSX.read(txt, { type: "string", FS: sep, raw: true }));
}

function lireClasseur(wb: XLSX.WorkBook): Feuille {
  // Les exports École Directe commencent par un bandeau (date d'édition, classe, professeur principal, effectif) :
  // on cherche, dans chaque feuille, la ligne d'intitulés qui reconnaît le plus de colonnes connues.
  const alias = tousLesAlias();
  let best: { rows: string[][]; entete: number; score: number } | null = null;
  for (const nomFeuille of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[nomFeuille], { header: 1, defval: "", raw: false, blankrows: true })
      .map((r) => r.map((v) => String(v ?? "").replace(/\s+/g, " ").trim()));
    rows.slice(0, 40).forEach((r, i) => {
      const score = r.filter((c) => c && alias.has(normaliser(c))).length;
      if (score > 0 && (!best || score > best.score)) best = { rows, entete: i, score };
    });
    if (!best && rows.length) best = { rows, entete: 0, score: 0 };
  }
  if (!best) return { colonnes: [], lignes: [], numeros: [], meta: { ligneEntete: 1 } };
  const { rows, entete } = best as { rows: string[][]; entete: number };
  const meta: Feuille["meta"] = { ligneEntete: entete + 1 };
  rows.slice(0, entete).flat().forEach((c) => {
    const m = c.match(/^classe\s*:\s*(.+)$/i); if (m) meta.classe = m[1].trim();
    const a = c.match(/ann[ée]e\s+scolaire\s*:\s*(.+)$/i); if (a) meta.annee = a[1].replace(/\s+/g, "").replace("-", " - ");
  });
  const entetes = rows[entete];
  const index: number[] = []; const colonnes: string[] = [];
  entetes.forEach((c, i) => { if (!c) return; let nom = c, k = 2; while (colonnes.includes(nom)) nom = `${c} (${k++})`; colonnes.push(nom); index.push(i); });
  const lignes: Record<string, string>[] = []; const numeros: number[] = [];
  rows.slice(entete + 1).forEach((r, j) => {
    const l = Object.fromEntries(colonnes.map((c, k) => [c, r[index[k]] ?? ""]));
    if (Object.values(l).some(Boolean)) { lignes.push(l); numeros.push(entete + j + 2); }
  });
  return { colonnes, lignes, numeros, meta };
}

/** Association automatique colonnes du fichier → champs de l'application. */
export function detecterColonnes(type: TypeImport, colonnes: string[], lignes: Record<string, string>[] = []): Record<string, string> {
  const res: Record<string, string> = {};
  const prises = new Set<string>();
  for (const champ of CHAMPS[type]) {
    // correspondance exacte d'abord, puis inclusion
    const libres = colonnes.filter((c) => !prises.has(c) && !(type === "eleves" && COLONNE_RESPONSABLE.test(normaliser(c))));
    const exacte = libres.find((c) => champ.alias.includes(normaliser(c)));
    const partielle = exacte ?? libres.find((c) => champ.alias.some((a) => a.length > 3 && ` ${normaliser(c)} `.includes(` ${a} `)));
    if (partielle) { res[champ.key] = partielle; prises.add(partielle); }
  }
  // Exports École Directe et Pronote : une seule colonne « Nom » ou « Élève » au format « NOM Prénom »
  if (type === "eleves" && res.nom && !res.prenom) {
    const valeurs = lignes.map((l) => l[res.nom]).filter(Boolean);
    if (valeurs.length && valeurs.filter((v) => separerNomPrenom(v)).length >= valeurs.length * 0.6) res.prenom = PRENOM_DANS_NOM;
  }
  return res;
}

/** « DCG 2 », « 2DCG », « DCG2-A », « 1ère année DCG » → promotion. */
export function promoDepuisClasse(classe: string): Promo | null {
  const n = normaliser(classe);
  const m = n.match(/dcg ?([123])/) ?? n.match(/([123]) ?(?:e|ere|eme|re)? ?(?:annee )?dcg/) ?? n.match(/\b([123])\s*(?:e|ere|eme|re)?\s*annee/);
  return m ? (`DCG${m[1]}` as Promo) : null;
}

export const emailValide = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export type StatutLigne = "nouveau" | "maj" | "doublon" | "erreur";
export interface LigneAnalysee { index: number; valeurs: Record<string, string>; promo?: Promo; statut: StatutLigne; motif?: string; /** élève existant dont l'e-mail provisoire sera remplacé */ cibleId?: string }

export interface OptionsImport { promoDefaut: Promo; classeFichier?: string; domaine?: string }

export function analyser(s: AppState, type: TypeImport, feuille: Feuille, mapping: Record<string, string>, opts: OptionsImport): LigneAnalysee[] {
  const { promoDefaut } = opts;
  const vus = new Set<string>();
  const cleE = (prenom: string, nom: string) => `${normaliser(prenom)}|${normaliser(nom)}`;
  const existants = type === "eleves"
    ? new Set([...s.etudiants.filter((e) => !emailProvisoire(e.email)).map((e) => normaliser(e.email)), ...s.etudiants.map((e) => cleE(e.prenom, e.nom))])
    : new Set([...s.tuteurs.map((t) => normaliser(t.email)), ...s.tuteurs.map((t) => `${cleE(t.prenom, t.nom)}|${normaliser(t.entreprise)}`)]);
  return feuille.lignes.map((l, index) => {
    const v: Record<string, string> = {};
    CHAMPS[type].forEach((c) => { v[c.key] = mapping[c.key] && mapping[c.key] !== PRENOM_DANS_NOM ? l[mapping[c.key]] ?? "" : ""; });
    if (type === "eleves" && mapping.prenom === PRENOM_DANS_NOM) {
      const np = separerNomPrenom(v.nom);
      if (np) { v.nom = np.nom; v.prenom = np.prenom; }
    }
    if (type === "eleves" && !v.classe && opts.classeFichier) v.classe = opts.classeFichier;
    if (type === "eleves" && !v.email && v.prenom && v.nom && opts.domaine && /^[^@\s]+\.[^@\s]+$/.test(opts.domaine.trim().replace(/^@/, ""))) v.email = emailDepuisDomaine(v.prenom, v.nom, opts.domaine);
    const manquants = CHAMPS[type].filter((c) => c.requis && !v[c.key]).map((c) => c.libelle);
    if (manquants.length) return { index, valeurs: v, statut: "erreur", motif: `Champ manquant : ${manquants.join(", ")}` };
    if (v.email && !emailValide(v.email)) return { index, valeurs: v, statut: "erreur", motif: "E-mail invalide" };
    const promo = type === "eleves" ? (v.classe ? promoDepuisClasse(v.classe) ?? promoDefaut : promoDefaut) : undefined;
    const cles = type === "eleves" ? [normaliser(v.email), cleE(v.prenom, v.nom)] : [normaliser(v.email), `${cleE(v.prenom, v.nom)}|${normaliser(v.entreprise)}`];
    const doublonBase = cles.some((k) => k && k !== "" && existants.has(k));
    const doublonFichier = cles.some((k) => k && vus.has(k));
    cles.forEach((k) => k && vus.add(k));
    if (doublonBase) {
      // Élève déjà importé sans e-mail : la nouvelle adresse vient le compléter
      const cible = type === "eleves" && v.email ? s.etudiants.find((e) => cleE(e.prenom, e.nom) === cleE(v.prenom, v.nom) && emailProvisoire(e.email)) : undefined;
      if (cible) return { index, valeurs: v, promo, statut: "maj", motif: "E-mail ajouté à l'élève existant", cibleId: cible.id };
      return { index, valeurs: v, promo, statut: "doublon", motif: "Déjà présent dans l'application" };
    }
    if (doublonFichier) return { index, valeurs: v, promo, statut: "doublon", motif: "Ligne en double dans le fichier" };
    return { index, valeurs: v, promo, statut: "nouveau" };
  });
}

/** Modèles CSV (séparateur ; comme les exports Excel FR) */
export const MODELES: Record<TypeImport, string> = {
  eleves: "Nom;Prénom;Classe;E-mail\nDUPONT;Marie;DCG 1;marie.dupont@exemple.fr\nNGUYEN;Thomas;DCG 2;thomas.nguyen@exemple.fr\n",
  entreprises: "Entreprise;Nom du tuteur;Prénom du tuteur;Fonction;E-mail;Téléphone;Ville\nCabinet Exemple;MARTIN;Paul;Expert-comptable;p.martin@cabinet-exemple.fr;04 00 00 00 00;Lyon\n",
};
