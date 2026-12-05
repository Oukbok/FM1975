// =============================================================================
// SPIELERWÜNSCHE — Wunschverein, Gehaltsforderung, Verzicht, Forderungen
// -----------------------------------------------------------------------------
// Reine Rechenlogik ohne Spielstand (Kontext kommt von game/playerWishesGame.ts).
// Gilt für dich UND alle KI-Vereine: Stars lehnen kleine Vereine ab, Talente
// wollen spielen, Loyale wechseln nie zum Erzrivalen, Routiniers suchen den
// letzten großen Vertrag oder die Nähe zur Familie.
//
// 1) Reiz eines Vereins (`clubAppeal`): Punkte je Faktor, 50 = neutral.
// 2) Gehalt (`wageDemand`): Marktgehalt × Liga × Phase × Geldgier, Bosman-
//    Aufschlag, Handgeld, Berater-Provision; Verzicht bei Wunschverein
//    (oder Aufschlag bei ungeliebtem Verein).
// 3) Wunsch-Versprechen (`promiseWeights`) nach Persönlichkeit und Lage.
// Alle Beträge sind Preisschilder in 1975-Basis (Gehalt pro Woche).
// =============================================================================
import { hasTrait } from './playerTraits';
import { Club, Player, POSITION_GROUPS } from '../types';
import { marketWage } from './clubEconomy';
import { clubWageLevel } from './economy';
import { CareerPhase, careerPhase, familyWeight, personaOf, PlayerPersona } from './persona';
import { hash01 } from './transferMarket';
import { honourFx } from './honourEffects';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Großstädte mit Medienrummel (Rampenlicht). */
const BIG_CITIES = ['Hamburg', 'München', 'Berlin', 'Köln', 'Frankfurt', 'Dortmund', 'Stuttgart', 'Düsseldorf', 'Gelsenkirchen', 'Bremen'];

export interface WishCtx {
  year: number;
  /** Aktueller Verein (null = vereinslos/Ausland). */
  current: Club | null;
  buyer: Club;
  /** Ligaebene des Käufers (1 = 1. Liga). */
  buyerTier: number;
  /** Käufer spielt (voraussichtlich) international. */
  buyerEuro: boolean;
  /** Spieler, die in seiner Positionsgruppe beim Käufer besser sind. */
  depthRank: number;
  /** Käufer ist Erzrivale seines jetzigen Vereins bzw. seines Jugendvereins. */
  rivalOfCurrent: boolean;
  rivalOfHome: boolean;
  /** Käufer liegt in seiner Heimatregion bzw. der jetzige Verein liegt dort. */
  buyerInHome: boolean;
  currentInHome: boolean;
  /** Wechsel ins Ausland. */
  abroad: boolean;
  /** Jahre beim jetzigen Verein. */
  yearsAtClub: number;
  /** Ablösefrei (Vertrag endet, ab Bosman). */
  freeAgent: boolean;
  /** Ruf des Trainers beim Käufer (eigener Verein: dein Ansehen) – optional. */
  coachRep?: number;
}

export interface AppealFactor { key: string; label: string; value: number }
export interface ClubAppeal {
  /** 0..100, 50 = neutral (wechselt zum Marktgehalt). */
  score: number;
  factors: AppealFactor[];
  /** Kommt nicht in Frage (z. B. Erzrivale). */
  dealBreaker?: string;
}

const PHASE_PLAYTIME: Record<CareerPhase, number> = { talent: 1.35, durchbruch: 1.3, peak: 1, letzterVertrag: 0.8, ausklang: 0.6 };

