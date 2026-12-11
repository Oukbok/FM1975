// =============================================================================
// Sprachschicht: deutsche Oberflächentexte aus dem Quellcode sammeln und mit den
// Wörterbüchern vergleichen (siehe docs/systems/i18n.md).
//   node scripts/i18n/extract.mjs                 Übersicht: fehlende Texte je Bereich
//   node scripts/i18n/extract.mjs --dump DATEI    fehlende Texte als JSON {datei: [texte]}
//   LANG=en (Standard) / DIRS=src/views,src/ui    Sprache / Ordner
// Gesammelt: JSX-Text (Element nur aus Text + Ausdrücken = ein Muster „{0} Spieler“),
// Zeichenketten, Template-Strings (`${n} Tore` → „{0} Tore“). Kennungen, CSS-Klassen,
// Vergleiche (=== 'x'), case-Marken und Typen werden übergangen.
// =============================================================================
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
const require = createRequire(join(process.cwd(), 'package.json'));
const ts = require('typescript');

const LANG = process.env.LANG_I18N ?? 'en';
const DIRS = (process.env.DIRS ?? 'src/shell,src/ui,src/components,src/screens,src/views,src/editor,src/game,src/engine,src/data').split(',');
const SKIP_DIRS = /src[\\/](i18n|data[\\/](legends|world)|types)([\\/]|$)/;
const SKIP_FILE = /namePools|faceImages|photoIndex|aiCrest|campWorldMap|Calibration|countryFlags|iconPaths|clubNames|nameEras|origins\.ts|worldSeed|sponsorNames|sponsorFirms|poolTowns|currencySuccessors|cityGeo|Lookup/;
const SKIP_ATTR = new Set(['className', 'class', 'key', 'id', 'src', 'href', 'type', 'name', 'role', 'style', 'htmlFor', 'd', 'fill', 'stroke', 'viewBox', 'transform', 'icon', 'k', 'tab', 'value', 'kind', 'variant', 'size', 'mode', 'screen', 'target', 'rel', 'autoComplete', 'inputMode', 'method', 'width', 'height', 'xmlns', 'pos', 'stat', 'lang', 'translate', 'data-i18n', 'data-ui', 'data-pri', 'cls', 'tone']);

const files = [];
function walk(d) {
  if (SKIP_DIRS.test(d)) return;
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(f) && !f.endsWith('.d.ts') && !SKIP_FILE.test(f) && !SKIP_DIRS.test(p)) files.push(p);
  }
}
DIRS.forEach((d) => existsSync(d) && walk(d));

const norm = (s) => s.replace(/\s+/g, ' ').trim();
const isId = (s) => /^[a-z0-9_\-.:\/#?=&%{}]+$/.test(s) || /^[A-Z0-9_]+$/.test(s) || /^[a-z][a-zA-Z0-9]*$/.test(s) || /^[A-Z][a-z0-9]+([A-Z][a-z0-9]*)+$/.test(s) || /^[.#\[][\w\-]/.test(s) || /(translate|calc|var|rgba?|scale|url)\(/.test(s) || /^\{\d+\}(px|ms|%|s|em|rem|deg|fr)?$/.test(s);
const isCss = (s) => s.split(/\s+/).every((w) => /^[a-z0-9]+(-[a-z0-9]+)+$/.test(w) || /^[a-z]{1,3}\d*$/.test(w) || /^(var|rgba?|calc)\(/.test(w));
const hasText = (s) => /[A-Za-zÄÖÜäöüß]{2}/.test(s.replace(/\{\d+\}/g, ''));
const keep = (s) => { const n = norm(s); return n && hasText(n) && !isId(n) && !isCss(n) && !/^(https?:|\.\/|\.\.\/|images\/|data:|#|\$|@)/.test(n) && !/^[\w.-]+\.(png|webp|jpg|svg|json|css|mp3|wav|woff2?)$/.test(n); };

function jsxTextNorm(raw) {
  if (!raw.includes('\n')) return raw;
  const lines = raw.split(/\r?\n/).map((l, i, a) => (i === 0 ? l.replace(/\s+$/, '') : i === a.length - 1 ? l.replace(/^\s+/, '') : l.trim())).filter((l) => l.length);
  return lines.join(' ');
}

function skipContext(n) {
  const p = n.parent;
  if (!p) return false;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p)) return true;
  if (ts.isLiteralTypeNode(p)) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === n) return true;
  if (ts.isPropertyAssignment(p) && p.name === n) return true;
  if (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken, ts.SyntaxKind.InKeyword].includes(p.operatorToken.kind)) return true;
  if (ts.isJsxAttribute(p) && SKIP_ATTR.has(p.name.getText())) return true;
  if (ts.isJsxExpression(p) && p.parent && ts.isJsxAttribute(p.parent) && SKIP_ATTR.has(p.parent.name.getText())) return true;
  if (ts.isCallExpression(p)) {
    const c = p.expression.getText();
    if (/^(console\.\w+|localStorage\.\w+|sessionStorage\.\w+|require|import|document\.(querySelector\w*|getElementById|createElement)|\w+\.(querySelector\w*|closest|matches|classList\.\w+|getAttribute|setAttribute|removeAttribute|hasAttribute|addEventListener|removeEventListener|startsWith|endsWith|includes|split|replace|indexOf|has|get|set|delete|getItem|setItem|toLocaleString|padStart|join|getPropertyValue|setProperty))$/.test(c)) return true;
  }
  return false;
}

