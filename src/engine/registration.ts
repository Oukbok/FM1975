// =============================================================================
// SPIELBERECHTIGUNG IN DER MATCH-ENGINE (Wunsch Pascal, #35)
// -----------------------------------------------------------------------------
// Reine Rechnung ohne Spielstand: Wer zählt in welcher Saison als Ausländer, wie
// viele dürfen im Spielberichtsbogen stehen, wer ist „Fußball-Deutscher“ bzw. lokal
// ausgebildet. Der Spielablauf setzt Heimat-Nationalität und Europapokal-Meldelisten
// (game/registrationGame.ts `bindRegistration`); `resolveLineup` (match/team.ts)
// fragt hier nach. Regeln mit Quellen: data/registrationRules.ts.
// =============================================================================
import { ACP_NATS, EUROPE_NATS, domesticRulesFor, euroRulesFor, isEUNat, type DomesticRules } from '../data/registrationRules';
import type { Player } from '../types';
import { nationRoot } from '../data/nationEras';
import { isForeignId } from './world';
import { decidePermit, type PermitFacts, type PermitResult } from './workPermit';
import { NATIONS, nationExists } from '../data/nationalTeams';
import { eloTarget } from '../data/eloAnchors';

let homeNat = 'GER';
/** Heimatland (Code aus data/world/countries.ts) – bestimmt die Ligaregeln. */
let homeCc = 'ger';
let leagueLists: Record<string, Set<string>> = {};
let euroLists: Record<string, Set<string>> = {};
/** Pokalbindung (game/reserveCup.ts): je Verein Spieler, die im Landespokal dieser Saison nicht spielen dürfen. */
let cupTied: Record<string, Set<string>> = {};
/** Heimat-Nationalität (Deutschland: GER; DDR-Spieler zählen nach 1990 als Deutsche). */
export function setRegHome(nat: string, cc?: string): void { homeNat = nat || 'GER'; homeCc = cc ?? (homeNat === 'GER' ? 'ger' : homeCc); }
export function regHome(): string { return homeNat; }
/** Heimatland der Ligaregeln. */
export function regCountry(): string { return homeCc; }
/** Ligaregeln des Heimatlandes in der Saison (Startjahr). */
export function homeRules(year: number): DomesticRules { return domesticRulesFor(year, homeCc); }
/** Ausgangszustand (game/resetModuleState.ts). */
export function resetRegistrationState(): void { homeNat = 'GER'; homeCc = 'ger'; euroLists = {}; leagueLists = {}; cupTied = {}; factsFn = null; }
/** Liga-Meldelisten je Verein (Liga, Landespokal, nationaler Supercup); nur Vereine mit Liste werden gefiltert. */
export function setLeagueLists(lists: Record<string, string[]>): void {
  leagueLists = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, new Set(v)]));
}
export function leagueListOf(clubId: string): Set<string> | null { return leagueLists[clubId] ?? null; }
/** Europapokal-Meldelisten je Verein (nur Vereine mit Liste werden gefiltert). */
export function setEuroLists(lists: Record<string, string[]>): void {
  euroLists = Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, new Set(v)]));
}
export function euroListOf(clubId: string): Set<string> | null { return euroLists[clubId] ?? null; }
/** Pokalbindung: gesperrte Spieler je Verein im Landespokal setzen (leere Liste = keine Sperre). */
export function setCupTied(lists: Record<string, string[]>): void {
  cupTied = Object.fromEntries(Object.entries(lists).filter(([, v]) => v.length).map(([k, v]) => [k, new Set(v)]));
}
export function cupTiedOf(clubId: string): Set<string> | null { return cupTied[clubId] ?? null; }

// Heimatland ist ein aufgelöster Staat (z. B. Tschechoslowakei nach 1992): Spieler der Nachfolgestaaten bleiben Einheimische.
const isNative = (nat: string | undefined, year: number) => !!nat && (nat === homeNat || (homeNat === 'GER' && nat === 'GDR' && year >= 1990) || nationRoot(nat) === homeNat);