/** Reiz eines Vereins für den Spieler (deterministisch). */
export function clubAppeal(p: Player, ctx: WishCtx): ClubAppeal {
  const pe = personaOf(p);
  const phase = careerPhase(p);
  const f: AppealFactor[] = [];
  const add = (key: string, label: string, v: number) => { if (Math.abs(v) >= 0.5) f.push({ key, label, value: Math.round(v * 10) / 10 }); };
  const amb = pe.ehrgeiz;
  const fam = familyWeight(p, pe);

  // Größe gegenüber dem jetzigen Verein und gegenüber der eigenen Klasse.
  if (ctx.current && !ctx.abroad) {
    const gap = ctx.buyer.reputation - ctx.current.reputation;
    add('size', gap >= 0 ? 'größerer Verein' : 'kleinerer Verein', clamp(gap * (0.35 + amb / 180), -22, 22));
  }
  const lvl = ctx.buyer.reputation - p.overall;
  const lateDamp = phase === 'ausklang' ? 0.4 : phase === 'letzterVertrag' ? 0.7 : 1;
  if (lvl < -2) add('level', 'Verein unter seinem Niveau', Math.max(-24, (lvl + 2) * (0.35 + amb / 150) * lateDamp));
  else if (lvl > 4) add('level', 'Top-Adresse für ihn', Math.min(7, (lvl - 4) * 0.25 * (0.5 + amb / 100)));

  // Sportliche Perspektive: Stammplatz-Chance auf seiner Position.
  const pt = PHASE_PLAYTIME[phase] * (0.6 + amb / 125);
  const dr = ctx.depthRank;
  add('playtime', dr === 0 ? 'klare Aussicht auf einen Stammplatz' : dr === 1 ? 'gute Chance auf Einsätze' : dr === 2 ? 'Konkurrenzkampf auf seiner Position' : 'kaum Aussicht auf Einsätze',
    (dr === 0 ? 9 : dr === 1 ? 3 : dr === 2 ? -5 : -13) * pt);

  if (ctx.buyerEuro) add('euro', 'Europapokal', 3 + amb / 14 + pe.rampenlicht / 25);
  if (ctx.coachRep != null) add('coach', ctx.coachRep >= 60 ? 'renommierter Trainer' : 'unbekannter Trainer', clamp((ctx.coachRep - 60) * amb / 400, -5, 6));
  if (ctx.buyerTier >= 2) add('tier', 'tiefere Liga', -Math.min(40, (10 + amb / 6) * (ctx.buyerTier - 1)));

  // Heimat, Familie, Ausland
  const isHome = !!pe.homeClubId && pe.homeClubId === ctx.buyer.id;
  if (isHome && ctx.current?.id !== ctx.buyer.id) add('home', 'Heimkehr zum Jugendverein', 6 + pe.heimat / 8 + pe.loyalitaet / 12);
  else if (ctx.buyerInHome && !ctx.currentInHome) add('region', 'zurück in die Heimat', (pe.heimat - 30) / 6 + fam / 20);
  else if (!ctx.buyerInHome && ctx.currentInHome && !ctx.abroad) add('region', 'weg aus der Heimat', -(pe.heimat / 14 + fam / 12));
  if (ctx.abroad) add('abroad', pe.abenteuer >= 55 ? 'reizt das Ausland' : 'Ausland, fremde Sprache', (pe.abenteuer - 55) / 3 - fam / 8 - pe.heimat / 10);
  if (BIG_CITIES.some((c) => (ctx.buyer.city ?? '').startsWith(c)) || ctx.buyer.reputation >= 86) add('media', 'große Bühne', (pe.rampenlicht - 45) / 7);

  // Bindung an den jetzigen Verein, Unzufriedenheit
  if (ctx.current && !ctx.freeAgent && ctx.current.id !== ctx.buyer.id) {
    add('loyal', 'fühlt sich beim jetzigen Verein wohl', -pe.loyalitaet / 9 * clamp(ctx.yearsAtClub / 4, 0.25, 1.2));
    const sat = p.contract.satisfaction ?? 60;
    if (sat < 52) add('unhappy', 'unzufrieden beim jetzigen Verein', (55 - sat) / 2.2);
  }
  if (ctx.freeAgent) add('free', 'sucht einen neuen Vertrag', 3);

  // Erzrivale
  let dealBreaker: string | undefined;
  if (ctx.rivalOfCurrent || ctx.rivalOfHome) {
    const tied = ctx.rivalOfHome || ctx.yearsAtClub >= 3;
    add('rival', 'Wechsel zum Rivalen', -(tied ? pe.loyalitaet / 4 + pe.heimat / 8 : pe.loyalitaet / 10));
    if (pe.loyalitaet >= 70 && (ctx.rivalOfHome || ctx.yearsAtClub >= 5)) dealBreaker = 'Zum Erzrivalen wechselt er nie – das würden ihm die Fans nicht verzeihen.';
  }
  // Vereinsauszeichnungen des Käufers (game/clubHonours.ts): Anteil vom neutralen Reiz 50.
  const grp = POSITION_GROUPS[p.naturalPosition];
  const foreignP = !!p.nationality && p.nationality !== 'GER' && p.nationality !== 'Deutschland';
  const hon = honourFx(ctx.buyer.id, 'appeal') + (grp === 'GK' || grp === 'DEF' ? honourFx(ctx.buyer.id, 'defAppeal') : 0)
    + (foreignP ? honourFx(ctx.buyer.id, 'foreignAppeal') : 0);
  if (hon > 0 && ctx.current?.id !== ctx.buyer.id) add('honour', 'Ruf des Vereins (Auszeichnungen)', hon * 50);
  const score = Math.round(clamp(50 + f.reduce((s, x) => s + x.value, 0), 0, 100));
  f.sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { score, factors: f, dealBreaker };
}

