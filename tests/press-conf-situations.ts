// =============================================================================
// Pressekonferenzen: Passt die Frage zur Lage? (Wunsch Pascal 12/2026: „Diese Frage ergibt
// keinen Sinn nach einem grandiosen Sieg“). Teil von `npm run test:pressconf`.
//  1. Stimmung in den Daten: Jede Frage nach dem Spiel nennt `when.result`; Fragen, die nach
//     einem Sieg kommen können, sprechen nie von Niederlage (und umgekehrt) – in Frage und Antworten.
//  2. Lagewörter vor dem Spiel (Krise, Serie, Abstieg, Pfiffe …) nur mit passender Bedingung.
//  3. Spielszenen: 5:0, 0:4, Remis beim Favoriten, Elfmetersieg, Serie, Krise, Tabellenspitze,
//     Abstiegsplatz, Saisonstart … je 400 Runden; jede gestellte Frage samt Antworten wird gegen
//     die Szene geprüft.
// =============================================================================
import { BUILTIN_PRESS } from '../src/data/pressConf/pool';
import { buildQuestions } from '../src/game/pressConf/build';
import type { PcFacts, PressConfState, PressQuestionDef } from '../src/game/pressConf/types';

type Ok = (c: boolean, msg: string) => void;
type Res = 'w' | 'd' | 'l';

/** Wörter, die eine Niederlage bzw. einen Sieg voraussetzen. */
const LOSS = /\b(Niederlage|verloren|Pleite|Klatsche|ohne Punkte|keine Punkte|Rückschlag|Debakel|Blamage|blamiert|trotz allem|Trotz des Ergebnisses|Trotz der Niederlage|Pfiffe|ausgepfiffen)\b/i;
const WIN = /\b(gewonnen|Kantersieg|Derbysieg|Heimsieg|Auswärtssieg|Siegtor|Sieg heute|Dieser Sieg|diesen Sieg|der Sieg|den Sieg|ein Sieg|Sieg gegen|Wieder gewonnen)\b/i;
/** Erlaubte Ausnahmen: der Satz spricht über etwas anderes (Redewendung, Gegner, Regel, verpasster Sieg). */
const WIN_OK = /(Sieg verschenkt|zum Sieg gereicht|nicht zum Sieg|kein Sieg|ohne Sieg|nächste[nr]? Sieg|Sieg ist|nach einem Sieg finde|wie ein Sieg|ein Sieg künftig|für einen Sieg|verdient gewonnen\?|hätten wir [^.]*gewonnen)/i;
const LOSS_OK = /(nichts verloren|geht verloren|habe ich leider verloren|(Stimme|Fingernägel|Plan|Notizbuch|Zeugwart)[^.]*verloren|ohne Niederlage|nächste Niederlage|wie sich eine Niederlage|nach einer Niederlage noch|praktisch eine Niederlage|gibt es keine Punkte)/i;

const textsOf = (q: PressQuestionDef) => [...q.ask, ...q.answers.flatMap((a) => a.say)];
const resultsOf = (q: PressQuestionDef): Res[] => (q.phase === 'pre' ? [] : q.when?.result ?? ['w', 'd', 'l']);

export function moodClash(t: string, res: Res): string | null {
  if (res === 'w' && LOSS.test(t) && !LOSS_OK.test(t)) return 'Niederlage-Wort nach einem Sieg';
  if (res !== 'w' && WIN.test(t) && !WIN_OK.test(t)) return `Sieg-Wort nach ${res === 'd' ? 'einem Remis' : 'einer Niederlage'}`;
  if (res === 'd' && /\b(ohne Punkte|keine Punkte)\b/i.test(t)) return 'ohne Punkte nach einem Remis';
  return null;
}

