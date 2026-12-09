// Echte Kader ab 2022 (Wunsch Pascal 12/2026): Kaderspieler (src/data/legends/squads/) –
// Daten gültig, und beim Spielstart 2022/2024/2026 stehen sie bei ihren Vereinen mit ihrer Saisonstärke.
// Aufruf: npm run test:squads
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES } from '../src/data/legends';
import { checkCareer } from '../src/data/legends/career';
import { createNewGame } from '../src/game/newGame';
import { legendIds } from '../src/game/legendsGame';
import { ratedStrength } from '../src/game/legendFactory';
import { worldClubs, WP_FIELD as W } from '../src/game/worldPool';
import type { Game } from '../src/types';

let fails = 0;
const P4_MIN = 8; // Phase 4: dünnere Wikidata-Daten, besonders Amerika/Saudi-Arabien (nur Vereine, die es im Spiel gibt)
const fail = (m: string) => { fails++; console.log('FEHLER: ' + m); };
const ok = (m: string) => console.log('  ok  ' + m);

// --- 1) Daten -------------------------------------------------------------------
const SQ = BUILTIN_LEGENDS.filter((l) => l.squad);
const RATED = BUILTIN_LEGENDS.filter((l) => l.ratings);
{
  const bad: string[] = [];
  for (const l of SQ) {
    if (!LEGEND_COUNTRIES[l.country]) bad.push(`${l.id}: Land ${l.country}`);
    if (!l.career?.length) bad.push(`${l.id}: ohne Laufbahn`);
    else { const e = checkCareer(l.career, l.birth, () => true); if (e.length) bad.push(`${l.id}: ${e[0]}`); }
  }
  for (const l of RATED) for (const [y, v] of Object.entries(l.ratings!)) if (!/^(19|20)\d\d$/.test(y) || v < 30 || v > 99) bad.push(`${l.id}: Stärke ${y}:${v}`);
  if (bad.length) fail(`${bad.length} ungültige Einträge: ${bad.slice(0, 6).join(' | ')}`);
  else ok(`${SQ.length} Kaderspieler, ${RATED.length - SQ.length} ergänzte Starspieler, Länder, Laufbahnen und Stärken gültig`);
  const l = RATED.find((x) => x.ratings!['2023'] && x.ratings!['2024'])!;
  const mid = ratedStrength(l, 2023), want = l.ratings!['2023'];
  if (mid !== want) fail(`Saisonstärke ${l.id} 2023: ${mid} statt ${want}`); else ok(`Saisonstärke wird genau übernommen (${l.id} 2023 = ${mid})`);
}

