// =============================================================================
// WELTMARKT ZWISCHEN SPIELERLIGA UND WELT (Wunsch Pascal: Starspieler sind normale
// Marktteilnehmer weltweit – gilt für alle guten Spieler, nicht nur Stars)
// -----------------------------------------------------------------------------
// 1) KI-Vereine der Spielerliga kaufen im Ausland echte Weltspieler (`buyWorldPlayer`,
//    aus aiClubs.ts `buyExternal` vor dem erzeugten Zugang): ab Stärke 76, nach Bedarf
//    und Anziehungskraft (Ruf + 6), Alter 20–30, ohne Eisernen Vorhang; der Spieler muss
//    wollen (game/playerWishesGame.ts `willJoin`), Ausländerregel wie jeder Kauf, und seine
//    Mindestforderung muss in den Gehaltsrahmen passen (`canPay` = aiClubs.ts `aiCanPay`).
// 2) Topvereine im Ausland kaufen Leistungsträger der KI-Vereine (`worldBuysFromLeague`,
//    20. Juli): ab Stärke 82, 21–29 Jahre, Käufer mindestens so stark wie der Spieler − 3 und
//    stärker als sein Verein; selten in den 1970ern (Italien bis 1980 zu), höchstens vier je
//    Sommer. Der Spieler läuft als Weltspieler weiter (aiOffers.ts `sellAbroad`).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { homeCountryKey } from './state';
import { GROUP_OF, type PosGroup } from '../engine/aiManager';
import { isLeagueClub, marketValueFor } from '../engine/clubEconomy';
import { economyScale } from '../engine/economy';
import { bookTransfer } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { closedForForeigners, eastClosed } from '../data/starRules';
import { dropWorldPlayer, materializeWorldPlayer, removeWorldEntry, worldClubs, worldValue, WP_FIELD as W } from './worldPool';
import { isDdrClub } from './ddrHome';
import { willJoin } from './playerWishesGame';
import { aiCanLose, aiForeignRoom } from './aiForeign';
import { sellAbroad } from './aiOffers';
import { seededRng } from './legendFactory';
import { clubPower } from './worldInvestors';
import { OVERSEAS_MARKET } from '../data/worldInvestors';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const r5k = (v: number) => Math.round(v / 5000) * 5000;

/**
 * Echter Weltspieler für den Bedarf eines KI-Vereins (siehe Kopf). Rückgabe: der neue Spieler
 * samt Ablöse und Herkunft – oder null (dann wie bisher ein erzeugter Zugang).
 */
export function buyWorldPlayer(g: Game, club: Club, group: PosGroup, want: { min: number; ideal: number }, quality: boolean, today: string, rng: () => number,
  canPay?: (p: Player, wage: number) => boolean): { p: Player; fee: number; from: string } | null {
  const pool = g.worldPool;
  const top = Math.min(want.ideal + (quality ? 4 : 1), (club.reputation ?? 50) + 6);
  if (!pool || top < 76) return null;
  const year = Number(today.slice(0, 4));
  const clubs = worldClubs(g);
  const home = homeCountryKey(g);
  const land = g.ddrHome && isDdrClub(g, club.id) ? 'DDR' : home;
  const loans = g.worldTransfers?.l ?? {};
  const cands: { id: string; s: number; from: string; fee: number }[] = [];
  for (const w of pool.p) {
    if (w[W.youth] || w[W.ov] < want.min || w[W.ov] > top || GROUP_OF[w[W.pos]] !== group || loans[w[W.id]]) continue;
    const age = year - w[W.born];
    if (age < 20 || age > 30) continue;
    const c = clubs.get(w[W.club]);
    if (!c || g.simClubs?.[c.id] || c.country === home || eastClosed(c.country, land, year)) continue;
    const fee = r5k(worldValue(w, year) * (1.05 + rng() * 0.35) * (c.strength >= w[W.ov] - 2 ? 1.2 : 1));
    if (fee > club.finances.transferBudget) continue;
    cands.push({ id: w[W.id], s: -Math.abs(w[W.ov] - want.ideal) * 2 + (quality ? Math.max(0, w[W.ov] - want.ideal) * 1.5 : 0) + Math.max(0, 25 - age) * 0.4 + rng() * 5, from: c.name, fee });
  }
  cands.sort((a, b) => b.s - a.s);
  for (const c of cands.slice(0, 3)) {
    const had = !!g.players[c.id];
    const p = materializeWorldPlayer(g, c.id);
    if (!p) continue;
    const join = aiForeignRoom(g, club, p) ? willJoin(g, p, club, rng) : null;
    const wage = join ? Math.round(join.wishes.demand.min) : 0;
    if (!join?.ok || (canPay && !canPay(p, wage))) { if (!had) dropWorldPlayer(g, c.id); continue; }
    removeWorldEntry(g, c.id);
    p.clubId = club.id;
    p.shirtNumber = 0;
    p.contract.weeklyWage = wage;
    p.contract.expiryDate = `${year + 2 + Math.floor(rng() * 3)}-06-30`;
    p.contract.transferValue = marketValueFor(p, year);
    g.players[p.id] = p;
    club.playerIds.push(p.id);
    club.finances.transferBudget -= c.fee;
    bookTransfer(club, c.fee, true, p.fullName, today, club.isPlayerControlled);
    recordTransfer(p, c.from, club.name, Math.round(c.fee * economyScale(year)), today);
    return { p, fee: c.fee, from: c.from };
  }
  return null;
}

