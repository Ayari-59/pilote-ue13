"use client";
import { useEffect, useMemo, useState } from "react";
import { Upload, FileSpreadsheet, GraduationCap, Building2, Download, CheckCircle2, AlertTriangle, Copy, History, RotateCcw } from "lucide-react";
import { actions, getState, useAppState, estModeConnecte } from "@/lib/store";
import { preparerEmailInvitation } from "@/lib/cloud";
import { CHAMPS, MODELES, PRENOM_DANS_NOM, DOMAINE_PROVISOIRE, analyser, detecterColonnes, emailProvisoire, lireFichier, lireTexte, type Feuille, type TypeImport } from "@/lib/import";
import { formatDateHeure, profilDepuisTexte, promoLabel } from "@/lib/rules";

/** Profil d'une ligne importée : colonne « Alternance » si présente, sinon classe libellée « alternance » ou « apprentis » */
const profilLigne = (v: Record<string, string>) =>
  profilDepuisTexte(v.alternance) ?? (/alternan|apprenti/i.test(v.classe ?? "") ? profilDepuisTexte(v.classe) : undefined);
import type { Promo } from "@/lib/types";
import { Badge, Button, Callout, Card, Checkbox, Field, FilterChips, Input, PageHeader, Select, toast, cx, Hypothese } from "@/components/ui";

type Source = "ecoledirecte" | "pronote";
const NOMS: Record<Source, string> = { ecoledirecte: "École Directe", pronote: "Pronote" };
const lireSource = (): Source => { try { return localStorage.getItem("ue13-import-source") === "pronote" ? "pronote" : "ecoledirecte"; } catch { return "ecoledirecte"; } };

