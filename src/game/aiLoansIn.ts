// =============================================================================
// KI-LEIHEN AUS DER WELT IN DIE SPIELERLIGA (Kalibrierung 12/2026, docs/research/ai-loans.md)
// -----------------------------------------------------------------------------
// Bisher verliehen die KI-Vereine der Spielerliga nur – ausgeliehen haben sie fast nie
// (0,1 Leihspieler je Verein). Echt nimmt ein Erstligist heute gut zwei Leihspieler je
// Saison auf (CIES: 2,6 → 3,1 in den fünf großen Ligen, die 1. Liga etwas weniger), meist
// junge Ergänzungsspieler großer Auslandsvereine. Vor den 90ern gab es das kaum.
// • Markttage wie aiLoans.ts (27.7., 17.8., 19.1.): Vereine mit Bedarf auf einer Position
//   leihen einen jungen Ersatzspieler eines stärkeren Weltvereins aus (Ausland; spielt die
//   Liga unterklassig, auch höherklassige Vereine des Heimatlandes).
// • Der Spieler wird voll (`g.players`), steht im Kader des Leihvereins, `loan.fromClubId` =
//   Weltverein, `loan.world` = true.
// • 29.6. (`worldParentSeasonEnd`): Kaufoption ziehen (bleibt fest) oder zurück zum Weltverein
//   (wieder Weltspieler, wie ein Verkauf ins Ausland).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { homeCountryKey, playerLevel } from './state';
import { assessSquad, squadLevel11 } from '../engine/aiManager';
import { targetStrength } from '../engine/aiManager';
import { seasonEndYear } from '../engine/contractTalks';
import { economyScale, yearOf } from '../engine/economy';
import { bookTransfer } from '../engine/finances';
import { recordTransfer } from '../engine/history';
import { FIXED_SHIRTS_FROM } from '../engine/shirtNumbers';
import { CLAUSE_FROM } from '../engine/transferMarket';
import { loanStats, type ObligationCond } from '../engine/loanDeal';
import { LOAN_CLAUSE_FROM } from '../data/loanRules';
import { closedForForeigners, eastClosed } from '../data/starRules';
import { addSoldAbroad, dropWorldPlayer, materializeWorldPlayer, numberWorldPool, removeWorldEntry, worldClubs, WP_FIELD as W, type WorldClubInfo } from './worldPool';
import { poolByGroup } from './starMarket';
import { aiCanPay, isAiClub, squadOf } from './aiClubs';
import { aiForeignFull, aiForeignRoom } from './aiForeign';
import { aiMedical } from './aiMedical';
import { isNational } from '../engine/registration';
import { affinity, worldLoanName } from './aiLoansWorld';
import { noteSquad } from './aiSquadLog';
import { noteLoan } from './transferLog';
import { isDdrClub } from './ddrHome';
import { loanCount, loanRulesNow } from './loanLife';
import { renameStar } from './starIds';
import { aliasPlayer } from './formerPlayers';
import { archiveRetired } from './archive';
import { repairSquadLists } from './squads';

const r5k = (v: number) => Math.round(v / 5000) * 5000;

/** Anteil eines Markttags an den Leihen der Saison (Sommer zwei Termine, Winter einer). */
const DAY_SHARE: Record<string, number> = { '07-27': 0.42, '08-17': 0.33, '01-19': 0.25 };

/** Wie stark ein Land ausleiht (Italien/Portugal/Spanien mehr als der Rest; CIES MR48). */
const COUNTRY_IN: Record<string, number> = { Italien: 1.6, Portugal: 1.4, Spanien: 1.3, Frankreich: 1.1, England: 1, Deutschland: 1 };

/**
 * Soll: Leihspieler von außerhalb der Liga je Verein und Saison (dazu kommen Leihen innerhalb
 * der Liga, aiLoans.ts). Größenordnung: vor 1985 fast nie, 90er vereinzelt, ab 2005 gut einer,
 * ab 2015 knapp zwei (zusammen mit der Liga ≈ 2–2,5, Soll docs/research/ai-loans.md).
 */
export function loanInTarget(year: number, home: string): number {
  const base = year < 1985 ? 0.03 : year < 1995 ? 0.12 : year < 2005 ? 0.6 : year < 2015 ? 1.5 : 2.1;
  return base * (COUNTRY_IN[home] ?? 1);
}

/** Leihspieler, die ein KI-Verein höchstens zugleich hat (alle Herkünfte). */
export const maxLoanedIn = (year: number) => (year < 2005 ? 2 : year < 2015 ? 3 : 4);

