// =============================================================================
// Formation passt zur Spielidee (Wunsch Pascal 12/2026, Taktikerstellung Schritt 2):
// Jede Spielidee (`PRESETS` in components/tactics/instructions.ts) bewertet den
// Aufbau einer Formation – wie viele Spieler vorn, im Zentrum, auf den Flügeln,
// hinten. Die vier besten Formationen der Zeit werden empfohlen, jede mit einem
// Satz, warum. Ob der Kader dazu passt, entscheidet der Spieler selbst.
// Reine Regeln ohne Zufall; keine Wirkung auf die Match-Engine.
// =============================================================================
import type { Position } from '../types';
import { type Formation, decadeOf, liberoOut, FORMATIONS } from './formations';

export interface FormationTraits {
  /** Spieler im Angriff (MS, HS, LA, RA). */ front: number;
  /** Echte Spitzen (MS, HS). */ strikers: number;
  /** Flügel: Außenstürmer, Außenmittelfeld und hohe Außenverteidiger. */ wide: number;
  /** Zentrum (DM, ZM, OM). */ centre: number;
  /** Sechser. */ dms: number;
  /** Zehner. */ oms: number;
  /** Abwehr (LIB, IV, LV, RV). */ back: number;
  libero: boolean;
}

const has = (p: Position, list: Position[]) => list.includes(p);

export function formationTraits(f: Formation): FormationTraits {
  const t: FormationTraits = { front: 0, strikers: 0, wide: 0, centre: 0, dms: 0, oms: 0, back: 0, libero: f.libero };
  for (const s of f.slots) {
    if (has(s.position, ['MS', 'HS', 'LA', 'RA'])) t.front++;
    if (has(s.position, ['MS', 'HS'])) t.strikers++;
    if (has(s.position, ['LA', 'RA', 'LM', 'RM']) || (has(s.position, ['LV', 'RV']) && s.y < 64)) t.wide++;
    if (has(s.position, ['DM', 'ZM', 'OM'])) t.centre++;
    if (s.position === 'DM') t.dms++;
    if (s.position === 'OM') t.oms++;
    if (has(s.position, ['LIB', 'IV', 'LV', 'RV'])) t.back++;
  }
  return t;
}

interface IdeaRule { score: (t: FormationTraits) => number; why: (t: FormationTraits) => string }

