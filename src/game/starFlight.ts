// =============================================================================
// FLUCHT AUS DEM OSTBLOCK (Wunsch Pascal: vor der politischen Öffnung kein Wechsel in
// den Westen – nur durch sehr seltene Sonderereignisse mit Nachricht und Sperre)
// -----------------------------------------------------------------------------
// Einmal im Jahr (fester Tag je Saison, Herbst oder Frühjahr = Europapokal- und
// Länderspielreisen) setzt sich mit 50 % Wahrscheinlichkeit ein guter Spieler
// (Stärke ≥ 74, 19–30 Jahre) eines geschlossenen Landes (data/starRules.ts
// `EAST_OPEN`) bei einer Auslandsreise ab. Er schließt sich einem westlichen Verein
// passender Stärke an; wie damals üblich sperren ihn die Verbände für ein Jahr
// (volle Spieler: 30 Pflichtspiele). Vorbild: die Fälle der DDR-Oberliga 1976–1988.
// Beim DDR-Start fliehen auch Spieler der DDR-Vereine (nie aus deinem Verein).
// =============================================================================
import type { Game } from './state';
import { homeCountryKey } from './state';
import { EAST_OPEN, eastClosed } from '../data/starRules';
import { isDdrClub } from './ddrHome';
import { countryName, materializeWorldPlayer, removeWorldEntry, worldClubs, WP_FIELD as W } from './worldPool';
import { isLeagueClub } from '../engine/clubEconomy';
import { makeMessage, pushMessage } from '../engine/messages';
import { recordTransfer } from '../engine/history';
import { seededRng } from './legendFactory';
import { sellAbroad } from './aiOffers';

const MONTHS = ['10', '11', '03', '04', '09'];

/** Tag der Flucht in der Saison (fest je Spielstand). */
export function flightDay(g: Game, season: number): string {
  const r = seededRng(`flight|${g.youthSalt ?? ''}|${season}`);
  const m = MONTHS[Math.floor(r() * MONTHS.length)];
  const y = Number(m) >= 7 ? season : season + 1;
  return `${y}-${m}-${String(2 + Math.floor(r() * 26)).padStart(2, '0')}`;
}

export function starFlightDaily(g: Game, today: string): void {
  const m = Number(today.slice(5, 7));
  const season = Number(today.slice(0, 4)) - (m >= 7 ? 0 : 1);
  if (season >= 1991 || today !== flightDay(g, season) || !g.worldPool) return;
  const r = seededRng(`flight|${g.youthSalt ?? ''}|${season}|go`);
  if (r() >= 0.5) return;
  const clubs = worldClubs(g);
  const home = homeCountryKey(g);
  const year = season;
  // Kandidaten: Weltspieler geschlossener Länder + (DDR-Start) Profis der DDR-Vereine.
  type Cand = { id: string; ov: number; name: string; land: string; club: string; full: boolean };
  const cands: Cand[] = [];
  for (const w of g.worldPool.p) {
    const c = clubs.get(w[W.club]);
    const age = year - w[W.born];
    if (!c || w[W.youth] || w[W.ov] < 74 || age < 19 || age > 30 || g.simClubs?.[c.id]) continue;
    if (EAST_OPEN[c.country] == null || year >= EAST_OPEN[c.country]) continue;
    cands.push({ id: w[W.id], ov: w[W.ov], name: `${w[W.first]} ${w[W.last]}`, land: c.country, club: c.name, full: false });
  }
  if (g.ddrHome && year < EAST_OPEN.DDR) {
    for (const c of Object.values(g.clubs)) {
      if (c.id === g.managedClubId || c.guest || !isDdrClub(g, c.id)) continue;
      for (const id of c.playerIds) { const p = g.players[id]; if (p && p.overall >= 72 && p.age >= 19 && p.age <= 30 && !p.loan) cands.push({ id, ov: p.overall, name: p.fullName, land: 'DDR', club: c.name, full: true }); }
    }
  }
  if (!cands.length) return;
  // Gleich wahrscheinlich für alle guten Spieler: die größten Stars wurden besonders überwacht und privilegiert.
  const f = cands[Math.floor(r() * cands.length)];
  // Ziel: westlicher Verein nahe seiner Stärke – ein Verein ohne vollen Kader oder ein KI-Verein deiner Liga.
  type Dest = { id: string; name: string; land: string; s: number; full: boolean };
  const dests: Dest[] = [...clubs.values()].filter((c) => c.level <= 1 && !g.simClubs?.[c.id] && !eastClosed('Deutschland', c.country, year))
    .map((c) => ({ id: c.id, name: c.name, land: c.country, s: c.strength, full: false }));
  if (!f.full && EAST_OPEN[home] == null) {
    for (const c of Object.values(g.clubs)) {
      if (!isLeagueClub(c) || c.guest || c.id === g.managedClubId || c.playerIds.length < 11) continue;
      const ovs = c.playerIds.map((id) => g.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
      dests.push({ id: c.id, name: c.name, land: home, s: ovs.reduce((a, b) => a + b, 0) / ovs.length + 2, full: true });
    }
  }
  const near = dests.map((d) => ({ d, k: Math.abs(d.s - (f.ov - 2)) })).sort((a, b) => a.k - b.k).slice(0, 6);
  if (!near.length) return;
  const to = near[Math.floor(r() * near.length)].d;
  if (f.full) {
    const p = g.players[f.id];
    sellAbroad(g, p, g.clubs[p.clubId], to.name, 0, today, to.id);
  } else if (to.full) {
    const p = materializeWorldPlayer(g, f.id);
    if (!p) return;
    removeWorldEntry(g, f.id);
    const club = g.clubs[to.id];
    p.clubId = club.id; p.shirtNumber = 0;
    p.suspensionMatches = Math.max(p.suspensionMatches ?? 0, 30); // ein Jahr Sperre
    club.playerIds.push(p.id);
    recordTransfer(p, f.club, club.name, 0, today);
  } else {
    const w = g.worldPool.p.find((t) => t[W.id] === f.id)!;
    w[W.club] = to.id; w[W.youth] = 0;
    if (w.length > W.shirt) w.length = W.shirt;
  }
  const landName = f.land === 'DDR' ? 'der DDR' : countryName(f.land);
  pushMessage(g.messages, makeMessage({
    date: today, category: 'general', from: 'Sportpresse', relatedId: f.full ? undefined : f.id,
    subject: `Flucht in den Westen: ${f.name} setzt sich ab`,
    shortText: `Der Spieler von ${f.club} kehrt von einer Auslandsreise nicht zurück und schließt sich ${to.name} an.`,
    bodyText: `${f.name} (${f.club}, ${landName}) ist von einer Auslandsreise seines Vereins nicht zurückgekehrt. Er hat sich in den Westen abgesetzt und will künftig für ${to.name} (${to.land === 'DDR' ? 'DDR' : countryName(to.land)}) spielen.\n\n`
      + `Wie in solchen Fällen üblich, sperren ihn die Verbände für ein Jahr. In seiner Heimat gilt er als Republikflüchtling – zurück kann er vorerst nicht.`,
  }));
}