/** Ein Leihspieler aus der Welt für den Bedarf des Vereins (oder null). */
function borrowOne(g: Game, club: Club, today: string, clubs: Map<string, WorldClubInfo>, lent: Map<string, number>, rng: () => number): Player | null {
  const year = yearOf(today);
  const home = homeCountryKey(g);
  const level = playerLevel(g);
  const squad = squadOf(g, club);
  const a = assessSquad(squad, club.tactics?.formation);
  // Die zwei Mannschaftsteile mit dem größten Bedarf (CIES: Leihspieler sind oft Ergänzung, nicht nur Stammkraft).
  const groups = Object.entries(a.groups).sort((x, y) => y[1].score - x[1].score).slice(0, 2).filter(([, n]) => n.score >= 2);
  if (!groups.length) return null;
  const lvl = squadLevel11(squad);
  // Kein Platz mehr für Ausländer (z. B. ab 2006 mindestens zwölf Einheimische): nur Landsleute im Ausland.
  const full = aiForeignFull(g, club);
  const maxAge = year >= 2005 ? 25 : 23;
  const opts: { id: string; c: WorldClubInfo; w: number }[] = [];
  let sum = 0;
  for (const [group, need] of groups) for (const w of poolByGroup(g, today).get(group as never) ?? []) {
    const want = targetStrength(a, need);
    const age = year - w[W.born], ov = w[W.ov];
    if (age > maxAge || ov < want.min - 2 || ov > want.ideal + 3 || g.players[w[W.id]]) continue;
    if (full && !isNational({ nationality: w[W.nat] } as Player, year)) continue;
    const c = clubs.get(w[W.club]);
    if (!c || (lent.get(c.id) ?? 0) >= 3) continue;
    const sim = g.simClubs?.[c.id];
    // Ausland – bei unterklassiger Spielerliga auch höherklassige Vereine des Heimatlandes.
    if (sim ? !(sim.tier < level) : c.country === home || eastClosed(c.country, home, year)) continue;
    // Ersatzspieler eines stärkeren Vereins: er spielt dort kaum, beim Leihverein schon.
    if (c.strength < ov + 1 || c.strength < lvl - 2) continue;
    const d = ov - want.ideal;
    const wt = Math.exp(-(d * d) / 18) * (sim ? 1.5 : affinity(c.country, home)) * (1 + Math.max(0, 23 - age) * 0.08) * (need.score >= groups[0][1].score ? 1 : 0.5);
    if (wt <= 0) continue;
    opts.push({ id: w[W.id], c, w: wt }); sum += wt;
  }
  for (let t = 0; t < 3 && opts.length; t++) {
    let x = rng() * sum, i = 0;
    for (; i < opts.length - 1; i++) { x -= opts[i].w; if (x <= 0) break; }
    const o = opts.splice(i, 1)[0];
    sum -= o.w;
    const p = materializeWorldPlayer(g, o.id);
    if (!p) continue;
    // Ausländerregel, Gehalt und Medizincheck des Leihvereins (game/aiMedical.ts).
    if (!aiForeignRoom(g, club, p) || !aiCanPay(g, club, p.contract.weeklyWage, year) || aiMedical(g, p, club, 0, 'loan').act === 'drop') { dropWorldPlayer(g, o.id); continue; }
    const value = p.contract.transferValue;
    removeWorldEntry(g, o.id);
    if (year < FIXED_SHIRTS_FROM && g.worldPool) {
      for (const w of g.worldPool.p) if (w[W.club] === o.c.id) w[W.shirt] = undefined;
      numberWorldPool(g.worldPool, year, o.c.id);
    }
    const fee = year >= 1990 && rng() < 0.35 ? r5k(value * 0.06) : 0;
    const obligation = year >= LOAN_CLAUSE_FROM.obligation && rng() < 0.12
      ? { fee: r5k(value * (0.9 + rng() * 0.3)), cond: (rng() < 0.6 ? 'apps' : 'stay') as ObligationCond, apps: 20 } : undefined;
    const optionFee = !obligation && year >= CLAUSE_FROM.loanOption && rng() < 0.3 ? r5k(value * 1.15) : 0;
    const until = `${seasonEndYear(today)}-06-30`;
    p.clubId = club.id;
    p.shirtNumber = 0;
    p.contract.transferValue = value;
    if (p.contract.expiryDate < until) p.contract.expiryDate = until;
    const s = p.seasonStats;
    p.loan = {
      fromClubId: o.c.id, until, optionFee, wage: p.contract.weeklyWage, noOption: !optionFee || undefined, world: true,
      deal: { since: today, fee, share: 1, obligation, ov0: Math.round(p.overall), base: [s?.appearances ?? 0, s?.starts ?? 0, s?.minutesPlayed ?? 0, s?.goals ?? 0], acc: [0, 0, 0, 0] },
    };
    club.playerIds.push(p.id);
    if (fee > 0) {
      club.finances.transferBudget -= fee;
      bookTransfer(club, fee, true, `${p.fullName} (Leihgebühr)`, today, club.isPlayerControlled);
    }
    recordTransfer(p, worldLoanName(g, o.c), club.name, Math.round(fee * economyScale(year)), today, 'loan');
    noteLoan(g, p.id);
    lent.set(o.c.id, (lent.get(o.c.id) ?? 0) + 1);
    return p;
  }
  return null;
}