// --- 2) Spielstarts ------------------------------------------------------------
const opts = (y: number) => ({ managedClubId: 'fra', startYear: y, manager: { name: 'T', nationality: 'GER', birthYear: 1975, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, legends: true } as any);
const byId = new Map(BUILTIN_LEGENDS.map((l) => [l.id, l]));
const avgTop = (xs: number[], n: number) => { const s = [...xs].sort((a, b) => b - a).slice(0, n); return s.length ? Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 : 0; };
for (const y of [2022, 2024, 2026]) {
  const g: Game = createNewGame(opts(y));
  const ids = legendIds(g);
  const wp = new Map((g.worldPool?.p ?? []).map((w) => [w[W.id], w]));
  const wc = worldClubs(g);
  // Verein → Stärken der Kader-/Starspieler mit Saisonstärke
  const at = new Map<string, number[]>();
  let off = 0, n = 0;
  for (const [key, pid] of Object.entries(g.legends2?.done ?? {})) {
    const def = byId.get(key); if (!def?.ratings || !pid || pid === '-' || pid === '~') continue;
    const p = g.players[pid]; const w = wp.get(pid);
    const club = p?.clubId ?? (w ? w[W.club] as string : undefined); if (!club) continue;
    const ov = p ? p.overall : Number(w![W.ov]);
    const want = ratedStrength(def, y);
    if (want != null && Math.abs(ov - want) > 3) off++;
    n++;
    (at.get(club) ?? at.set(club, []).get(club)!).push(ov);
  }
  if (off > n * 0.1) fail(`${y}: ${off} von ${n} weichen > 3 von der Saisonstärke ab`);
  const show = (ids: string[]) => ids.map((c) => { const k = at.has(c) ? c : 'w_' + c; return `${c} ${at.get(k)?.length ?? 0}/${avgTop(at.get(k) ?? [], 11)}`; }).join(', ');
  const lv = (cc: string, l: number) => {
    const cs = [...wc.values()].filter((c: any) => c.country === cc && c.level === l);
    const k = (id: string) => (at.has(id) ? id : 'w_' + id);
    const per = cs.map((c: any) => at.get(k(c.id))?.length ?? 0), str = cs.map((c: any) => avgTop(at.get(k(c.id)) ?? [], 11)).filter((x) => x > 0);
    return `${per.length ? Math.round(per.reduce((x, z) => x + z, 0) / per.length) : 0} (max ${Math.max(0, ...per)}, Stärke ${str.length ? Math.min(...str) : 0}–${str.length ? Math.max(...str) : 0})`;
  };
  ok(`${y}: ${ids.size} Stars/Kaderspieler, ${n} mit Saisonstärke (${off} abweichend); Kaderspieler je Verein: D1 ${(() => { const cs = Object.keys(g.clubs).filter((c) => !/^am\d/.test(c)); return Math.round(cs.reduce((x, c) => x + (at.get(c)?.length ?? 0), 0) / cs.length); })()}, D2 ${lv('Deutschland', 2)}, D3 ${lv('Deutschland', 3)}, ` +
    `ENG ${lv('England', 1)}, ESP ${lv('Spanien', 1)}, ITA ${lv('Italien', 1)}, FRA ${lv('Frankreich', 1)}`);
  // Phase 2 und 3: 1. Ligen NED/POR/BEL/TUR/SCO/AUT/SUI, 2. Ligen ENG/ESP/ITA/FRA
  const P23: [string, number, string][] = [['Niederlande', 1, 'NED'], ['Portugal', 1, 'POR'], ['Belgien', 1, 'BEL'], ['Tuerkei', 1, 'TUR'], ['Schottland', 1, 'SCO'], ['Oesterreich', 1, 'AUT'], ['Schweiz', 1, 'SUI'], ['England', 2, 'ENG2'], ['Spanien', 2, 'ESP2'], ['Italien', 2, 'ITA2'], ['Frankreich', 2, 'FRA2']];
  ok(`${y}: ${P23.map(([c, l, k]) => `${k} ${lv(c, l)}`).join(', ')}`);
  if (y <= 2024) for (const [c, l, k] of P23) {
    const cs = [...wc.values()].filter((x: any) => x.country === c && x.level === l);
    const avg = cs.length ? cs.reduce((x, z: any) => x + (at.get(at.has(z.id) ? z.id : 'w_' + z.id)?.length ?? 0), 0) / cs.length : 0;
    if (avg < 8) fail(`${y}: ${k} nur ${avg.toFixed(1)} Kaderspieler je Verein`);
  }
  // Phase 4: weitere 1. Ligen (Skandinavien, Osteuropa, Griechenland, Amerika, Saudi-Arabien)
  const P4: [string, string][] = [['Griechenland', 'GRE'], ['Daenemark', 'DEN'], ['Schweden', 'SWE'], ['Norwegen', 'NOR'], ['Polen', 'POL'], ['Tschechien', 'CZE'], ['Kroatien', 'CRO'], ['Serbien', 'SRB'], ['Ukraine', 'UKR'], ['Rumaenien', 'ROU'], ['Ungarn', 'HUN'], ['Russland', 'RUS'], ['Brasilien', 'BRA'], ['Argentinien', 'ARG'], ['USA', 'USA'], ['Saudi-Arabien', 'KSA']];
  ok(`${y}: ${P4.map(([c, k]) => `${k} ${lv(c, 1)}`).join(', ')}`);
  if (y <= 2024) for (const [c, k] of P4) {
    const cs = [...wc.values()].filter((x: any) => x.country === c && x.level === 1);
    const avg = cs.length ? cs.reduce((x, z: any) => x + (at.get(at.has(z.id) ? z.id : 'w_' + z.id)?.length ?? 0), 0) / cs.length : 0;
    if (avg < P4_MIN) fail(`${y}: ${k} nur ${avg.toFixed(1)} Kaderspieler je Verein`);
  }
  ok(`${y}: ${show(['muc', 'n_dor', 'n_lev', 's_vfb', 'fra', 'kai', 'ger-ulm', 'esp-madrid-weiss', 'eng-manchester-blau', 'ita-mailand-blau-schwarz', 'fra-paris'])}`);
}
console.log(fails ? `\n${fails} Fehler` : '\nEchte Kader: alles in Ordnung');
process.exit(fails ? 1 : 0);
