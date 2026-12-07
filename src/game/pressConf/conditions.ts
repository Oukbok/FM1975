// =============================================================================
// PRESSEKONFERENZEN — Fragen als Daten (Ausbau 12/2026, Wunsch Pascal: Pool ×10)
// -----------------------------------------------------------------------------
// Fragen liegen als JSON mit englischen Schlüsseln in data/pressConf/pool/ (und
// optional im Datensatz, Feld `pressQuestions`). Hier wird die Bedingung `when`
// gegen die Lage geprüft und die Frage in die Laufzeitform `PcQuestionT` übersetzt.
// =============================================================================
import type { PcAbout, PcFacts, PcHas, PcNumber, PcQuestionT, PcWhen, PressQuestionDef } from './types';

const COMP: Record<string, NonNullable<PcFacts['comp']>> = { league: 'Liga', cup: 'Pokal', europe: 'Europapokal' };

function has(f: PcFacts, k: PcHas): boolean {
  switch (k) {
    case 'topAttack': case 'bluntAttack': case 'tightDefense': case 'leakyDefense': return !!f.flags?.includes(k);
    case 'out': return !!f.out;
    case 'won': return !!f.won;
    case 'opp': return !!f.opp;
    case 'table': return !!f.pos && !!f.size;
    case 'eastOpp': return !!f.eastOpp;
    // Überraschung: als Außenseiter gewonnen; Patzer: als Favorit nicht gewonnen
    case 'upset': return f.res === 'w' && f.favorite === 'opp';
    case 'slip': return f.res != null && f.res !== 'w' && f.favorite === 'own';
    case 'comeback': case 'fightback': case 'leadLost': case 'lateWinner': case 'lateEqualizer': case 'lateConceded':
    case 'pensWon': case 'pensLost': case 'extraTime': case 'injuredInMatch': case 'subScored': case 'through': return !!f.flow?.includes(k);
    // Weltmeisterschaft alle vier Jahre (1978, 1982 … 2026): Jahr mit Rest 2
    case 'wcYear': return f.year % 4 === 2;
    // großes Turnier im Sommer (Welt- oder Europameisterschaft): gerade Jahre, 2021 statt 2020
    case 'tourneyYear': return f.year === 2021 || (f.year % 2 === 0 && f.year !== 2020);
    default: return !!f[k];
  }
}

const margin = (f: PcFacts) => (f.gf != null && f.ga != null ? f.gf - f.ga : undefined);
const lo = (v: number | undefined, min: number | undefined) => min == null || (v != null && v >= min);
const hi = (v: number | undefined, max: number | undefined) => max == null || (v != null && v <= max);
const inList = <T>(v: T | undefined, list: T[] | undefined) => !list || (v != null && list.includes(v));
const flag = (v: boolean | undefined, want: boolean | undefined) => want == null || !!v === want;

/** Passt die Bedingung zur Lage? */
export function matchWhen(w: PcWhen | undefined, f: PcFacts): boolean {
  if (!w) return true;
  if (w.years && (f.year < w.years[0] || f.year > w.years[1])) return false;
  if (!inList(f.media, w.media)) return false;
  if (w.comp && (!f.comp || !w.comp.some((c) => COMP[c] === f.comp))) return false;
  if (!flag(f.home, w.home) || !flag(f.derby, w.derby) || !flag((f.derbyLevel ?? 0) >= 2, w.bigDerby) || !flag(f.ko, w.ko)
    || !flag(f.final, w.final) || !flag(f.opener, w.opener) || !flag(f.underdog, w.underdog) || !flag(f.midweek, w.midweek)) return false;
  if (w.home != null && f.home == null) return false;
  if (!inList(f.favorite, w.favorite) || !inList(f.seasonPart, w.seasonPart) || !inList(f.month, w.months)) return false;
  if (!inList(f.res, w.result) || !inList(f.weather, w.weather)) return false;
  if (!hi(f.gapTop, w.gapTopMax) || !lo(f.gapBottom, w.gapBottomMin) || !hi(f.oppBottom, w.oppBottomMax) || !lo(f.prevWinless, w.prevWinlessMin)) return false;
  if (!inList(f.lastRes, w.last) || !inList(f.firstLeg, w.firstLeg)) return false;
  if (!lo(f.pos, w.posMin) || !hi(f.pos, w.posMax) || !lo(f.oppPos, w.oppPosMin) || !hi(f.oppPos, w.oppPosMax)) return false;
  const fromBottom = f.pos && f.size ? f.size - f.pos + 1 : undefined;
  if (!hi(fromBottom, w.bottomMax) || !lo(fromBottom, w.bottomMin)) return false;
  if (!lo(f.streak, w.streakMin) || !hi(f.streak, w.streakMax) || !lo(f.winless, w.winlessMin)) return false;
  if (!lo(f.unbeaten, w.unbeatenMin) || !lo(f.oppUnbeaten, w.oppUnbeatenMin)) return false;
  if (!lo(f.board, w.boardMin) || !hi(f.board, w.boardMax) || !lo(f.fanMood, w.fansMin) || !hi(f.fanMood, w.fansMax)) return false;
  if (!lo(f.mediaPressure, w.mediaMin) || !hi(f.mediaPressure, w.mediaMax)) return false;
  const gap = f.pos && f.expected && f.size ? f.pos - f.expected : undefined;
  if (!lo(gap, w.belowTargetMin) || !lo(gap != null ? -gap : undefined, w.aboveTargetMin)) return false;
  if (!lo(margin(f), w.marginMin) || !hi(margin(f), w.marginMax) || !lo(f.gf, w.gfMin) || !hi(f.gf, w.gfMax) || !lo(f.ga, w.gaMin) || !hi(f.ga, w.gaMax)) return false;
  if (w.has && !w.has.every((k) => has(f, k))) return false;
  if (w.not && w.not.some((k) => has(f, k))) return false;
  return true;
}