/** Bewertung je Spielidee (IDs der `PRESETS`). */
const RULES: Record<string, IdeaRule> = {
  neutral: {
    score: (t) => (t.back === 4 ? 2 : 1) + (t.centre >= 2 && t.centre <= 4 ? 1 : 0) + (t.front >= 2 && t.front <= 3 ? 1 : 0),
    why: (t) => (t.back === 4 ? 'Viererkette und ein volles Mittelfeld: kein Mannschaftsteil ist zu dünn.' : 'Alle Mannschaftsteile sind besetzt, nichts ist zu dünn.'),
  },
  riegel: {
    score: (t) => (t.back >= 5 ? 3 : t.back === 4 && t.dms >= 1 ? 1 : 0) + (t.front <= 2 ? 1 : 0) + (t.dms >= 1 ? 1 : 0),
    why: (t) => (t.libero ? 'Libero hinter der Kette: hinten bleibt immer einer frei.' : t.back >= 5 ? 'Fünf hinten: kaum Raum hinter und neben der Abwehr.' : 'Sechser vor der Kette, wenig Spieler vorn: dicht und geduldig.'),
  },
  konter: {
    score: (t) => (t.strikers >= 2 ? 2 : t.front >= 2 ? 1 : 0) + (t.back >= 4 ? 1 : 0) + (t.dms >= 1 ? 1 : 0) + (t.front >= 4 ? -1 : 0),
    why: (t) => (t.strikers >= 2 ? 'Zwei Spitzen für den schnellen Ball, dahinter genug Spieler, um tief zu stehen.' : 'Schnelle Außen für das Umschalten, hinten kompakt.'),
  },
  fluegel: {
    score: (t) => (t.wide >= 4 ? 3 : t.wide >= 2 ? 2 : 0) + (t.strikers >= 1 ? 1 : 0) + (t.strikers >= 2 ? 1 : 0),
    why: (t) => (t.strikers >= 2 ? 'Beide Seiten besetzt und zwei Abnehmer im Strafraum.' : 'Beide Seiten besetzt, ein Abnehmer im Strafraum.'),
  },
  rush: {
    score: (t) => (t.strikers >= 2 ? 3 : t.front >= 3 ? 1 : 0) + (t.centre >= 3 ? 1 : 0),
    why: (t) => (t.strikers >= 2 ? 'Zwei Spitzen für lange Bälle, das Mittelfeld sammelt die zweiten Bälle.' : 'Drei vorne für lange Bälle, wenig Umweg über das Mittelfeld.'),
  },
  offensiv: {
    score: (t) => (t.front >= 3 ? 2 : t.front === 2 ? 1 : 0) + (t.centre >= 3 ? 1 : 0) + (t.back === 4 ? 1 : 0),
    why: (t) => (t.front >= 3 ? 'Drei vorne halten den Gegner in seiner Hälfte, die Mitte rückt nach.' : 'Zwei Spitzen binden die Abwehr, das Mittelfeld rückt geschlossen nach.'),
  },
  falle: {
    score: (t) => (t.back === 4 && !t.libero ? 3 : t.back === 3 ? 1 : 0) + (t.centre >= 3 ? 1 : 0),
    why: (t) => (t.back === 4 ? 'Flache Viererkette: die Abseitsfalle greift nur ohne freien Mann dahinter.' : 'Dreierkette, die zusammen herausrückt.'),
  },
  pressing: {
    score: (t) => (t.front >= 3 ? 3 : t.front === 2 ? 1 : 0) + (t.centre >= 3 ? 1 : 0) + (t.back === 4 && !t.libero ? 1 : 0),
    why: (t) => (t.front >= 3 ? 'Drei vorne laufen die ganze Abwehr an, die Mitte schiebt nach.' : 'Zwei Spitzen pressen, dahinter ein dichtes Zentrum.'),
  },
  ballbesitz: {
    score: (t) => (t.centre >= 4 ? 3 : t.centre === 3 ? 2 : 0) + (t.oms >= 1 ? 1 : 0) + (t.strikers <= 1 ? 1 : 0),
    why: (t) => (t.centre >= 4 ? 'Viele Spieler im Zentrum: immer eine Anspielstation frei.' : 'Dreieck im Mittelfeld: kurze Wege für den Ball.'),
  },
  gegenpress: {
    score: (t) => (t.front >= 3 ? 2 : t.strikers >= 2 && t.centre >= 4 ? 2 : 0) + (t.centre >= 3 ? 1 : 0) + (t.back === 4 && !t.libero ? 1 : 0),
    why: (t) => (t.front >= 3 ? 'Drei vorne laufen an, die Mitte rückt eng nach.' : 'Vier im Zentrum: Ballverluste werden sofort zurückerobert.'),
  },
};

/** Passt die Formation gut zur Spielidee? Punkte (höher = besser) und der Grund in einem Satz. */
export function formationFit(f: Formation, ideaId: string): { score: number; why: string } {
  const r = RULES[ideaId] ?? RULES.neutral;
  const t = formationTraits(f);
  return { score: r.score(t), why: r.why(t) };
}

/** Formationen der Zeit (Jahrzehnt des Jahres, ohne Libero nach dessen Ende); `older` = auch frühere. */
export function formationsOfTime(year: number, older = false): Formation[] {
  const d = decadeOf(year);
  return FORMATIONS.filter((f) => (older ? f.eras.some((e) => e <= d) : f.eras.includes(d)) && !(f.libero && liberoOut(year)));
}