/** Ist der Spieler Einheimischer (auch mit zweiter Staatsangehörigkeit)? */
export function isNational(p: Player, year: number): boolean {
  return isNative(p.nationality, year) || isNative((p as Player & { nationality2?: string }).nationality2, year);
}

/** Saisons bei Vereinen des Heimatlandes (Stationen) bzw. Jugend im Land. */
export function domesticSeasons(p: Player): number {
  const seasons = new Set((p.history?.stations ?? []).filter((s) => !isForeignId(s.clubId) && !s.clubId.startsWith('x-')).map((s) => s.season));
  return seasons.size;
}
/** Im Heimatland in der Jugend ausgebildet (Nachwuchs eines Vereins des Landes). */
export function trainedInCountry(p: Player): boolean {
  return p.id.includes('_y_') || !!p.youthJoined;
}

/** „Fußball-Deutscher“ (1992–1996): fünf Saisons im Land, davon drei in der Jugend – vereinfacht. */
export function isAssimilated(p: Player): boolean {
  return (trainedInCountry(p) && domesticSeasons(p) >= 2) || domesticSeasons(p) >= 5;
}

const nat2 = (p: Player) => (p as Player & { nationality2?: string }).nationality2;
/** EU-Status (Freizügigkeit) in der Saison, auch über die zweite Staatsangehörigkeit bzw. das Cotonou-Abkommen. */
export function hasEUStatus(p: Player, year: number, d: DomesticRules = homeRules(year)): boolean {
  const acp = d.acpFrom != null && year >= d.acpFrom;
  return [p.nationality, nat2(p)].some((n) => isEUNat(n, year) || (acp && !!n && ACP_NATS.has(n)));
}
/** Zählt in diesem Land nicht als Ausländer (Einheimische und z. B. Britische Inseln in England). */
export function isDomesticGroup(p: Player, year: number, d: DomesticRules = homeRules(year)): boolean {
  if (isNational(p, year)) return true;
  return !!d.domestic && [p.nationality, nat2(p)].some((n) => !!n && d.domestic!.includes(n));
}

/** Zählt der Spieler in dieser Saison gegen die Ausländergrenze? */
export function countsAsForeign(p: Player, year: number, euro = false): boolean {
  if (isNational(p, year)) return false;
  if (euro) {
    const e = euroRulesFor(year);
    if (e.matchForeign == null) return false;
    if (year >= 1991 && year < 1996) return !isAssimilated(p); // 3+2: zwei Assimilierte zusätzlich – vereinfacht frei
    return true;
  }
  const d = homeRules(year);
  if (isDomesticGroup(p, year, d)) return false;
  if (d.scope === 'nonEurope' && (EUROPE_NATS.has(p.nationality) || EUROPE_NATS.has(nat2(p) ?? ''))) return false;
  if (d.scope === 'nonEU' && hasEUStatus(p, year, d)) return false;
  if (d.assimilated && isAssimilated(p)) return false;
  return true;
}

/** Grenze für den Spielberichtsbogen (Startelf + Bank); null = unbegrenzt. Eine Grenze der Meldeliste gilt auch je Spiel. */
export function matchForeignCap(year: number, euro = false): number | null {
  if (euro) return euroRulesFor(year).matchForeign;
  const d = homeRules(year);
  const caps = [d.matchForeign, d.listForeign].filter((x): x is number => x != null);
  return caps.length ? Math.min(...caps) : null;
}

/** Nicht-Europäer (Anzeige). */
export const isNonEuropean = (p: Player, year: number) => !isNational(p, year) && !EUROPE_NATS.has(p.nationality);