// -----------------------------------------------------------------------------
// Berater (ab den 1990ern wichtig)
// -----------------------------------------------------------------------------
/**
 * Berater: In den 70ern verhandeln die meisten selbst (oder mit einem Anwalt).
 * Private Arbeitsvermittlung ist in Deutschland bis 1994 Sache der Bundesanstalt
 * für Arbeit; die FIFA regelt Spielervermittler ab 1994. Nach Bosman (1995)
 * hat praktisch jeder Profi einen Berater; üblich sind 5–10 % des Gehalts.
 */
export function agentShare(year: number): number {
  return year < 1985 ? 0.03 : year < 1994 ? 0.05 : year < 2001 ? 0.07 : 0.1;
}
export function hasAgent(p: Player, year: number): boolean {
  const base = year < 1985 ? 0.12 : year < 1994 ? 0.4 : year < 2001 ? 0.85 : 0.97;
  return hash01(p.id + '|berater') < clamp(base + (p.overall - 75) / 120, 0, 1);
}

// -----------------------------------------------------------------------------
// Gehalt
// -----------------------------------------------------------------------------
export interface WageDemand {
  /** Marktgehalt beim Käufer (ohne Persönlichkeit). */
  market: number;
  /** Echte Untergrenze (verdeckt). */
  min: number;
  /** Eröffnungsforderung (Berater bzw. Spieler selbst). */
  ask: number;
  /** Verzicht (+) bzw. Aufschlag (−) gegenüber seinem Normalwert, Anteil. */
  cut: number;
  /** Erwartetes Handgeld (Einmalzahlung). */
  signingFee: number;
  /** Provision des Beraters (Einmalzahlung des Vereins), 0 ohne Berater. */
  agentFee: number;
  agent: boolean;
  years: [number, number];
}

/**
 * Handgeld (Einmalzahlung bei Unterschrift) in Wochengehältern je Epoche und Anlass, `geld` = Geldgier 0–100.
 * Richtwerte docs/research/gehaelter.md: vor Bosman bei Wechseln ≈ 10–25 % eines Jahresgehalts, bei
 * Verlängerungen wenig; nach Bosman bei ablösefreien Wechseln ¼–¾ Jahresgehalt (statt Ablöse), bei
 * Verlängerungen kurz vor Vertragsende ein Vierteljahr bis ein halbes Jahr („Treue-“/Unterschriftsprämie).
 */
export function signingWeeks(year: number, kind: 'transfer' | 'free' | 'renew' | 'renewLate', geld: number): number {
  const post = year >= 1996;
  if (kind === 'free') return post ? 12 + geld / 4 : 5 + geld / 10;
  if (kind === 'transfer') return post ? 4 + geld / 8 : 4 + geld / 10;
  if (kind === 'renewLate') return post ? 12 + geld / 4 : 2 + geld / 20;
  return post ? 3 + geld / 12 : 2 + geld / 20;
}