/**
 * Gängige Formationen je Jahrzehnt (Wunsch Pascal 7.12.2026: zuerst Normales, Exoten nur zusätzlich).
 * Empfehlungen nehmen bis zu drei davon und füllen erst dann mit Sonderformen auf.
 */
export const COMMON_FORMATIONS: Record<number, string[]> = {
  1970: ['4-3-3', '4-4-2', 'libero-1-4-3-2', 'libero-1-3-3-3', '4-2-4'],
  1980: ['4-4-2', 'libero-1-4-3-2', 'libero-1-3-4-2', '3-5-2', '4-3-3', '4-4-2-raute'],
  1990: ['4-4-2', '3-5-2', '4-4-2-raute', 'libero-1-3-4-2', '4-3-1-2', '4-4-1-1'],
  2000: ['4-4-2', '4-2-3-1', '4-5-1', '4-4-2-raute', '4-3-1-2', '3-5-2'],
  2010: ['4-2-3-1', '4-3-3', '4-3-3-f9', '4-4-2', '3-5-2', '4-1-4-1', '3-4-3'],
  2020: ['4-3-3', '4-2-3-1', '4-3-3-f9', '3-4-2-1', '4-4-2', '3-5-2', '4-1-4-1', '3-4-3'],
  2030: ['4-3-3', '4-2-3-1', '4-3-3-f9', '3-4-2-1', '3-4-3', '4-1-4-1'],
};
/** Klassiker je Spielidee (zählen als gängig und rücken nach vorn), z. B. Ballbesitz mit falscher Neun. */
const IDEA_CLASSICS: Record<string, string[]> = {
  ballbesitz: ['4-3-3-f9', '4-3-3', '4-4-2-raute'], gegenpress: ['4-3-3', '4-2-3-1', '4-4-2'], pressing: ['4-3-3', '4-4-2'],
  konter: ['4-4-2', '4-2-3-1', '4-4-1-1'], fluegel: ['4-4-2', '4-3-3', '3-5-2'], riegel: ['5-4-1', '5-3-2', 'libero-1-4-4-1', 'libero-1-4-3-2'],
  rush: ['4-4-2', '3-5-2', '4-2-4'], offensiv: ['4-3-3', '4-2-3-1'], falle: ['4-4-2', '4-3-3'],
};
export const isCommonFormation = (id: string, year: number): boolean => (COMMON_FORMATIONS[decadeOf(year)] ?? []).includes(id);

/**
 * Bis zu `n` Empfehlungen für eine Spielidee aus den Formationen der Zeit: zuerst bis zu `n − 1` gängige,
 * dann die besten übrigen. Bei gleicher Bewertung zuerst, was die Mannschaft schon kennt (`fam` 0–100),
 * dann gängige, dann die Reihenfolge der Liste.
 */