const found = new Map(); // key -> Set(files)
const add = (s, f) => { const k = norm(s); if (!keep(k)) return; let e = found.get(k); if (!e) found.set(k, (e = new Set())); e.add(f); };

for (const f of files) {
  const rel = relative(process.cwd(), f).replace(/\\/g, '/');
  const sf = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const done = new Set();
  const visit = (n) => {
    if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
      const kids = n.children.filter((c) => !(ts.isJsxText(c) && c.containsOnlyTriviaWhiteSpaces));
      const onlyText = kids.length > 1 && kids.every((c) => ts.isJsxText(c) || (ts.isJsxExpression(c) && c.expression && !ts.isJsxElement(c.expression) && !ts.isJsxSelfClosingElement(c.expression) && !ts.isJsxFragment(c.expression) && !ts.isConditionalExpression(c.expression) && !ts.isBinaryExpression(c.expression)));
      if (onlyText && kids.some((c) => ts.isJsxText(c))) {
        let i = 0;
        const s = kids.map((c) => {
          if (ts.isJsxText(c)) return jsxTextNorm(c.text);
          const e = c.expression;
          if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) return e.text;
          return `{${i++}}`;
        }).join('');
        add(s, rel);
        kids.forEach((c) => ts.isJsxText(c) && done.add(c));
      }
    }
    if (ts.isJsxText(n) && !done.has(n)) add(jsxTextNorm(n.text), rel);
    else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !skipContext(n)) add(n.text, rel);
    else if (ts.isTemplateExpression(n) && !skipContext(n)) {
      add(n.head.text + n.templateSpans.map((sp, i) => `{${i}}` + sp.literal.text).join(''), rel);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}

// Wörterbuch laden
const dictDir = `src/i18n/locales/${LANG}`;
const dict = new Map();
if (existsSync(dictDir)) for (const f of readdirSync(dictDir)) if (f.endsWith('.json')) for (const [k, v] of Object.entries(JSON.parse(readFileSync(join(dictDir, f), 'utf8')))) dict.set(norm(k), v);

const missing = [...found].filter(([k]) => !dict.has(k));
const byArea = {};
for (const [k, fs] of missing) { const a = [...fs][0].split('/').slice(0, 3).join('/'); byArea[a] = (byArea[a] ?? 0) + 1; }
console.log(`Texte gesamt ${found.size}, übersetzt ${found.size - missing.length}, fehlen ${missing.length}`);
for (const [a, n] of Object.entries(byArea).sort((x, y) => y[1] - x[1]).slice(0, 60)) console.log(String(n).padStart(6), a);
const di = process.argv.indexOf('--dump');
if (di > 0) {
  const out = {};
  for (const [k, fs] of missing) { const f = [...fs][0]; (out[f] ??= []).push(k); }
  writeFileSync(process.argv[di + 1], JSON.stringify(out, null, 1));
}