/** Zahl {n} aus der Lage. */
export function numberOf(k: PcNumber | undefined, f: PcFacts): number | undefined {
  switch (k) {
    case undefined: return undefined;
    case 'oppUnbeaten': return f.oppUnbeaten;
    case 'streak': return f.streak;
    case 'losses': return -f.streak;
    case 'winless': return f.winless;
    case 'unbeaten': return f.unbeaten;
    case 'drought': return f.drought?.n;
    case 'goals': return f.scorer?.goals;
    case 'age': return f.youngster?.age;
    case 'heroGoals': return f.hero?.goals;
    case 'round': return f.round;
    case 'points': return f.points;
    case 'pos': return f.pos;
    case 'oppPos': return f.oppPos;
    case 'injuryWeeks': return f.injured ? Math.max(2, Math.round(f.injured.days / 7)) : undefined;
    case 'margin': { const m = margin(f); return m != null ? Math.abs(m) : undefined; }
    case 'gf': return f.gf;
    case 'ga': return f.ga;
  }
}

const aboutOf = (k: PcAbout | undefined) => (k ? (f: PcFacts) => f[k] : undefined);

/** Datenfrage → Laufzeitform. */
export function compileQuestion(d: PressQuestionDef): PcQuestionT {
  const w = d.weight ?? 1;
  const about = aboutOf(d.about);
  const n = d.n;
  return {
    id: d.id, topic: d.topic, phase: d.phase, ask: d.ask, answers: d.answers,
    // Spieler-Frage ohne Spieler bzw. Zahl-Frage ohne Zahl passt nie (sonst bliebe ein Platzhalter stehen)
    when: (f) => (matchWhen(d.when, f) && (!about || about(f)) && (!n || numberOf(n, f) != null) ? w : 0),
    about, num: n ? (f) => numberOf(n, f) : undefined,
  };
}

/** Prüfung einer Datenfrage (Test, Editor): Liste der Fehler, leer = in Ordnung. */
export function checkQuestion(d: PressQuestionDef): string[] {
  const e: string[] = [];
  if (!d || typeof d.id !== 'string' || !d.id) return ['ohne id'];
  if (typeof d.topic !== 'string' || !d.topic) e.push('ohne topic');
  if (!['pre', 'post', 'any'].includes(d.phase)) e.push(`phase „${d.phase}“ unbekannt`);
  if (!Array.isArray(d.ask) || d.ask.length < 2) e.push('weniger als 2 Fragefassungen');
  if (!Array.isArray(d.answers) || d.answers.length < 3) e.push('weniger als 3 Antworten');
  for (const a of d.answers ?? []) if (!Array.isArray(a.say) || a.say.length < 2) e.push(`Antwort „${a.tone}“: weniger als 2 Fassungen`);
  const KNOWN_WHEN = ['years', 'media', 'comp', 'home', 'derby', 'bigDerby', 'ko', 'final', 'opener', 'underdog', 'midweek', 'favorite', 'seasonPart', 'months',
    'last', 'firstLeg', 'posMin', 'posMax', 'bottomMax', 'bottomMin', 'oppPosMin', 'oppPosMax', 'streakMin', 'streakMax', 'winlessMin', 'unbeatenMin',
    'oppUnbeatenMin', 'boardMin', 'boardMax', 'fansMin', 'fansMax', 'mediaMin', 'mediaMax', 'belowTargetMin', 'aboveTargetMin', 'marginMin', 'marginMax',
    'gfMin', 'gfMax', 'gaMin', 'gaMax', 'result', 'weather', 'gapTopMax', 'gapBottomMin', 'oppBottomMax', 'prevWinlessMin', 'has', 'not'];
  for (const k of Object.keys(d.when ?? {})) if (!KNOWN_WHEN.includes(k)) e.push(`when.${k} unbekannt`);
  const TONES = ['ruhig', 'kampf', 'witz', 'lob', 'druck', 'weg', 'fans', 'mahnung', 'demut', 'stolz'];
  for (const a of d.answers ?? []) if (!TONES.includes(a.tone)) e.push(`Ton „${a.tone}“ unbekannt`);
  const texts = [...(d.ask ?? []), ...(d.answers ?? []).flatMap((a) => a.say ?? [])];
  for (const t of texts) if (typeof t !== 'string' || t.length > 110) e.push(`Text zu lang (${t?.length}): ${t}`);
  const ph = texts.join(' ') + (d.answers ?? []).flatMap((a) => [...(a.react ?? []), ...(a.head ?? [])]).join(' ');
  if (/\{spieler\}/.test(ph) && !d.about) e.push('{spieler} ohne about');
  // Stimmung: Fragen nach dem Spiel sagen, zu welchem Ergebnis sie passen (Wunsch Pascal 12/2026)
  if (d.phase === 'post' && !d.when?.result?.length) e.push('Frage nach dem Spiel ohne when.result');
  if (d.phase === 'pre' && d.when?.result) e.push('when.result vor dem Spiel');
  if (/\{n\}/.test(ph) && !d.n) e.push('{n} ohne n');
  return e.map((x) => `${d.id}: ${x}`);
}