/** Lagewörter vor dem Spiel und die Bedingung, die sie brauchen. */
const PRE_RULES: { re: RegExp; need: (w: NonNullable<PressQuestionDef['when']>) => boolean; what: string }[] = [
  { re: /\b(Krise|ohne Sieg|sieglos|Negativlauf|Talfahrt)\b/i, what: 'Krise ohne schlechte Serie',
    need: (w) => (w.winlessMin ?? 0) >= 2 || (w.streakMax ?? 0) <= -2 || !!w.last?.every((x) => x !== 'w') || (w.boardMax ?? 100) <= 45 || (w.mediaMin ?? 0) >= 55 || (w.prevWinlessMin ?? 0) >= 2 },
  { re: /\b(Siege in Folge|Siege am Stück|Siegesserie|Erfolgswelle|Höhenflug)\b/i, what: 'Siegesserie ohne Serie', need: (w) => (w.streakMin ?? 0) >= 2 },
  { re: /\b(ungeschlagen|ohne Niederlage)\b/i, what: 'ungeschlagen ohne Serie', need: (w) => (w.unbeatenMin ?? 0) >= 3 || (w.oppUnbeatenMin ?? 0) >= 3 || (w.streakMin ?? 0) >= 3 },
  { re: /\b(Abstieg\w*|Klassenerhalt|rote Laterne|Kellerkind|unten drin|ums Überleben)\b/i, what: 'Abstieg ohne Tabellenbedingung',
    need: (w) => w.bottomMax != null || w.oppBottomMax != null || w.gapBottomMin != null },
  { re: /\bTabellenführer\.|\bGanz oben\.|Die Meisterschaft ist zum Greifen nah/i, what: 'Tabellenführer ohne Platz 1', need: (w) => (w.posMax ?? 99) <= 1 },
  { re: /\bPfiffe\b/i, what: 'Pfiffe ohne schlechte Lage', need: (w) => (w.fansMax ?? 100) <= 45 || !!w.last?.every((x) => x !== 'w') || !!w.result?.every((x) => x === 'l') },
  { re: /\b(Regen|Schnee|Hitze|tiefer Boden|bei dieser Hitze|Nässe)\b/i, what: 'Wetter ohne Wetterbedingung', need: (w) => !!w.weather || !!w.months },
  { re: /\b(Zurück|zurück)lag|\bRückstand\b/, what: 'Rückstand ohne Spielverlauf', need: (w) => !!w.has?.some((h) => h === 'comeback' || h === 'fightback') || !!w.last },
];

