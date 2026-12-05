// =============================================================================
// Pressekonferenzen ohne UI: eine Saison (Start 1975, optional anderes Jahr) über
// den Tagesablauf; vor jedem fälligen eigenen Spiel und nach jedem Spiel wird wie
// in der Oberfläche geprüft, ob eine Runde fällig ist, zufällig geantwortet und
// abgeschlossen. Prüft: Anzahl je Saison, keine offenen Platzhalter, kurze Texte,
// Abwechslung (kaum gleiche Fragen hintereinander), Wirkung kommt an, Modus „aus“.
//   npm run test:pressconf [startjahr=1975]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { dueConference, type PcMode } from '../src/game/pressConf';
import { applyAnswer, finishConference } from '../src/game/pressConf/apply';
import { PRE_QUESTIONS } from '../src/data/pressConf/questionsPre';
import { ERA_QUESTIONS, POST_QUESTIONS } from '../src/data/pressConf/questionsPost';
import { Game } from '../src/game/state';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

// --- Vorlagen: jede Frage hat Fassungen, drei Antworten mit Fassungen --------
for (const q of [...PRE_QUESTIONS, ...POST_QUESTIONS, ...ERA_QUESTIONS]) {
  if (q.ask.length < 2 || q.answers.length < 3 || q.answers.some((a) => a.say.length < 2)) ok(false, `Vorlage ${q.id}: zu wenig Fassungen`);
  for (const t of [...q.ask, ...q.answers.flatMap((a) => a.say)]) if (t.length > 110) ok(false, `Vorlage ${q.id}: Text zu lang (${t.length}): ${t}`);
}
const ids = [...PRE_QUESTIONS, ...POST_QUESTIONS, ...ERA_QUESTIONS].map((q) => q.id);
ok(new Set(ids).size === ids.length, `${ids.length} Fragen-Vorlagen, IDs eindeutig`);

function run(mode: PcMode, startYear: number) {
  seed = 1975;
  const g: Game = createNewGame({
    managedClubId: 'fra', startYear,
    manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  } as any);
  (g as any).simAutoManage = true;
  const held: { date: string; title: string; qs: string[]; phase: string }[] = [];
  let open = 0, msgs = 0;
  const handle = (due: ReturnType<typeof findOwnMatchDue>) => {
    const c = dueConference(g, due, mode);
    if (!c) return;
    const picks = c.questions.map((q, i) => {
      const ai = Math.floor(Math.random() * q.answers.length);
      applyAnswer(g, c, i, q.answers[ai]);
      return ai;
    });
    for (const q of c.questions) for (const t of [q.text, ...q.answers.flatMap((a) => [a.text, a.react, a.head])]) if (/\{\w+\}/.test(t)) open++;
    const before = g.messages[0];
    finishConference(g, c, picks, false);
    msgs += g.messages[0] !== before && g.messages[0].category === 'media' ? 1 : 0;
    held.push({ date: g.calendar.currentDate, title: c.title, qs: c.questions.map((q) => q.id), phase: c.phase });
  };
  let n = 0;
  while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
    const went = processDay(g, ui);
    if (!went) {
      const due = findOwnMatchDue(g);
      if (due) { handle(due); quickSimOwnMatch(g, due); handle(null); processDay(g, ui); }
    }
  }
  const bets = g.messages.filter((m) => /Wort gehalten|gelohnt|Große Worte|erinnert an deine Worte/.test(m.subject)).length;
  return { g, held, open, msgs, bets };
}

const year = Number(process.argv[2]) || 1975;
const r = run('normal', year);
console.log(r.held.map((h) => `  ${h.date} ${h.phase === 'pre' ? 'vor ' : 'nach'} ${h.title.padEnd(28)} ${h.qs.join(', ')}`).join('\n'));
ok(r.held.length >= 4 && r.held.length <= 22, `Saison ${year}: ${r.held.length} Pressekonferenzen (Ziel 4–22)`);
ok(r.open === 0, `keine offenen Platzhalter (${r.open})`);
ok(r.msgs === r.held.length, `jede Runde gibt eine Meldung im Newscenter (${r.msgs})`);
ok(r.bets >= 1, `mutige Antworten werden nach dem Spiel abgerechnet (${r.bets} Meldungen in den letzten 80)`);
let repeats = 0;
for (let i = 1; i < r.held.length; i++) repeats += r.held[i].qs.filter((q) => r.held[i - 1].qs.includes(q)).length;
const all = r.held.flatMap((h) => h.qs);
ok(repeats <= Math.ceil(r.held.length / 3), `kaum gleiche Fragen in aufeinanderfolgenden Runden (${repeats})`);
ok(new Set(all).size >= Math.min(12, all.length * 0.5), `Abwechslung: ${new Set(all).size} verschiedene Fragen bei ${all.length} gestellten`);
const big = run('gross', year);
ok(big.held.length < r.held.length && big.held.length >= 1, `„Nur große Anlässe“: ${big.held.length} statt ${r.held.length}`);
const off = run('aus', year);
ok(off.held.length === 0, `„Aus“: keine Pressekonferenz (${off.held.length})`);

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
