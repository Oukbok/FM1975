// Schriften mit dem Spiel ausliefern (Steam/offline, Wunsch Pascal): holt die Schriftdateien aus den
// Fontsource-Paketen der npm-Registry (dieselben Dateien wie Google Fonts, SIL Open Font License) und
// schreibt sie nach fonts/ – Dateien *.woff2, fonts/fonts.css (@font-face, eingebunden über
// src/styles/00-base.css), Lizenztexte LICENSE-*.txt und fonts/LICENSES.md.
// Nur nötig, wenn sich Familien/Schnitte ändern; das Ergebnis ist eingecheckt (kein Netz beim Bauen).
//   node scripts/fonts-vendor.mjs
// Neue Schnitte: FONTS unten ändern, Skript laufen lassen, Ergebnis prüfen (Größe!) und einchecken.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = 'fonts';
// Nur lateinische Zeichensätze (Latin + Latin-Ext für Namen wie „Ð Ł Ő Ș ğ“), mit unicode-range:
// der Browser lädt Latin-Ext erst, wenn ein solches Zeichen auf der Seite steht.
const SUBSETS = /-(latin|latin-ext)-/;
const FONTS = [
  // Titel, Menüs, Knöpfe, große Kennzahlen (--font-display)
  { pkg: '@fontsource/antonio', ver: '5.3.0', css: ['500.css', '600.css', '700.css'], name: 'Antonio' },
  // Text, Tabellen, Zahlen (--font-ui); 900 im CSS wird wie bisher aus 800 angenähert
  { pkg: '@fontsource/archivo', ver: '5.3.0', css: ['400.css', '500.css', '600.css', '700.css', '800.css'], name: 'Archivo' },
  // Zeitung (--np-serif): variabel mit allen Achsen – font-stretch: 70 % und optische Größe brauchen wdth/opsz
  { pkg: '@fontsource-variable/roboto-serif', ver: '5.3.0', css: ['full.css', 'full-italic.css'], name: 'Roboto Serif', family: 'Roboto Serif' },
  // Presse (Entwurf „Klassisch · Fraktur-Kopf“, Wunsch Pascal): Zeitungskopf in Fraktur, Text in Caslon
  { pkg: '@fontsource/unifrakturmaguntia', ver: '5.3.0', css: ['400.css'], name: 'UnifrakturMaguntia' },
  { pkg: '@fontsource/libre-caslon-text', ver: '5.3.0', css: ['400.css', '400-italic.css', '700.css'], name: 'Libre Caslon Text' },
];

const tmp = mkdtempSync(join(tmpdir(), 'fm1975-fonts-'));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const rules = [];
const licenses = [];
let bytes = 0;
for (const f of FONTS) {
  const dir = join(tmp, f.pkg.replace(/[@/]/g, '_'));
  mkdirSync(dir);
  const tgz = execFileSync('npm', ['pack', `${f.pkg}@${f.ver}`, '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim().split('\n').pop();
  execFileSync('tar', ['xzf', join(dir, tgz), '-C', dir]);
  const pkg = join(dir, 'package');
  const lic = `LICENSE-${f.pkg.split('/').pop()}.txt`;
  copyFileSync(join(pkg, 'LICENSE'), join(OUT, lic));
  licenses.push({ ...f, lic, first: readFileSync(join(pkg, 'LICENSE'), 'utf8').split('\n')[0].trim() });
  for (const css of f.css) {
    const text = readFileSync(join(pkg, css), 'utf8');
    for (const m of text.matchAll(/\/\*\s*([^*]+?)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)) {
      if (!SUBSETS.test(m[1])) continue;
      if (!/unicode-range/.test(m[2])) throw new Error(`unicode-range fehlt: ${f.pkg}/${css} (${m[1]})`);
      const src = /url\(\.\/files\/([^)]+\.woff2)\)\s*format\('([^']+)'\)/.exec(m[2]);
      if (!src) throw new Error(`keine woff2-Datei: ${f.pkg}/${css} (${m[1]})`);
      copyFileSync(join(pkg, 'files', src[1]), join(OUT, src[1]));
      bytes += statSync(join(OUT, src[1])).size;
      let body = m[2].replace(/src:[^;]+;/, `src: url(./${src[1]}) format('${src[2]}');`);
      if (f.family) body = body.replace(/font-family:[^;]+;/, `font-family: '${f.family}';`);
      rules.push(`/* ${m[1]} */\n@font-face {${body.replace(/\n\s*/g, '\n  ').replace(/\s+$/, '')}\n}`);
    }
  }
}
rmSync(tmp, { recursive: true, force: true });

writeFileSync(join(OUT, 'fonts.css'), `/* ERZEUGT von scripts/fonts-vendor.mjs – nicht von Hand ändern.
   Schriften des Spiels, lokal ausgeliefert (kein Google Fonts, läuft offline/unter Steam).
   Lizenzen: fonts/LICENSES.md (SIL Open Font License 1.1). */
${rules.join('\n\n')}
`);

writeFileSync(join(OUT, 'LICENSES.md'), `# Schriften im Spiel

Alle Schriften stehen unter der **SIL Open Font License 1.1** (OFL). Sie dürfen mit dem Spiel – auch einem
verkauften Spiel, etwa auf Steam – ausgeliefert werden, solange der Lizenztext beiliegt und die Schriftdateien
nicht allein verkauft werden. Nur UnifrakturMaguntia hat einen „Reserved Font Name“: die Datei wird unverändert
(so wie von Google Fonts/Fontsource) ausgeliefert, nie verändert unter diesem Namen.

Quelle der Dateien: Fontsource-Pakete der npm-Registry (identisch mit Google Fonts), übernommen mit
\`node scripts/fonts-vendor.mjs\`. Nur die Zeichensätze Latin und Latin-Ext (unicode-range).

| Schrift | Verwendung | Schnitte | Paket | Lizenztext |
|---|---|---|---|---|
${licenses.map((l) => `| ${l.name} | ${{ Antonio: 'Titel, Menüs, Knöpfe, große Kennzahlen (`--font-display`)', Archivo: 'Text, Tabellen, Zahlen (`--font-ui`)', 'Roboto Serif': 'Zeitung/Presse (`--np-serif`)', UnifrakturMaguntia: 'Zeitungskopf der Presse (`--np-mast`)', 'Libre Caslon Text': 'Text und Schlagzeilen der Presse (`--np-text`)' }[l.name]} | ${l.css.map((c) => c.replace('.css', '')).join(', ')} | \`${l.pkg}@${l.ver}\` | [${l.lic}](${l.lic}) |`).join('\n')}

${licenses.map((l) => `- ${l.name}: ${l.first}`).join('\n')}
`);
console.log(`Schriften: ${rules.length} @font-face, ${readdirSync(OUT).filter((x) => x.endsWith('.woff2')).length} Dateien, ${Math.round(bytes / 1024)} kB → ${OUT}/`);
