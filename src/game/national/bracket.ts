// =============================================================================
// Turnierbaum, Spiel um Platz 3, zweite Gruppenphase und Verlängerungsregeln der
// Länderturniere wie historisch (Wunsch Pascal 12/2026: „historisch korrekte
// Anzahl an Teilnehmern und Modi“). Nur Regeln/Daten – gespielt wird in
// tournament.ts `buildTournament`.
//   Turnierbaum: feste Plätze „1A“ (Gruppensieger A), „2B“, „3:CDE“ (einer der
//   besten Dritten aus C/D/E – Zuordnung wie die Tabellen der Verbände) in der
//   Reihenfolge des Baums: Sieger von Spiel 1 und 2 treffen sich in der nächsten
//   Runde usw.
//   Zweite Gruppenphase: WM 1978 (2 × 4, Sieger ins Finale, Zweite um Platz 3),
//   WM 1982 (4 × 3, Sieger ins Halbfinale A–C, B–D).
//   Verlängerung: Golden Goal 1996–2002, Silver Goal EM 2004, Südamerika ab 1993
//   ohne Verlängerung vor dem Finale (direkt Elfmeterschießen).
// =============================================================================
import type { CupFormat, TournamentDef } from '../../data/nationalTeams';

type Def = Pick<TournamentDef, 'kind' | 'year' | 'teams'>;

/** Zweite Gruppenphase (Zwischenrunde): Gruppen aus Plätzen der Vorrunde, danach `then`. */
export interface SecondRound { groups: string[][]; then: 'final' | 'sf' }

export function secondRoundOf(def: Def): SecondRound | null {
  if (def.kind === 'WM' && def.year === 1978) return { groups: [['1A', '2B', '1C', '2D'], ['2A', '1B', '2C', '1D']], then: 'final' };
  if (def.kind === 'WM' && def.year === 1982) return { groups: [['1A', '1C', '2F'], ['1B', '1D', '2E'], ['2A', '1F', '2C'], ['1E', '2B', '2D']], then: 'sf' };
  return null;
}

/** Spiel um Platz 3 (wo es historisch ausgetragen wurde; Fortschreibung wie die letzte Ausgabe). */
export function hasThirdPlace(def: Def): boolean {
  const y = def.year;
  switch (def.kind) {
    case 'WM': return true;
    case 'EM': return y <= 1980;
    case 'SA': return y >= 1987;
    case 'AF': return y >= 1978;
    case 'AS': return y <= 2011;
    case 'NA': return [1991, 1996, 1998, 2003, 2015].includes(y);
    case 'OC': return [1980, 1998, 2000, 2002, 2012].includes(y);
    case 'KM': case 'NL': case 'NN': return true;
    default: return false;
  }
}

/** Entscheidung bei Gleichstand im K.-o.-Spiel: Verlängerung, Golden Goal, Silver Goal oder direkt Elfmeter. */
export type KoRule = 'nV' | 'gG' | 'sG' | 'iE';
export function koRuleOf(def: Def, stage: string): KoRule {
  const y = def.year, k = def.kind;
  if (k === 'SA' && y >= 1993 && (stage !== 'F' || y < 2015)) return 'iE';
  if (k === 'EM' && y === 2004) return 'sG';
  if ((k === 'WM' && (y === 1998 || y === 2002)) || (k === 'EM' && (y === 1996 || y === 2000))) return 'gG';
  if ((k === 'KM' && y >= 1995 && y <= 2003) || (k === 'AS' && (y === 1996 || y === 2000)) || (k === 'NA' && y >= 1996 && y <= 2003) || (k === 'AF' && y >= 1996 && y <= 2002)) return 'gG';
  return 'nV';
}