export function recommendFormations(ideaId: string, year: number, fam: (id: string) => number = () => 0, n = 4): { f: Formation; why: string; score: number }[] {
  const all = formationsOfTime(year)
    .map((f, i) => {
      const fav = (IDEA_CLASSICS[ideaId] ?? []).includes(f.id), fit = formationFit(f, ideaId);
      return { f, i, c: fav || isCommonFormation(f.id, year) ? 1 : 0, why: fit.why, score: fit.score + (fav ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score || fam(b.f.id) - fam(a.f.id) || b.c - a.c || a.i - b.i);
  const favs = IDEA_CLASSICS[ideaId] ?? [];
  const fi = (id: string) => (favs.includes(id) ? favs.indexOf(id) : 99);
  const common = all.filter((x) => x.c).sort((a, b) => fi(a.f.id) - fi(b.f.id)).slice(0, Math.max(1, n - 1));
  const rest = all.filter((x) => !common.includes(x)).slice(0, n - common.length);
  return [...common, ...rest].map(({ f, why, score }) => ({ f, why, score }));
}

/** Kurztext je Formation für Listen (eine Zeile). */
export const FORMATION_SHORT: Record<string, string> = {
  '4-4-2': 'zwei Spitzen, flaches Mittelfeld', '4-3-3': 'Flügelstürmer und Mittelstürmer', '3-5-2': 'Schienenspieler außen',
  '4-2-3-1': 'Doppelsechs, Zehner, eine Spitze', '5-3-2': 'Fünferkette, zwei Spitzen', '3-4-3': 'drei Stürmer, Schienen',
  '4-1-4-1': 'ein Sechser, vier dahinter', '3-4-2-1': 'zwei Zehner hinter der Spitze', '5-4-1': 'tiefer Block',
  '4-2-1-3': 'Zehner hinter drei Stürmern', '4-3-3-f9': 'Mittelstürmer lässt sich fallen', '5-2-3': 'Fünferkette, drei vorn',
  '4-6-0': 'ohne echte Spitze', '4-4-2-raute': 'Mittelfeldraute', '4-2-2-2': 'magisches Viereck', '3-4-1-2': 'Zehner hinter zwei Spitzen',
  '3-6-1': 'volles Mittelfeld', 'libero-1-4-3-2': 'freier Mann hinter der Kette', 'libero-1-3-4-2': 'Libero, drei Manndecker',
  'libero-1-2-5-2': 'Libero, fünf im Mittelfeld', '4-2-4': 'vier Angreifer', 'libero-1-3-3-3': 'Libero, drei Stürmer',
  '3-3-1-3': 'Totaler Fußball', 'libero-1-4-4-1': 'Riegel mit Libero', '4-4-1-1': 'hängende Spitze', '4-3-1-2': 'Zehner, zwei Spitzen',
  '4-1-3-2': 'Sechser, drei dahinter', '4-5-1': 'fünf im Mittelfeld', '4-3-2-1': 'Tannenbaum', '3-1-4-2': 'Sechser vor der Dreierkette',
  '3-4-3-raute': 'Raute vor der Dreierkette', '5-2-1-2': 'Fünferkette, Zehner, zwei Spitzen', 'wm-3-2-2-3': 'das alte WM-System',
  '3-2-4-1': 'Box im Aufbau, vier zwischen den Linien', '3-2-2-3': 'Mittelfeld als Viereck, drei vorn',
  'libero-1-4-2-3': 'Libero, drei Stürmer', 'libero-1-3-5-1': 'Libero, eine Spitze',
};

/** Jahrzehnte als kurzer Text („80er–2020er“, „1975–79, 80er“); leer = nur historisch. */
export function erasText(eras: readonly number[]): string {
  if (!eras.length) return 'historisch';
  const lab = (d: number) => (d < 2000 ? `${d % 100}er` : d === 2030 ? 'ab 2030' : `${d}er`);
  const s = [...eras].sort((a, b) => a - b), runs: number[][] = [];
  for (const d of s) { const r = runs[runs.length - 1]; if (r && d === r[r.length - 1] + 10) r.push(d); else runs.push([d]); }
  return runs.map((r) => (r.length === 1 ? lab(r[0]) : r[r.length - 1] === 2030 ? `ab ${r[0] === 1970 ? 1975 : r[0]}` : `${lab(r[0])}–${lab(r[r.length - 1])}`)).join(', ');
}

/** Wiki-Tabelle aller eingebauten Formationen (aus den Daten, damit sie nie veraltet). */
export function formationTableMd(): string {
  const rows = [...FORMATIONS].sort((a, b) => (a.eras[0] ?? 9999) - (b.eras[0] ?? 9999)).map((f) => `| ${f.label} | ${erasText(f.eras)} | ${FORMATION_SHORT[f.id] ?? ''} |`);
  return ['| Formation | typisch | Charakter |', '|-----------|---------|-----------|', ...rows].join('\n');
}
