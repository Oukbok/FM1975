// Schnellprobe (Entwicklung): neue Spiele in verschiedenen Jahren/Ländern, n Tage laufen lassen.
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { registerCountryData } from '../src/data/world/index';
import { CLUBS_ENG, SEASONS_ENG } from './fixtures/world/eng';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => true, onTransferWindow: () => true, onIndoorShow: () => false };
function tick(g: Game) { if (!processDay(g, ui)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } } }
const [club, year, country, days, reg] = process.argv.slice(2);
if (reg) registerCountryData('eng', CLUBS_ENG, SEASONS_ENG);
const { composeHome } = await import('../src/game/worldCompose');
const autoClub = club === 'auto' ? composeHome(country, Number(year))?.tier1[Number(process.env.PICK ?? 3)]?.id ?? 'fra' : club;
const t0 = Date.now();
const g = createNewGame({ managedClubId: autoClub, manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'rookie' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: Number(year), country } as any);
(g as any).simAutoManage = true;
console.log('neu', Date.now() - t0, 'ms', g.season, g.leagues.playerDivision.name, Object.keys(g.clubs).length, g.leagues.otherDivisions.map((d) => `${d.id}:${d.clubIds.length}`).join(' '), g.pointSystem);
console.log('euro', Object.entries(g.euroCups ?? {}).map(([k, c]) => `${k}:${c?.participantIds.length ?? '-'} eigene ${c?.participantIds.filter((id) => g.clubs[id] || g.simClubs[id]).map((id) => g.clubs[id]?.name ?? g.simClubs[id]?.name).join('/')} fremd ${c?.participantIds.filter((id) => !g.clubs[id] && !g.simClubs[id]).slice(0, 4).map((id) => g.euroClubs?.[id]?.name + '(' + g.euroClubs?.[id]?.country + ')').join(',')}`).join(' | '));
const t1 = Date.now();
for (let i = 0; i < Number(days || 30); i++) tick(g);
console.log('tage', Number(days || 30), Date.now() - t1, 'ms', g.calendar.currentDate, g.table.rows.slice(0, 3).map((r) => g.clubs[r.clubId]?.name).join(', '));
if (process.env.REG) {
  // Meldung & Ausländerregeln im Heimatland (Wunsch Pascal): Regel, Ausländer je Verein, Stärke-Quantile, Status der Meldung.
  const { homeRules, countsAsForeign, needsWorkPermit, workPermitOf } = await import('../src/engine/registration');
  const { regRows } = await import('../src/game/registrationComps');
  const y = Number(g.season.slice(0, 4));
  const clubs = Object.values(g.clubs).filter((c) => !c.guest);
  const fx = clubs.map((c) => c.playerIds.filter((id) => g.players[id] && countsAsForeign(g.players[id], y)).length);
  // Arbeitserlaubnis (engine/workPermit.ts): wer bräuchte eine, wer bekäme sie heute neu (ohne „gilt im Land“)?
  const all = clubs.flatMap((c) => c.playerIds.map((id) => g.players[id]).filter(Boolean));
  const need = all.filter((p) => needsWorkPermit(p, y));
  const res = need.map((p) => ({ p, r: workPermitOf(p, y, { ignoreHeld: true, buyer: p.clubId }) }));
  const routes: Record<string, number> = {};
  for (const x of res) routes[x.r.route] = (routes[x.r.route] ?? 0) + 1;
  const np = [res.filter((x) => !x.r.ok).length];
  console.log('erlaubnis', `Spieler ${all.length}, Ausländer ${all.filter((p) => !p.nationality || !['ENG', 'SCO', 'WAL', 'NIR', 'IRL'].includes(p.nationality)).length}, brauchen Erlaubnis ${need.length}, bekämen sie ${need.length - np[0]}`, JSON.stringify(routes));
  for (const x of res.sort((a, b) => b.p.overall - a.p.overall).slice(0, Number(process.env.SHOW ?? 8))) console.log('  ', x.p.fullName, x.p.nationality, x.p.age, x.p.overall, '→', x.r.short);
  // Weltspieler aus dem Ausland: Anteil, der eine Erlaubnis bekäme (Kaufkandidaten der KI)
  const { materializeWorldPlayer, dropWorldPlayer, WP_FIELD } = await import('../src/game/worldPool');
  const pool70 = (g.worldPool?.p ?? []).filter((w) => !w[WP_FIELD.youth] && w[WP_FIELD.ov] >= 70);
  const step = Math.max(1, Math.floor(pool70.length / 400));
  const cand = pool70.filter((_, i) => i % step === 0);
  const wr: Record<string, number> = {};
  let needN = 0;
  for (const w of cand) { const pl = materializeWorldPlayer(g, w[WP_FIELD.id]); if (!pl) continue; if (needsWorkPermit(pl, y)) { needN++; const r = workPermitOf(pl, y).route; wr[r] = (wr[r] ?? 0) + 1; } dropWorldPlayer(g, pl.id); }
  console.log('ausland', `Weltspieler ab Stärke 70 (gleichmäßige Stichprobe ${cand.length} von ${pool70.length}): brauchen ${needN}`, JSON.stringify(wr));
  const ov = clubs.flatMap((c) => c.playerIds.map((id) => g.players[id]?.overall ?? 0)).sort((a, b) => a - b);
  const q = (f: number) => ov[Math.floor(f * (ov.length - 1))];
  console.log('regel', homeRules(y).text);
  console.log('auslaender je verein max', Math.max(...fx), 'schnitt', (fx.reduce((a, b) => a + b, 0) / fx.length).toFixed(1), 'ohne erlaubnis (neu geprüft)', np[0], 'staerke q50/q90/q99', q(0.5), q(0.9), q(0.99));
  console.log('meldung', regRows(g).map((r) => `${r.label}: ${r.statusText} (${r.count}${r.max != null ? '/' + r.max : ''}, Frist ${r.deadline})`).join(' | '));
  const { compCheck, compList } = await import('../src/game/registrationComps');
  const ck = compCheck(g, 'league', compList(g, 'league'));
  console.log('zaehler', ck.counters.map((c) => `${c.label} ${c.value}${c.ok ? '' : ' (rot)'}`).join(' · '), ck.warnings.join(' '));
  console.log('hinweise', personOf(g).messages.filter((m) => /Meldung|gemeldet/.test(m.subject)).map((m) => m.subject).join(' | '));
}
if (process.env.NEXT) {
  const { startNextSeason } = await import('../src/game/season');
  let guard = 0;
  while (g.calendar.currentDate < `${Number(year) + 1}-06-29` && guard++ < 400) tick(g);
  const t2 = Date.now();
  startNextSeason(g);
  console.log('wechsel', Date.now() - t2, 'ms', g.season, g.leagues.playerDivision.name, g.table.rows.length, g.leagues.otherDivisions.map((d) => `${d.id}:${d.clubIds.length}`).join(' '), g.pointSystem);
  for (let i = 0; i < 60; i++) tick(g);
  console.log('weiter', g.calendar.currentDate, 'eigener', g.clubs[g.managedClubId]?.name, 'Liga', g.leagues.playerDivision.name);
}
if (process.env.LEG) {
  const done = Object.entries(g.legends2?.done ?? {});
  const pl = done.filter(([, id]) => id !== '-').map(([, id]) => g.players[id] ?? g.youthPlayers[id]).filter(Boolean);
  console.log('Legenden', done.length, 'erschienen', pl.length, pl.slice(0, 6).map((p) => `${p.fullName} ${p.age} J. ${p.overall}`).join(' | '));
}
