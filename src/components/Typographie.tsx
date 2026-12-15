"use client";
import { useEffect } from "react";
import { typographie } from "@/lib/typographie";

/** Éléments dont le texte ne doit jamais être retouché (saisie, code, styles). */
const EXCLUS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE", "NOSCRIPT", "TEMPLATE"]);

function exclu(n: Node): boolean {
  for (let p = n.parentElement; p; p = p.parentElement) {
    if (EXCLUS.has(p.tagName) || p.isContentEditable || p.hasAttribute("data-sans-typo")) return true;
  }
  return false;
}

/** Texte des nœuds texte qui précèdent `n` dans le même parent (React découpe « {n} élève(s) »). */
function avant(n: Text): string {
  let t = "";
  for (let p = n.previousSibling; p; p = p.previousSibling) {
    if (p.nodeType !== Node.TEXT_NODE) break;
    t = (p.nodeValue ?? "") + t;
  }
  return t;
}

function corriger(n: Text) {
  const v = n.nodeValue;
  if (!v || !/[:;?!«»\d]|\(s\)/.test(v) || exclu(n)) return;
  const c = typographie(v, avant(n));
  if (c !== v) n.nodeValue = c;
}

function parcourir(racine: Node) {
  if (racine.nodeType === Node.TEXT_NODE) { corriger(racine as Text); return; }
  if (racine.nodeType !== Node.ELEMENT_NODE || EXCLUS.has((racine as Element).tagName)) return;
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) corriger(n as Text);
}

/**
 * Applique la typographie française (espaces insécables, pluriels) à tout le texte affiché,
 * y compris les textes saisis par les établissements (guides, cours, consignes).
 * Purement visuel : les données enregistrées ne changent pas.
 */
export function Typographie() {
  useEffect(() => {
    parcourir(document.body);
    // Le titre de l'onglet aussi
    const titre = typographie(document.title);
    if (titre !== document.title) document.title = titre;
    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") corriger(m.target as Text);
        else m.addedNodes.forEach(parcourir);
      }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, []);
  return null;
}
