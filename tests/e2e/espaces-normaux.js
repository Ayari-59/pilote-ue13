// Les textes affichés utilisent des espaces insécables (typographie française, audit de la langue du 15/12/2026).
// Les anciens tests comparent les textes avec des espaces ordinaires : ce module, chargé avec
//   NODE_OPTIONS="--require ./espaces-normaux.js" node <test>.js
// fait lire innerText / textContent avec des espaces ordinaires dans les pages ouvertes par Playwright.
// Le test typographie.js, lui, se lance SANS ce module (il vérifie justement les espaces insécables).
const pw = require('playwright');
const norm = (v) => (typeof v === 'string' ? v.replace(/[\u00a0\u202f]/g, ' ') : Array.isArray(v) ? v.map(norm) : v);
// Expressions régulières des sélecteurs : une espace du test accepte aussi l'insécable affichée
const souple = (v) => (v instanceof RegExp ? new RegExp(v.source.replace(/ /g, '[ \\u00a0\\u202f]'), v.flags) : v);
const soupleOpts = (o) => (o && typeof o === 'object' ? { ...o, ...(o.name !== undefined ? { name: souple(o.name) } : {}), ...(o.hasText !== undefined ? { hasText: souple(o.hasText) } : {}), ...(o.hasNotText !== undefined ? { hasNotText: souple(o.hasNotText) } : {}) } : o);
let protoFait = false;
// Côté Node : innerText / textContent des locators et de la page (Playwright les lit dans un monde isolé)
const patcherProtos = (page) => {
  if (protoFait) return; protoFait = true;
  for (const proto of [Object.getPrototypeOf(page.locator('body')), Object.getPrototypeOf(page)]) {
    for (const m of ['innerText', 'textContent', 'allInnerTexts', 'allTextContents']) {
      const f = proto[m]; if (typeof f !== 'function') continue;
      proto[m] = async function (...a) { return norm(await f.apply(this, a)); };
    }
    for (const m of ['getByText', 'getByLabel', 'getByPlaceholder', 'getByTitle', 'getByAltText']) {
      const f = proto[m]; if (typeof f !== 'function') continue;
      proto[m] = function (t, o) { return f.call(this, souple(t), o); };
    }
    for (const m of ['getByRole', 'locator']) {
      const f = proto[m]; if (typeof f !== 'function') continue;
      proto[m] = function (a, o) { return f.call(this, a, soupleOpts(o)); };
    }
    if (typeof proto.filter === 'function') { const f = proto.filter; proto.filter = function (o) { return f.call(this, soupleOpts(o)); }; }
  }
};

const SCRIPT = () => {
  const remplacer = (proto, prop) => {
    const d = Object.getOwnPropertyDescriptor(proto, prop);
    if (!d || !d.get) return;
    Object.defineProperty(proto, prop, { ...d, get() { const v = d.get.call(this); return typeof v === 'string' ? v.replace(/[  ]/g, ' ') : v; } });
  };
  remplacer(HTMLElement.prototype, 'innerText');
  remplacer(Node.prototype, 'textContent');
};

for (const type of [pw.chromium, pw.firefox, pw.webkit]) {
  const launch = type.launch.bind(type);
  type.launch = async (...a) => {
    const b = await launch(...a);
    const newContext = b.newContext.bind(b);
    b.newContext = async (...x) => { const c = await newContext(...x); await c.addInitScript(SCRIPT); const np = c.newPage.bind(c); c.newPage = async (...y) => { const p = await np(...y); patcherProtos(p); return p; }; return c; };
    const newPage = b.newPage.bind(b);
    b.newPage = async (...x) => { const p = await newPage(...x); await p.context().addInitScript(SCRIPT); patcherProtos(p); return p; };
    return b;
  };
}