/** Feste Plätze des ersten K.-o.-Spiels in Baum-Reihenfolge, sonst null (dann Auslosung). */
export function bracketSlots(def: Def, fmt: CupFormat): string[] | null {
  const g = fmt.groups, a = fmt.adv, b = fmt.best ?? 0;
  if (fmt.bye?.length || fmt.final || fmt.league) return null;
  if (g === 2 && a === 1 && !b) return ['1A', '1B'];
  if (g === 2 && a === 2 && !b) return ['1A', '2B', '1B', '2A'];
  if (g === 2 && a === 4) return ['1B', '4A', '2B', '3A', '2A', '3B', '1A', '4B'];
  if (g === 3 && a === 1 && b === 1) return ['1A', '2:BC', '1B', '1C'];
  if (g === 3 && a === 2 && b === 2) return ['1A', '3:BC', '2A', '2C', '1B', '3:AC', '1C', '2B'];
  if (g === 4 && a === 2 && !b) return ['1A', '2B', '1C', '2D', '1B', '2A', '1D', '2C'];
  if (g === 8 && a === 2 && !b) return ['1A', '2B', '1C', '2D', '1E', '2F', '1G', '2H', '1B', '2A', '1D', '2C', '1F', '2E', '1H', '2G'];
  if (g === 6 && a === 2 && b === 4) {
    // EM ab 2024 mit neuer Zuordnung der Dritten; sonst wie WM 1986–1994 / EM 2016–2021.
    if (def.kind === 'EM' && def.year >= 2024) return ['1B', '3:ADEF', '1A', '2C', '1F', '3:ABC', '2D', '2E', '1C', '3:DEF', '2A', '2B', '1E', '3:ABCD', '1D', '2F'];
    return ['2A', '2C', '1D', '3:BEF', '1B', '3:ACD', '1F', '2E', '1C', '3:ABF', '1E', '2D', '1A', '3:CDE', '2B', '2F'];
  }
  if (g === 12 && a === 2 && b === 8) return [
    '1E', '3:ABCDF', '1I', '3:CDFGH', '2A', '2B', '1F', '2C', '2K', '2L', '1H', '2J', '1D', '3:BEFIJ', '1G', '3:AEHIJ',
    '1C', '2F', '2E', '2I', '1A', '3:CEFHI', '1L', '3:EHIJK', '1J', '2H', '2D', '2G', '1B', '3:EFGIJ', '1K', '3:DEIJL'];
  return null;
}

/**
 * Plätze mit Mannschaften füllen. `place` = „1A“ → Nation; `extra` = beste Gruppen-(adv+1)-te
 * mit Gruppenbuchstabe. Zuordnung der Dritten per Rückverfolgung (erlaubte Gruppen je Platz,
 * wie die Tabellen der Verbände); gibt es keine gültige, gilt die Reihenfolge.
 */
export function fillSlots(slots: string[], place: Map<string, string>, extra: { c: string; g: string }[]): string[] | null {
  const free = slots.map((s, i) => ({ s, i })).filter((x) => x.s.includes(':'));
  const out: string[] = slots.map((s) => (s.includes(':') ? '' : place.get(s) ?? ''));
  if (out.some((c, i) => !c && !slots[i].includes(':'))) return null;
  if (free.length !== extra.length) return free.length ? null : out;
  const used = new Set<number>();
  const go = (k: number): boolean => {
    if (k === free.length) return true;
    const allowed = free[k].s.split(':')[1];
    for (let j = 0; j < extra.length; j++) {
      if (used.has(j) || !allowed.includes(extra[j].g)) continue;
      used.add(j); out[free[k].i] = extra[j].c;
      if (go(k + 1)) return true;
      used.delete(j);
    }
    return false;
  };
  if (!go(0)) free.forEach((f, k) => { out[f.i] = extra[k].c; });
  return out;
}

/** Name der zweiten Gruppenphase je Gruppe. */
export const SECOND_PREFIX = 'Zwischenrunde';
export const isSecondGroup = (name: string) => name.startsWith(SECOND_PREFIX);

/** Kürzel der Verlängerungsart für die Anzeige hinter dem Ergebnis. */
export function extraLabel(extra: string | undefined): string {
  switch (extra) {
    case 'nV': return ' n. V.';
    case 'iE': return ' i. E.';
    case 'gG': return ' n.G.G.';
    case 'sG': return ' n.S.G.';
    default: return '';
  }
}

/** Turniere mit Platzierungsspielen kennen „Dritter“/„Vierter“ als Ergebnis. */
export const THIRD_RESULTS = ['Dritter', 'Vierter'];
