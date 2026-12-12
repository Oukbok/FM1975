// =============================================================================
// Begleitete erste Saison (game/coachGuide.ts) ohne UI: eine Saison ab 1975 als Mensch,
// jeden Tag alle fälligen Hinweise lesen und schließen.
// Prüft: Willkommen am ersten Tag, Hinweis vor dem ersten Spiel (≤ 3 Tage), Transferfrist vor dem
// Fensterschluss, höchstens ein Lagehinweis je Tag, Seitenhinweise einmal je Seite, Abschied zum
// Saisonende schaltet ab, danach nichts mehr; ohne Zustand (alte Stände) keine Hinweise;
// Wiedereinschalten verlängert bis zum Ende der laufenden Saison; Ablage je Manager.
//   npm run test:guide
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { coachGuideOf, coachGuideOn, dismissGuideHint, nextGuideHint, setCoachGuide } from '../src/game/coachGuide';
import { startNextSeason } from '../src/game/season';
import { Game } from '../src/game/state';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

const g: Game = createNewGame({
  managedClubId: 'fra', manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
ok(nextGuideHint(g, 'dashboard') === null, 'ohne Zustand (alte Stände, Tests) keine Hinweise');
setCoachGuide(g, true);
ok(!!(g as any).humans?.h1?.guide, 'Ablage unter humans.h1.guide');
ok(coachGuideOf(g)!.until === g.calendar.seasonEndDate, 'läuft bis zum Saisonende');

const log: { d: string; id: string; text: string }[] = [];
const take = (screen = 'dashboard') => {
  let n = 0, h;
  while ((h = nextGuideHint(g, screen)) && n++ < 10) { log.push({ d: g.calendar.currentDate, id: h.id, text: h.text }); dismissGuideHint(g, h); }
};
take();
ok(log[0]?.id === 't:welcome', `erster Hinweis Willkommen (${log[0]?.text})`);
ok(log.filter((x) => x.id.startsWith('t:')).length === 2, `am ersten Tag Willkommen + ein Lagehinweis (${log.map((x) => x.id).join(', ')})`);
// Seitenhinweis einmal
const p1 = nextGuideHint(g, 'tactics');
ok(p1?.id === 'p:tactics' && !p1.target, 'Seitenhinweis Taktik, ohne Hinführen');
if (p1) dismissGuideHint(g, p1);
ok(nextGuideHint(g, 'tactics')?.id !== 'p:tactics', 'Seitenhinweis nur einmal');

let n = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
  const went = processDay(g, ui);
  if (!went) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, ui); } }
  take();
}
const own = g.fixtures.filter((f) => f.homeClubId === g.managedClubId || f.awayClubId === g.managedClubId).sort((a, b) => a.date.localeCompare(b.date));
for (const x of log) console.log(`     ${x.d} ${x.id.padEnd(14)} ${x.text}`);
const fm = log.find((x) => x.id === 't:firstMatch');
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
ok(!!fm && days(fm.d, own[0].date) <= 3 && days(fm.d, own[0].date) >= 0, `vor dem ersten Spiel (${fm?.d} → ${own[0]?.date})`);
const win = log.find((x) => x.id === 't:window');
ok(!!win && win.d < '1975-08-31', `Transferfrist vor dem Schluss (${win?.d})`);
ok(log.some((x) => x.id === 't:firstResult'), 'Hinweis nach dem ersten Ergebnis');
const perDay = new Map<string, number>();
for (const x of log) if (x.id.startsWith('t:') && x.id !== 't:welcome') perDay.set(x.d, (perDay.get(x.d) ?? 0) + 1);
ok([...perDay.values()].every((v) => v <= 1), 'höchstens ein Lagehinweis je Tag');
ok(new Set(log.map((x) => x.id)).size === log.length, 'jeder Hinweis nur einmal');
ok(log[log.length - 1]?.id === 't:end', 'Abschied als letzter Hinweis');
ok(!coachGuideOn(g), 'nach dem Abschied aus');
ok(log.length >= 10, `genug Hinweise in der Saison (${log.length})`);
ok(log.every((x) => x.text.length <= 190 && !/\{\w+\}/.test(x.text)), 'Texte kurz, alle Platzhalter gefüllt');

// Wiedereinschalten in der nächsten Saison
startNextSeason(g);
ok(nextGuideHint(g, 'dashboard') === null, 'neue Saison: aus bleibt aus');
setCoachGuide(g, true);
ok(coachGuideOn(g) && coachGuideOf(g)!.until === g.calendar.seasonEndDate, 'wieder an: bis Ende der laufenden Saison');
ok(nextGuideHint(g, 'dashboard')?.id !== 't:welcome', 'Willkommen kommt nicht noch einmal');
console.log(fails ? `\n${fails} Fehler` : '\nalles OK');
process.exit(fails ? 1 : 0);