/** Sommer (20. Juli): Topvereine im Ausland kaufen Leistungsträger der KI-Vereine (siehe Kopf). */
export function worldBuysFromLeague(g: Game, today: string): number {
  if (today.slice(5) !== '07-20' || !g.worldPool) return 0;
  const year = Number(today.slice(0, 4));
  const rng = seededRng(`worldbuy|${g.youthSalt ?? ''}|${year}`);
  const sim = !!(g as Game & { simAutoManage?: boolean }).simAutoManage;
  const home = homeCountryKey(g);
  // Käufer nach Kaufkraft (Wunsch Pascal: das Ausland verhält sich nach Geld – Investoren, Übersee-Märkte).
  const buyers = [...worldClubs(g).values()].filter((c) => c.level === 1 && !g.simClubs?.[c.id] && c.country !== home && !closedForForeigners(c.country, year))
    .map((c) => ({ ...c, pw: clubPower(g, c, year) })).sort((a, b) => b.strength * b.pw - a.strength * a.pw).slice(0, 40);
  if (!buyers.length) return 0;
  const era = clamp(0.45 + (year - 1975) / 25, 0.45, 1);
  const busy = new Set((g.transferTalks ?? []).filter((t) => t.phase !== 'done' && t.phase !== 'failed').map((t) => t.playerId));
  let n = 0;
  const clubs = Object.values(g.clubs).filter((c) => isLeagueClub(c) && !c.guest && (sim || c.id !== g.managedClubId));
  for (const club of clubs) {
    const land = g.ddrHome && isDdrClub(g, club.id) ? 'DDR' : home;
    const ovs = club.playerIds.map((id) => g.players[id]?.overall ?? 0).sort((a, b) => b - a).slice(0, 14);
    const level = ovs.reduce((a, b) => a + b, 0) / Math.max(1, ovs.length);
    for (const id of [...club.playerIds]) {
      const p = g.players[id];
      // Übersee-Märkte kaufen auch Ältere (bis 34, data/worldInvestors.ts OVERSEAS_MARKET), Europa 21–29.
      if (!p || n >= 4 || p.isYouth || p.loan || busy.has(p.id) || p.age < 21 || p.age > 34 || p.overall < 82 || p.contract.preContractClubId) continue;
      if (rng() >= 0.1 * era * clamp((p.overall - 81) / 6, 0.3, 1.5)) continue;
      const ageOk = (b: { country: string }) => { const m = OVERSEAS_MARKET[b.country]; return m ? p.age >= m.age[0] && p.age <= m.age[1] : p.age <= 29; };
      const to = buyers.filter((b) => ageOk(b) && (b.strength >= p.overall - 3 || (b.pw >= 1.6 && b.strength >= p.overall - 9)) && b.strength > level + 1 - (b.pw >= 1.6 ? 4 : 0) && !eastClosed(land, b.country, year));
      if (!to.length || club.playerIds.length <= 18 || !aiCanLose(g, club, p)) continue;
      // Nach Kaufkraft gewichtet (statt gleich verteilt unter den acht Stärksten).
      const top = to.slice(0, 10), tot = top.reduce((s, x) => s + Math.pow(x.pw, 1.5), 0);
      let pick = rng() * tot, b = top[top.length - 1];
      for (const x of top) { pick -= Math.pow(x.pw, 1.5); if (pick <= 0) { b = x; break; } }
      const fee = r5k(p.contract.transferValue * (1.2 + rng() * 0.4));
      sellAbroad(g, p, club, `${b.name}`, fee, today, b.id);
      n++;
    }
  }
  return n;
}