export type MoveTier = 'eager' | 'open' | 'reluctant' | 'convince';

/**
 * Wechselwunsch → Gehaltsverzicht (Wunsch Pascal): Wer unbedingt wechseln will (Interesse ≥ 66), verlangt
 * deutlich weniger als ein Durchschnittsspieler; wer mit Geld überzeugt werden muss (Liga/Verein gefällt
 * ihm nicht, er will bei seinem Verein bleiben), nochmals deutlich mehr. `cut` = Verzicht (+) bzw.
 * Aufschlag (−) auf sein Normalgehalt; Geldgierige verzichten weniger und schlagen mehr auf.
 */
export function moveMotivation(score: number, geld: number): { tier: MoveTier; cut: number; text: string } {
  const give = clamp(1.15 - geld / 100, 0.45, 1);
  const take = clamp(0.8 + geld / 250, 0.8, 1.2);
  if (score >= 66) return { tier: 'eager', cut: Math.min(0.32, 0.2 + (score - 66) / 100) * give, text: 'Will unbedingt zu euch – verzichtet auf Gehalt' };
  if (score >= 50) return { tier: 'open', cut: (score - 50) / 160 * give, text: 'Offen für den Wechsel – normales Gehalt' };
  if (score >= 36) return { tier: 'reluctant', cut: -(0.1 + (50 - score) / 70) * take, text: 'Zögert – muss mit Geld überzeugt werden' };
  return { tier: 'convince', cut: -Math.min(0.5, 0.3 + (36 - score) / 80) * take, text: 'Will eigentlich nicht – nur viel Geld überzeugt ihn' };
}

const PHASE_WAGE: Record<CareerPhase, number> = { talent: 0.85, durchbruch: 0.95, peak: 1, letzterVertrag: 1.08, ausklang: 0.9 };
const PHASE_YEARS: Record<CareerPhase, [number, number]> = { talent: [3, 5], durchbruch: [2, 5], peak: [2, 4], letzterVertrag: [2, 3], ausklang: [1, 2] };

/** Gehaltsforderung bei einem Wechsel (`appeal` = Reiz des Käufers). */
/**
 * `ag` = Werte seines Beraters (game/agents.ts `agentTerms`): null = verhandelt selbst, fehlt = Pauschale nach `hasAgent`.
 */
export function wageDemand(p: Player, buyer: Club, year: number, appeal: ClubAppeal, freeAgent: boolean, moving = true, ag?: { askF: number; feeShare: number } | null): WageDemand {
  const pe = personaOf(p);
  const phase = careerPhase(p);
  const market = marketWage(p, year) * clubWageLevel(buyer, year);
  let norm = market * PHASE_WAGE[phase] * (1 + (pe.geld - 50) / 220);
  if (buyer.reputation >= 80) norm *= 1 + (buyer.reputation - 80) / 120; // große Vereine zahlen mehr
  // Merkmale (engine/playerTraits.ts): zusammen mit der Geld-Persona etwa +25 % / −15 %; Vereinstreue verlängern günstiger.
  if (hasTrait(p, 'gierig')) norm *= 1.12;
  else if (hasTrait(p, 'genuegsam')) norm *= 0.92;
  if (!moving && hasTrait(p, 'vereinstreu')) norm *= 0.9;
  const bosman = freeAgent && year >= 1996;
  if (bosman) norm *= 1.1; // Bosman: Die gesparte Ablöse fließt teils ins Gehalt
  if (moving && phase !== 'ausklang') norm = Math.max(norm, p.contract.weeklyWage * 1.06);
  // Spitzenklub (alle) und Sprungbrett (bis 23): Spieler nehmen bei dir weniger Gehalt.
  norm *= 1 - honourFx(buyer.id, 'wage') - (p.age <= 23 ? honourFx(buyer.id, 'youngWage') : 0);
  // Wechselwunsch (Wunsch Pascal): Wer unbedingt will, verzichtet deutlich; wer mit Geld überzeugt werden
  // muss, verlangt einen Aufschlag – Geldgierige verzichten kaum (moveMotivation).
  const cut = moving ? moveMotivation(appeal.score, pe.geld).cut : clamp((appeal.score - 50) / 120, -0.35, 0.3) * (1.15 - pe.geld / 100);
  const min = Math.round(norm * (1 - cut) / 10) * 10;
  const agent = ag === undefined ? hasAgent(p, year) : !!ag;
  const h = hash01(p.id + '|agent');
  const ask = Math.round(min * (agent ? (ag ? ag.askF : 1.12 + h * 0.15) : 1.04 + h * 0.06) / 10) * 10;
  const years = PHASE_YEARS[phase];
  // Handgeld je Epoche (signingWeeks): bei ablösefreien Wechseln nach Bosman ersetzt es einen Teil der Ablöse.
  const signingFee = Math.round(min * signingWeeks(year, bosman ? 'free' : 'transfer', pe.geld) / 100) * 100;
  const agentFee = agent ? Math.round((ag ? ag.feeShare : agentShare(year)) * min * 52 * ((years[0] + years[1]) / 2) * (1 - honourFx(buyer.id, 'agentCut')) / 100) * 100 : 0;
  return { market: Math.round(market), min, ask, cut, signingFee, agentFee, agent, years };
}