/** Markttag: KI-Vereine der Spielerliga leihen junge Ersatzspieler stärkerer Weltvereine aus. */
export function borrowFromWorld(g: Game, today: string, rng: () => number = Math.random): number {
  const share = DAY_SHARE[today.slice(5)];
  if (!share || !g.worldPool) return 0;
  const year = yearOf(today);
  const home = homeCountryKey(g);
  if (closedForForeigners(home, year) && playerLevel(g) === 1) return 0; // Italien bis 1980: keine Ausländer
  const target = loanInTarget(year, home);
  const rules = loanRulesNow(g);
  const cap = maxLoanedIn(year);
  // Kleinere Vereine leihen mehr aus (CIES: aufnehmende Vereine sind meist die ärmeren).
  const list = Object.values(g.clubs).filter((c) => isAiClub(g, c) && !(g.ddrHome && isDdrClub(g, c.id)))
    .sort((a, b) => (b.reputation ?? 0) - (a.reputation ?? 0));
  const clubs = worldClubs(g);
  const lent = new Map<string, number>();
  let n = 0;
  list.forEach((club, i) => {
    let exp = target * share * (0.7 + 0.6 * (i / Math.max(1, list.length - 1)));
    for (; exp > 0; exp -= 1) {
      if (rng() >= Math.min(1, exp)) continue;
      if (club.playerIds.filter((id) => g.players[id]?.loan).length >= cap) return;
      if (rules.maxLoans != null) { const c = loanCount(g, club.id); if (c.out + c.in >= rules.maxLoans) return; }
      const p = borrowOne(g, club, today, clubs, lent, rng);
      if (!p) return;
      g.aiMarket?.news.push(`${club.name} leiht ${p.fullName} (${p.age}) von ${worldLoanName(g, clubs.get(p.loan!.fromClubId)!)} aus`);
      noteSquad(g, 'loansIn');
      if (p.loan?.optionFee) noteSquad(g, 'loanOptions');
      n++;
    }
  });
  if (n) repairSquadLists(g);
  return n;
}

/**
 * 29.6.: Leihspieler von Weltvereinen. Kaufoption gezogen (`wants`, aiLoans.ts `optionWanted`) →
 * bleibt fest; sonst zurück zum Weltverein (wieder Weltspieler). Gibt es den Weltverein nicht mehr
 * als Weltverein, ist er aber ein Verein der Spielerliga geworden, übernimmt die normale Rückkehr.
 * Rückgabe: [Rückkehrer, gezogene Optionen].
 */
export function worldParentSeasonEnd(g: Game, today: string, wants: (p: Player, holder: Club) => boolean): [number, number] {
  let back = 0, bought = 0;
  const clubs = worldClubs(g);
  for (const p of Object.values(g.players)) {
    const loan = p.loan;
    if (!loan?.world || loan.until > today) continue;
    if (g.clubs[loan.fromClubId]) { delete loan.world; continue; } // Weltverein ist aufgestiegen: normale Rückkehr
    const holder = g.clubs[p.clubId];
    const parent = clubs.get(loan.fromClubId);
    // Kaufpflicht: Einsätze bzw. Klassenerhalt (nicht unter den letzten drei der Liga).
    const ob = loan.deal?.obligation;
    const rows = g.table?.rows ?? [];
    const place = holder ? rows.findIndex((r) => r.clubId === holder.id) : -1;
    const must = !!holder && !!parent && !!ob && (ob.cond === 'always' || (ob.cond === 'apps' ? loanStats(p).apps >= (ob.apps ?? 20) : place < 0 || place < rows.length - 3));
    if (holder && parent && (must || (loan.optionFee > 0 && !loan.noOption && wants(p, holder)))) {
      const fee = must ? ob!.fee : loan.optionFee;
      p.loan = undefined;
      holder.finances.transferBudget -= fee;
      bookTransfer(holder, fee, true, `${p.fullName} (${must ? 'Kaufpflicht' : 'Kaufoption'})`, today, holder.isPlayerControlled);
      recordTransfer(p, worldLoanName(g, parent), holder.name, Math.round(fee * economyScale(yearOf(today))), today);
      bought++;
      continue;
    }
    p.loan = undefined;
    p.contract.weeklyWage = loan.wage ?? p.contract.weeklyWage;
    if (!holder || !parent) continue; // Verein gibt es nicht mehr: er bleibt, wo er ist
    holder.playerIds = holder.playerIds.filter((id) => id !== p.id);
    if (holder.tactics?.startingXI?.includes(p.id)) holder.tactics.startingXI = holder.tactics.startingXI.filter((id) => id !== p.id);
    recordTransfer(p, holder.name, worldLoanName(g, parent), 0, today, 'back');
    const nid = addSoldAbroad(g, p, parent.id);
    if (nid) { renameStar(g, p.id, nid); aliasPlayer(g, p.id, nid); } else archiveRetired(g, p, today);
    delete g.players[p.id];
    back++;
  }
  if (back || bought) repairSquadLists(g);
  return [back, bought];
}