export default function ImportListes() {
  const s = useAppState();
  const [source, setSourceEtat] = useState<Source>("ecoledirecte");
  useEffect(() => setSourceEtat(lireSource()), []); // dernier logiciel utilisé
  const setSource = (x: Source) => { setSourceEtat(x); try { localStorage.setItem("ue13-import-source", x); } catch { /* navigateur sans stockage */ } };
  const [colle, setColle] = useState("");
  const [type, setType] = useState<TypeImport>("eleves");
  const [fichier, setFichier] = useState("");
  const [feuille, setFeuille] = useState<Feuille | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [promoDefaut, setPromoDefaut] = useState<Promo>("DCG1");
  const [inviter, setInviter] = useState(true);
  const [vue, setVue] = useState<"tous" | "nouveau" | "maj" | "doublon" | "erreur">("tous");
  const [erreur, setErreur] = useState("");
  const [domaine, setDomaine] = useState("");

  const analyse = useMemo(() => (feuille ? analyser(s, type, feuille, mapping, { promoDefaut, classeFichier: feuille.meta.classe, domaine }) : []), [s, type, feuille, mapping, promoDefaut, domaine]);
  const nb = (st: string) => analyse.filter((l) => l.statut === st).length;
  const nouveaux = analyse.filter((l) => l.statut === "nouveau");
  const majs = analyse.filter((l) => l.statut === "maj");
  const sansEmail = nouveaux.filter((l) => !l.valeurs.email).length;

  const reset = () => { setFeuille(null); setFichier(""); setMapping({}); setErreur(""); setVue("tous"); setColle(""); };
  const charger = (fe: Feuille, nom: string) => {
    if (!fe.lignes.length) { setErreur("Le fichier ne contient aucune ligne de données."); return; }
    const m = detecterColonnes(type, fe.colonnes, fe.lignes);
    setFeuille(fe); setFichier(nom); setMapping(m);
    // pas de colonne e-mail de l'élève (liste de classe sans e-mail) : pas d'invitation par défaut
    if (type === "eleves") setInviter(!!m.email);
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    setErreur("");
    try {
      charger(await lireFichier(f), f.name);
    } catch {
      setErreur(`Lecture impossible : vérifiez qu'il s'agit d'un fichier CSV, TXT ou Excel (.xlsx, .xls) exporté de ${NOMS[source]}.`);
    }
  };
  const onColler = () => {
    setErreur("");
    if (!colle.trim()) return;
    try { charger(lireTexte(colle), `Liste collée depuis ${NOMS[source]}`); } catch { setErreur("Lecture impossible : collez la liste avec sa ligne d'intitulés (Nom, Prénom, Classe…)."); }
  };

  const importer = () => {
    const auteur = "Claire Morel";
    if (type === "eleves") {
      majs.forEach((l) => l.cibleId && actions.majEmail("etudiant", l.cibleId, l.valeurs.email));
      actions.importerEtudiants(nouveaux.map((l) => ({
        prenom: l.valeurs.prenom, nom: l.valeurs.nom, promo: l.promo ?? promoDefaut, statutInscription: "Inscrit cursus complet", alternance: profilLigne(l.valeurs),
        email: l.valeurs.email || `${l.valeurs.prenom}.${l.valeurs.nom}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") + "@" + DOMAINE_PROVISOIRE,
      })), { type: "Élèves", fichier, crees: nouveaux.length, ignores: analyse.length - nouveaux.length - majs.length, auteur });
    } else {
      actions.importerTuteurs(nouveaux.map((l) => ({
        prenom: l.valeurs.prenom, nom: l.valeurs.nom, entreprise: l.valeurs.entreprise, fonction: l.valeurs.fonction,
        email: l.valeurs.email, telephone: l.valeurs.telephone,
      })), { type: "Entreprises / tuteurs", fichier, crees: nouveaux.length, ignores: analyse.length - nouveaux.length, auteur });
    }
    if (inviter) {
      const st = getState(); // état à jour juste après l'import
      const keys = type === "eleves"
        ? [...st.etudiants.slice(-nouveaux.length), ...st.etudiants.filter((e) => majs.some((l) => l.cibleId === e.id))].filter((e) => !emailProvisoire(e.email)).map((e) => `etudiant:${e.id}`)
        : st.tuteurs.slice(-nouveaux.length).map((t) => `tuteur:${t.id}`);
      actions.inviter(keys);
      if (estModeConnecte()) {
        const r = preparerEmailInvitation([...nouveaux, ...majs].map((l) => l.valeurs.email).filter((e) => e && !emailProvisoire(e)));
        toast(`${nouveaux.length} ${type === "eleves" ? "élève(s)" : "tuteur(s)"} importé(s)${majs.length ? `, ${majs.length} e-mail(s) complété(s)` : ""}. ${r === "copie" ? "Adresses copiées : collez-les en copie cachée dans votre messagerie." : r === "mail" ? "L'e-mail d'invitation est prêt dans votre messagerie." : "Aucune adresse e-mail à inviter."}`, "info");
        reset();
        return;
      }
    }
    toast(`${nouveaux.length} ${type === "eleves" ? "élève(s)" : "tuteur(s)"} importé(s)${majs.length ? `, ${majs.length} e-mail(s) complété(s)` : ""}${inviter ? " et invité(s) (envoi simulé)" : ""}${type === "eleves" && sansEmail ? ` · ${sansEmail} sans e-mail : à compléter dans Administration` : ""}`);
    reset();
  };

  const copierModele = async () => {
    try { await navigator.clipboard.writeText(MODELES[type]); toast("Modèle copié : collez-le dans un tableur"); } catch { toast("Copie impossible dans ce navigateur", "error"); }
  };
  const telechargerModele = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + MODELES[type]], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = `modele_import_${type}.csv`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const champs = CHAMPS[type];
  const requisOk = champs.filter((c) => c.requis).every((c) => mapping[c.key]);
  const autre: TypeImport = type === "eleves" ? "entreprises" : "eleves";
  const mappingAutre = feuille && !requisOk ? detecterColonnes(autre, feuille.colonnes, feuille.lignes) : null;
  const suggererAutre = !!mappingAutre && CHAMPS[autre].filter((c) => c.requis).every((c) => mappingAutre[c.key]);
  const lignesVues = analyse.filter((l) => vue === "tous" || l.statut === vue).slice(0, 200);

  return (
    <div>
      <PageHeader eyebrow="Paramètres" icon={Upload} title="Import École Directe ou Pronote"
        subtitle="Importez la liste des élèves ou des entreprises et tuteurs à partir d'un export École Directe ou Pronote (CSV, TXT ou Excel), ou en collant la liste. Les colonnes sont reconnues automatiquement, les doublons et erreurs sont écartés avant l'import." />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card title="1. Logiciel et type de liste" icon={FileSpreadsheet}>
            <div className="mb-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Logiciel de vie scolaire">
              <span className="text-sm text-slate-600">Liste exportée de</span>
              {(["ecoledirecte", "pronote"] as const).map((x) => (
                <button key={x} type="button" role="radio" aria-checked={source === x} onClick={() => setSource(x)}
                  className={cx("rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset transition", source === x ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")}>{NOMS[x]}</button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {([["eleves", "Élèves", "Nom, prénom, classe, e-mail", GraduationCap], ["entreprises", "Entreprises et tuteurs", "Entreprise, tuteur, fonction, contact", Building2]] as const).map(([id, titre, desc, Icon]) => (
                <button key={id} type="button" onClick={() => { setType(id); reset(); }}
                  className={cx("flex items-start gap-3 rounded-lg p-4 text-left ring-1 ring-inset transition", type === id ? "bg-indigo-50 ring-2 ring-indigo-500" : "bg-white ring-slate-200 hover:bg-slate-50")}>
                  <Icon className={cx("h-5 w-5", type === id ? "text-indigo-600" : "text-slate-500")} />
                  <span><span className="block font-medium text-slate-800">{titre}</span><span className="text-xs text-slate-500">{desc}</span></span>
                </button>
              ))}
            </div>
          </Card>

          <Card title={`2. Fichier exporté de ${NOMS[source]}`} icon={Upload} actions={feuille && <Button size="sm" variant="ghost" icon={RotateCcw} onClick={reset}>Changer de fichier</Button>}>
            {!feuille ? (
              <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 px-6 py-10 text-center hover:border-indigo-400 hover:bg-indigo-50/30">
                <FileSpreadsheet className="h-9 w-9 text-indigo-500" />
                <span className="mt-2 text-sm font-medium text-slate-700">Glissez le fichier ici ou cliquez pour le choisir</span>
                <span className="mt-1 text-xs text-slate-500">{source === "pronote"
                  ? "Liste d'élèves Pronote (.csv, .txt, .xlsx, .xls) : la colonne « Élève » (NOM Prénom), la classe et l'e-mail sont reconnus ; les colonnes des responsables sont ignorées"
                  : "Liste de classe École Directe (.xlsx, .xls) ou CSV : le bandeau du haut (classe, professeur principal, effectif) est reconnu automatiquement"}</span>
                <input type="file" accept=".csv,.txt,.tsv,.xlsx,.xls" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            ) : (
              <div className="space-y-1 text-sm text-slate-700">
                <p><b>{fichier}</b> — {feuille.lignes.length} ligne(s), {feuille.colonnes.length} colonne(s){feuille.meta.ligneEntete > 1 ? `, intitulés lus en ligne ${feuille.meta.ligneEntete}` : ""}</p>
                {(feuille.meta.classe || feuille.meta.annee) && <p className="text-xs text-slate-500">{feuille.meta.classe && <>Classe : <b>{feuille.meta.classe}</b></>}{feuille.meta.classe && feuille.meta.annee && " · "}{feuille.meta.annee && <>Année scolaire {feuille.meta.annee}</>}</p>}
              </div>
            )}
            {!feuille && (
              <div className="mt-4">
                <label htmlFor="liste-collee" className="text-sm font-medium text-slate-700">… ou collez la liste</label>
                <p className="text-xs text-slate-500">{source === "pronote" ? "Dans Pronote, sélectionnez toute la liste (Ctrl+A), copiez-la (Ctrl+C) et collez-la ici (Ctrl+V), avec la ligne d'intitulés." : "Copiez les lignes depuis votre tableur, avec la ligne d'intitulés, et collez-les ici."}</p>
                <textarea id="liste-collee" value={colle} onChange={(e) => setColle(e.target.value)} rows={4} placeholder={"Élève\tClasse\tE-mail\nDUPONT Marie\tDCG 1\tmarie.dupont@exemple.fr"}
                  className="mt-1.5 block w-full rounded-lg border-0 px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-500" />
                <Button size="sm" variant="secondary" className="mt-2" disabled={!colle.trim()} onClick={onColler}>Lire la liste collée</Button>
              </div>
            )}
            {erreur && <div className="mt-3"><Callout tone="rose" icon={AlertTriangle}>{erreur}</Callout></div>}
          </Card>

          {feuille && suggererAutre && (
            <Callout tone="amber" icon={AlertTriangle} title={`Ce fichier ressemble à une liste ${autre === "eleves" ? "d'élèves" : "d'entreprises et de tuteurs"}`}>
              <span className="block">Les colonnes ne correspondent pas au type choisi à l&apos;étape 1.</span>
              <Button size="sm" className="mt-2" onClick={() => { setType(autre); setMapping(mappingAutre!); }}>Importer comme {autre === "eleves" ? "liste d'élèves" : "entreprises et tuteurs"}</Button>
            </Callout>
          )}
          {feuille && !requisOk && !suggererAutre && (
            <Callout tone="amber" icon={AlertTriangle} title="Colonnes non reconnues automatiquement">
              Associez les colonnes à l&apos;étape 3 à l&apos;aide des listes déroulantes. Colonnes lues dans le fichier : {feuille.colonnes.join(", ") || "aucune"}.
            </Callout>
          )}
          {feuille && (
            <Card title="3. Correspondance des colonnes" icon={FileSpreadsheet} subtitle="Vérifiez la détection automatique et corrigez si besoin">
              <div className="grid gap-3 sm:grid-cols-2">
                {champs.map((c) => (
                  <Field key={c.key} label={`${c.libelle}${c.requis ? " *" : ""}`} error={c.requis && !mapping[c.key] ? "Colonne obligatoire non trouvée" : undefined}>
                    <Select value={mapping[c.key] ?? ""} onChange={(e) => setMapping({ ...mapping, [c.key]: e.target.value })}>
                      <option value="">— Ignorer —</option>
                      {c.key === "prenom" && type === "eleves" && <option value={PRENOM_DANS_NOM}>Dans la colonne Nom (« NOM Prénom »)</option>}
                      {feuille.colonnes.map((col) => <option key={col} value={col}>{col}</option>)}
                    </Select>
                  </Field>
                ))}
                {type === "eleves" && !mapping.email && (
                  <Field label="Domaine de messagerie des élèves (facultatif)" hint="L'export ne contient pas d'e-mail. Si les adresses suivent le modèle prenom.nom@domaine, indiquez le domaine ; sinon laissez vide et complétez-les ensuite.">
                    <Input placeholder="ex. lycee-exemple.fr" value={domaine} onChange={(e) => setDomaine(e.target.value)} />
                  </Field>
                )}
                {type === "eleves" && (
                  <Field label="Promotion par défaut" hint="Utilisée si la classe ne contient pas « DCG 1 », « DCG 2 » ou « DCG 3 ».">
                    <Select value={promoDefaut} onChange={(e) => setPromoDefaut(e.target.value as Promo)}>{(["DCG1", "DCG2", "DCG3"] as const).map((p) => <option key={p} value={p}>{promoLabel(p)}</option>)}</Select>
                  </Field>
                )}
              </div>
            </Card>
          )}

          {feuille && requisOk && (
            <Card title="4. Vérification avant import" icon={CheckCircle2}
              actions={<FilterChips value={vue} onChange={setVue} options={[{ value: "tous", label: "Toutes", count: analyse.length }, { value: "nouveau", label: "À importer", count: nb("nouveau") }, ...(nb("maj") ? [{ value: "maj" as const, label: "E-mails complétés", count: nb("maj") }] : []), { value: "doublon", label: "Doublons", count: nb("doublon") }, { value: "erreur", label: "Erreurs", count: nb("erreur") }]} />} padded={false}>
              <div className="max-h-96 overflow-auto">
                <table className="min-w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <tr><th className="px-4 py-2">Ligne</th>{champs.filter((c) => mapping[c.key] || (c.key === "email" && type === "eleves" && domaine)).map((c) => <th key={c.key} className="px-3 py-2">{c.libelle}</th>)}{type === "eleves" && <th className="px-3 py-2">Promo</th>}{type === "eleves" && <th className="px-3 py-2">Profil</th>}<th className="px-3 py-2">Résultat</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lignesVues.map((l) => (
                      <tr key={l.index} className={l.statut === "erreur" ? "bg-rose-50/60" : l.statut === "doublon" ? "bg-amber-50/60" : ""}>
                        <td className="px-4 py-1.5 text-xs text-slate-500">{feuille.numeros[l.index] ?? l.index + 2}</td>
                        {champs.filter((c) => mapping[c.key] || (c.key === "email" && type === "eleves" && domaine)).map((c) => <td key={c.key} className="px-3 py-1.5">{l.valeurs[c.key] || <span className="text-slate-300">—</span>}</td>)}
                        {type === "eleves" && <td className="px-3 py-1.5">{l.promo ? <Badge tone="indigo">{promoLabel(l.promo)}</Badge> : "—"}</td>}
                        {type === "eleves" && <td className="px-3 py-1.5">{profilLigne(l.valeurs) ? <Badge tone="violet">{profilLigne(l.valeurs) === "Apprentissage" ? "Apprenti" : "Contrat pro"}</Badge> : <span className="text-xs text-slate-500">Scolaire</span>}</td>}
                        <td className="px-3 py-1.5">{l.statut === "nouveau" ? <Badge tone="emerald">À importer</Badge> : l.statut === "maj" ? <Badge tone="indigo">{l.motif}</Badge> : <Badge tone={l.statut === "erreur" ? "rose" : "amber"}>{l.motif}</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
                <Checkbox checked={inviter} onChange={setInviter} label={`Envoyer une invitation d'accès aux ${type === "eleves" ? "élèves" : "tuteurs"} importés`} />
                <Button icon={Upload} disabled={!nouveaux.length && !majs.length} onClick={importer}>{nouveaux.length || !majs.length ? `Importer ${nouveaux.length} ${type === "eleves" ? "élève(s)" : "tuteur(s)"}` : `Compléter ${majs.length} e-mail(s)`}</Button>
              </div>
              {type === "eleves" && sansEmail > 0 && <div className="px-5 pb-4"><Callout tone="amber" title={`${sansEmail} élève(s) sans adresse e-mail`}>{source === "pronote" ? "Cette liste ne contient pas l'e-mail des élèves." : "Les listes de classe École Directe ne contiennent pas les e-mails."} Ces élèves sont créés avec une adresse provisoire et ne reçoivent pas d&apos;invitation. Complétez-les ensuite dans Administration (bouton « E-mail » sur chaque ligne), ou importez un second fichier Nom ; Prénom ; E-mail : les adresses seront ajoutées aux élèves existants.</Callout></div>}
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {source === "pronote" ? (
            <Card title="Comment exporter depuis Pronote" icon={FileSpreadsheet}>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                <li>Dans Pronote, onglet <b>Ressources › Élèves › Liste</b>, choisissez la ou les classes DCG.</li>
                <li>Affichez au besoin les colonnes utiles (Classe, Adresse e-mail) avec le bouton de personnalisation de la liste.</li>
                <li>Cliquez sur l&apos;icône d&apos;export de la liste (format CSV ou tableur), ou sélectionnez toute la liste (Ctrl+A), copiez-la et collez-la dans la zone prévue.</li>
                <li>Déposez le fichier ici sans le modifier : la colonne « Élève » (NOM Prénom), la classe et l&apos;e-mail sont reconnus. Les colonnes des responsables légaux sont ignorées.</li>
                <li>Date de naissance, sexe, régime, INE et groupes ne sont pas importés (minimisation des données, RGPD).</li>
              </ol>
              <div className="mt-3 space-y-1"><Hypothese texte="Format Pronote à confirmer" /><p className="text-xs text-slate-500">Intitulés Pronote courants pris en charge (Élève, Nom, Prénom, Classe(s), Adresse e-mail…). En cas d&apos;écart, corrigez la correspondance à l&apos;étape 3.</p></div>
            </Card>
          ) : (
            <Card title="Comment exporter depuis École Directe" icon={FileSpreadsheet}>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                <li>Dans École Directe, ouvrez la liste des élèves de la classe et exportez-la au format Excel.</li>
                <li>Déposez le fichier ici, sans le modifier : le bandeau, la colonne « Nom » (NOM Prénom) et la classe sont reconnus automatiquement.</li>
                <li>La date de naissance et le sexe ne sont pas importés : ils ne servent pas au suivi (minimisation des données, RGPD).</li>
                <li>Ajoutez les e-mails (domaine de l&apos;établissement, second fichier ou saisie) avant d&apos;envoyer les invitations.</li>
              </ol>
              <div className="mt-3 space-y-1"><Hypothese texte="Export entreprises à confirmer" /><p className="text-xs text-slate-500">Format vérifié sur une liste de classe École Directe (export Excel, nov. 2026).</p></div>
            </Card>
          )}
          <Card title="Modèle de fichier" icon={Download}>
            <p className="text-sm text-slate-600">À utiliser si votre export ne contient pas les bonnes colonnes.</p>
            <pre tabIndex={0} className="mt-2 overflow-x-auto rounded-md bg-slate-50 p-2 text-xs text-slate-600">{MODELES[type]}</pre>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="secondary" icon={Download} onClick={telechargerModele}>Télécharger (.csv)</Button>
              <Button size="sm" variant="ghost" icon={Copy} onClick={copierModele}>Copier</Button>
            </div>
          </Card>
          <Card title="Historique des imports" icon={History}>
            {s.imports.length === 0 ? <p className="text-sm text-slate-500">Aucun import.</p> : (
              <ul className="space-y-2 text-xs text-slate-600">
                {s.imports.map((i, k) => <li key={k} className="rounded-md border border-slate-200 p-2"><p className="font-medium text-slate-800">{i.type} · {i.crees} créé(s), {i.ignores} ignoré(s)</p><p>{i.fichier}</p><p className="text-slate-500">{formatDateHeure(i.date)} — {i.auteur}</p></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