export function checkSituations(ok: Ok): void {
  // ---- 1. Stimmung in den Daten
  let mood = 0;
  for (const q of BUILTIN_PRESS) {
    for (const res of resultsOf(q)) for (const t of textsOf(q)) {
      const why = moodClash(t, res);
      if (why) { mood++; ok(false, `Lage ${q.id}: ${why}: „${t}“`); }
    }
  }
  ok(mood === 0, `Stimmung: Fragen und Antworten passen zum möglichen Ergebnis (${mood} Fehler)`);

  // ---- 2. Lagewörter brauchen eine Bedingung
  let pre = 0;
  for (const q of BUILTIN_PRESS) {
    const t = q.ask.join(' ');
    for (const r of PRE_RULES) if (r.re.test(t) && !r.need(q.when ?? {})) { pre++; ok(false, `Lage ${q.id}: ${r.what}: „${q.ask[0]}“`); }
  }
  ok(pre === 0, `Lagewörter in Fragen nur mit passender Bedingung (${pre} Fehler)`);

  // ---- 3. Spielszenen
  const base = (year: number): PcFacts => ({
    year, media: year < 1990 ? 'print' : year < 2010 ? 'tv' : 'net', club: 'Frankfurt Rot', clubShort: 'FRA', city: 'Frankfurt', coach: 'Test',
    opp: 'Köln Weiß', oppShort: 'KÖL', oppCity: 'Köln', comp: 'Liga', label: 'Liga · 12. Spieltag', home: true, derby: false, derbyLevel: 0, ko: false, final: false, opener: false,
    pos: 8, oppPos: 9, size: 18, points: 14, streak: 0, winless: 0, unbeaten: 0, board: 60, fanMood: 55, mediaPressure: 40, expected: 8,
    favorite: 'even', seasonPart: 'mid', round: 12, month: 11, midweek: false, weather: 'bewoelkt', gapTop: 3, gapBottom: 3, oppBottom: 10,
  });
  type Scene = { name: string; phase: 'pre' | 'post'; f: Partial<PcFacts>; bad: (t: string) => string | null };
  const post = (res: Res) => (t: string) => moodClash(t, res);
  const scenes: Scene[] = [
    { name: '5:0-Sieg', phase: 'post', f: { gf: 5, ga: 0, res: 'w', flow: [], streak: 1, prevWinless: 0 }, bad: post('w') },
    { name: '3:1-Sieg gegen den Favoriten', phase: 'post', f: { gf: 3, ga: 1, res: 'w', favorite: 'opp', flow: ['comeback'], streak: 2 }, bad: post('w') },
    { name: '1:0 mit spätem Siegtor', phase: 'post', f: { gf: 1, ga: 0, res: 'w', flow: ['lateWinner'], streak: 1, prevWinless: 4 }, bad: post('w') },
    { name: 'Elfmetersieg im Pokal', phase: 'post', f: { gf: 1, ga: 1, res: 'w', comp: 'Pokal', ko: true, flow: ['pensWon', 'through'], label: 'Pokal · Achtelfinale' }, bad: post('w') },
    { name: '1:1 beim Favoriten', phase: 'post', f: { gf: 1, ga: 1, res: 'd', favorite: 'opp', home: false, flow: ['fightback'] }, bad: post('d') },
    { name: '0:0 als Favorit', phase: 'post', f: { gf: 0, ga: 0, res: 'd', favorite: 'own', flow: [] }, bad: post('d') },
    { name: '2:2 nach Führung', phase: 'post', f: { gf: 2, ga: 2, res: 'd', flow: ['leadLost', 'lateConceded'] }, bad: post('d') },
    { name: '0:1-Niederlage', phase: 'post', f: { gf: 0, ga: 1, res: 'l', streak: -1, winless: 1, flow: [] }, bad: post('l') },
    { name: '0:4-Klatsche, Abstiegsplatz', phase: 'post', f: { gf: 0, ga: 4, res: 'l', streak: -3, winless: 5, pos: 17, gapBottom: -1, board: 35, flow: [] }, bad: post('l') },
    { name: 'Pokal-Aus im Elfmeterschießen', phase: 'post', f: { gf: 2, ga: 2, res: 'l', comp: 'Pokal', ko: true, out: true, flow: ['pensLost', 'extraTime'], label: 'Pokal · Viertelfinale' }, bad: post('l') },
    { name: 'vor dem Spiel: 6 Siege in Folge, Platz 1', phase: 'pre', f: { streak: 6, unbeaten: 9, pos: 1, gapTop: 0, lastRes: 'w', lastScore: '3:0', fanMood: 80 },
      bad: (t) => (/\b(Krise|ohne Sieg|Pfiffe|Abstieg|Fehlstart|Niederlage zuletzt)\b/i.test(t) ? 'Krisenwort bei Siegesserie' : null) },
    { name: 'vor dem Spiel: 7 ohne Sieg, Platz 16', phase: 'pre', f: { streak: -3, winless: 7, unbeaten: 0, pos: 16, gapTop: 9, gapBottom: 0, lastRes: 'l', lastScore: '0:2', fanMood: 30, board: 38, mediaPressure: 70 },
      bad: (t) => (/\b(Siege in Folge|Siegesserie|Tabellenführer\.|Höhenflug|Euphorie|ungeschlagen)\b/i.test(t) ? 'Erfolgswort in der Krise' : null) },
    { name: 'vor dem 1. Spieltag', phase: 'pre', f: { pos: undefined, oppPos: undefined, round: 1, seasonPart: 'early', opener: true, gapTop: undefined, gapBottom: undefined, oppBottom: undefined, month: 8 },
      bad: (t) => (/\b(Platz \d+|Tabellenführer|Siege in Folge|ohne Sieg|zuletzt nur|im letzten Spiel|Die Serie)\b/i.test(t) ? 'Tabelle/Serie vor dem ersten Spiel' : null) },
  ];
  const st = (): PressConfState => ({ v: 1, recentQ: [], recentT: [], seen: [] });
  for (const year of [1978, 1998, 2022]) {
    for (const sc of scenes) {
      const f = { ...base(year), ...sc.f } as PcFacts;
      let errs = 0, rounds = 0;
      const shown = new Set<string>();
      for (let i = 0; i < 400; i++) {
        const qs = buildQuestions(st(), f, sc.phase, `szene|${sc.name}|${year}|${i}`);
        if (qs.length >= 2) rounds++;
        for (const q of qs) {
          shown.add(q.id);
          for (const t of [q.text, ...q.answers.map((a) => a.text)]) {
            const why = sc.bad(t) ?? (/\{\w+\}/.test(t) ? 'offener Platzhalter' : null);
            if (why && errs++ < 3) ok(false, `Szene ${year} „${sc.name}“: ${q.id}: ${why}: „${t}“`);
          }
        }
      }
      ok(errs === 0 && rounds >= 380, `Szene ${year} „${sc.name}“: ${shown.size} verschiedene Fragen, ${rounds}/400 Runden, ${errs} Widersprüche`);
    }
  }
}