// ----------------------------------------------------------------------------- Arbeitserlaubnis
// Regeln: engine/workPermit.ts; Fakten aus dem Spielstand liefert game/workPermitFacts.ts über
// `setPermitFacts` (bindRegistration). Ohne Spielstand (Tests) schätzt `basicFacts` aus dem Spieler.
export interface PermitOpts {
  /** Erlaubnis neu prüfen, auch wenn der Spieler schon bei einem Verein des Landes spielt (Startkader, Probe). */
  ignoreHeld?: boolean;
  /** Kaufender Verein (ESC-Plätze ab 2023); fehlt = dein Verein. */
  buyer?: string;
  /** Abgebender Verein statt `p.clubId` (Vollzug eines Wechsels). */
  seller?: string;
}
type FactsFn = (p: Player, year: number, opts: PermitOpts) => PermitFacts;
let factsFn: FactsFn | null = null;
/** Fakten-Lieferant aus dem Spielstand (null = Schätzung ohne Spielstand). */
export function setPermitFacts(fn: FactsFn | null): void { factsFn = fn; }

const rankMemo = new Map<number, Map<string, number>>();
/** Platz je Nation aus den historischen Elo-Stützwerten (ohne Spielstand). */
function dataRank(code: string, year: number): number | null {
  let m = rankMemo.get(year);
  if (!m) {
    const list = NATIONS.filter((n) => nationExists(n, year)).map((n) => [n.code, eloTarget(n, year)] as const).sort((a, b) => b[1] - a[1]);
    m = new Map(list.map(([c], i) => [c, i + 1]));
    rankMemo.set(year, m);
  }
  return m.get(code) ?? null;
}
/** Fakten ohne Spielstand: Länderspiele aus `Player.intl`, Rang aus den Stützwerten, Stärke als Maßstab. */
export function basicFacts(p: Player, year: number): PermitFacts {
  const I = p.intl;
  const recent = !!I?.last && year - parseInt(I.last, 10) <= 1;
  const comp = 16;
  const apps = recent ? Math.min(comp, Math.round(Math.min(1, (I?.caps ?? 0) / 20) * comp)) : 0;
  const f = Math.max(0, Math.min(1, (p.overall - 62) / 24));
  return {
    nat: p.nationality ?? null, rank: dataRank(p.nationality, year), comp, apps, months: 24, est: true, caps: I?.caps ?? 0, age: p.age,
    club: '', band: null, minutes: 0.5, cc: 0, ccStage: 0, finish: null, feePct: f, wagePct: f, wageRatio: 2 ** ((p.overall - 72) / 11), escUsed: 0, escMax: 0,
  };
}

/** Braucht der Spieler nach den Regeln des Heimatlands eine Arbeitserlaubnis? */
export function needsWorkPermit(p: Player, year: number): boolean {
  const d = homeRules(year);
  if (!d.workPermit || isDomesticGroup(p, year, d)) return false;
  return !(d.workPermit === 'nonEU' && hasEUStatus(p, year, d));
}
/** Spielt bereits bei einem Verein des Heimatlands: Erlaubnis gilt (bei Wechseln innerhalb des Landes vereinfacht weiter). */
export const holdsPermit = (p: Player) => !!p.clubId && !isForeignId(p.clubId);

/** Entscheidung über die Arbeitserlaubnis (Anzeige und Sperren). */
export function workPermitOf(p: Player, year: number, opts: PermitOpts = {}): PermitResult {
  if (!needsWorkPermit(p, year)) return { needed: false, ok: true, route: 'free', short: 'keine Arbeitserlaubnis nötig', lines: [] };
  if (!opts.ignoreHeld && holdsPermit(p)) {
    const w = p.permit;
    return { needed: true, ok: true, route: 'held', short: w ? `Arbeitserlaubnis seit ${w.y}` : 'Arbeitserlaubnis vorhanden', lines: w ? [`Erteilt ${w.y}: ${w.t}`] : ['Spielt bereits im Land (Erlaubnis vorhanden bzw. vor Spielbeginn erteilt).'] };
  }
  const rule = homeRules(year).permitRule ?? 'uk78';
  return decidePermit(rule, factsFn ? factsFn(p, year, opts) : basicFacts(p, year), year);
}
/** Braucht der Spieler eine Arbeitserlaubnis und bekommt keine? */
export function lacksWorkPermit(p: Player, year: number, opts: PermitOpts = {}): boolean {
  if (!needsWorkPermit(p, year) || (!opts.ignoreHeld && holdsPermit(p))) return false;
  return !workPermitOf(p, year, opts).ok;
}