// -----------------------------------------------------------------------------
// Wunsch-Versprechen
// -----------------------------------------------------------------------------
export type WishPromise = 'stammplatz' | 'kapitaen' | 'europa' | 'titel' | 'stars' | 'entwicklung' | 'freigabe' | 'umzug' | 'wunschposition' | 'keinRivale';

/** Gewicht (0..12) je Versprechen, wichtigstes zuerst. */
export function promiseWeights(p: Player, ctx: { depthRank: number; buyerRep: number; foreignMove: boolean; rivals: boolean }): [WishPromise, number][] {
  const pe: PlayerPersona = personaOf(p);
  const phase = careerPhase(p);
  const h = (k: string) => hash01(p.id + '|w|' + k);
  const fam = familyWeight(p, pe);
  const sp = phase === 'ausklang' ? 3 : phase === 'letzterVertrag' ? 5 : 6 + pe.ehrgeiz / 20;
  const w: [WishPromise, number][] = [
    ['stammplatz', sp + (ctx.depthRank >= 2 ? 3 : 0) + h('s') * 2],
    ['titel', 1 + pe.ehrgeiz / 12 + h('t')],
    ['europa', 1 + pe.ehrgeiz / 16 + pe.rampenlicht / 25 + h('e')],
    ['stars', pe.ehrgeiz / 14 + h('x') * 2],
    ['kapitaen', p.age >= 25 ? pe.rampenlicht / 14 + pe.loyalitaet / 30 + h('k') : 0],
    ['entwicklung', p.age <= 21 ? 7 + h('j') * 4 : 0],
    ['freigabe', ctx.buyerRep < 85 ? pe.ehrgeiz / 16 + pe.abenteuer / 20 + h('f') : 0],
    ['umzug', fam / 10 + (ctx.foreignMove ? 4 : 0) + h('u')],
    ['wunschposition', 1.5 + h('p') * 4 - Math.min(2, (p.secondaryPositions?.length ?? 0))],
    ['keinRivale', ctx.rivals ? (pe.loyalitaet + pe.heimat) / 25 - 1.5 : 0],
  ];
  return w.map(([k, v]) => [k, Math.round(clamp(v, 0, 12) * 10) / 10] as [WishPromise, number]).filter((x) => x[1] > 0.5).sort((a, b) => b[1] - a[1]);
}

/** Verbale Stufe des Interesses. */
export function interestText(score: number): { text: string; level: 0 | 1 | 2 | 3 } {
  if (score >= 66) return { text: 'Will unbedingt zu euch', level: 3 };
  if (score >= 50) return { text: 'Offen für einen Wechsel', level: 2 };
  if (score >= 36) return { text: 'Zögerlich – nur mit gutem Angebot', level: 1 };
  return { text: 'Kein Interesse', level: 0 };
}
