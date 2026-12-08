// Erfolge (game/achievements/, ui/achievements.ts) ohne UI:
//   npm run test:achievements
// 1) Liste: Steam-Schlüssel gültig und eindeutig, Texte vorhanden, keine echten Namen
// 2) Neues Spiel 1975: nichts erreicht; nach einer Saison „Eine Saison im Amt“, Sieg/Ligaspiele passen zum Spielplan
// 3) Test-Vorlage nach 25 Jahren: Titel/Saisons/Zeitreise stimmen mit Vereinsbuch und Karriere überein
// 4) Ablage (localStorage-Ersatz): neue Erfolge einmal gemeldet, zweiter Aufruf meldet nichts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Game } from '../src/game/state';
import { ACHIEVEMENTS, ACH_GROUPS } from '../src/game/achievements/list';
import { scanAchievements } from '../src/game/achievements/check';
import { titlesOf } from '../src/game/clubRecords';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

// --- 1) Liste ------------------------------------------------------------------
const keys = ACHIEVEMENTS.map((a) => a.api);
ok(new Set(keys).size === keys.length, `${keys.length} Erfolge, Schlüssel eindeutig`);
ok(keys.every((k) => /^ACH_[A-Z0-9_]{1,60}$/.test(k)), 'Schlüssel im Steam-Format (A–Z, 0–9, _)');
ok(ACHIEVEMENTS.every((a) => a.name && a.desc && a.nameEn && a.descEn && ACH_GROUPS.some((g) => g.key === a.group)), 'Texte DE/EN und Gruppe vorhanden');
ok(ACHIEVEMENTS.every((a) => a.nameEn.length <= 64 && a.descEn.length <= 200), 'englische Texte kurz genug für Steam');
const banned = /FIFA|UEFA|DFB|Bundesliga|Champions League|Europa League|Football Manager/i;
ok(!ACHIEVEMENTS.some((a) => banned.test(`${a.name} ${a.desc} ${a.nameEn} ${a.descEn}`)), 'keine echten Verbands-/Wettbewerbsnamen');

// --- 2) Neues Spiel ------------------------------------------------------------------
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'boc',
  manager: { name: 'Test Manager', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
ok(scanAchievements(g).earned.size === 0, 'Spielstart: nichts erreicht');
let guard = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 1500) processDay(g, HEADLESS_UI);
const me = g.managedClubId;
const res = g.fixtures.filter((m) => m.result && (m.homeClubId === me || m.awayClubId === me));
const wins = res.filter((m) => (m.homeClubId === me ? m.result!.homeGoals - m.result!.awayGoals : m.result!.awayGoals - m.result!.homeGoals) > 0).length;
const s1 = scanAchievements(g);
ok(s1.earned.has('ACH_FIRST_WIN') === wins > 0, `erster Sieg passt zum Spielplan (${wins} Siege in ${res.length} Spielen)`);
ok(!s1.earned.has('ACH_FIRST_SEASON'), 'vor dem Saisonwechsel noch keine ganze Saison');
startNextSeason(g);
const s2 = scanAchievements(g);
ok(s2.earned.has('ACH_FIRST_SEASON'), 'nach dem Saisonwechsel: „Eine Saison im Amt“');
ok(s2.progress.ACH_SEASONS_10 === 1, `Fortschritt Saisons: ${s2.progress.ACH_SEASONS_10}`);
ok(!s2.earned.has('ACH_MILLENNIUM') && !s2.earned.has('ACH_SEASONS_10'), 'keine Langzeit-Erfolge nach einer Saison');

// --- 3) Vorlage nach 25 Jahren ---------------------------------------------------
const txt = readFileSync('public/saves/test-25-jahre.txt', 'utf8');
const t = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
prepareLoadedGame(t);
const s3 = scanAchievements(t);
const own = titlesOf(t, t.managedClubId).filter((x) => x.season >= '1975');
const league = own.filter((x) => x.kind === 'meister').length;
console.log(`  Vorlage ${t.season}, ${t.clubs[t.managedClubId]?.name}: große Titel ${own.filter((x) => !x.kind.startsWith('jugend')).map((x) => `${x.kind} ${x.season}`).join(', ') || '–'}`);
console.log(`  erreicht: ${[...s3.earned].join(', ')}`);
ok(s3.earned.has('ACH_SEASONS_10') && s3.earned.has('ACH_SEASONS_25'), 'Vorlage 25 Jahre: 10 und 25 Saisons');
ok(!s3.earned.has('ACH_SEASONS_50'), 'Vorlage 25 Jahre: noch keine 50 Saisons');
ok(s3.earned.has('ACH_MILLENNIUM') === (Number(t.season.slice(0, 4)) >= 2000), 'Jahrtausend passend zur Saison');
ok(s3.earned.has('ACH_LEAGUE_TITLE') === league > 0, `Meister passend zum Vereinsbuch (${league})`);
ok(s3.earned.has('ACH_CUP_WIN') === own.some((x) => x.kind === 'pokal') || t.cup?.winnerClubId === t.managedClubId, 'Pokalsieg passend zum Vereinsbuch');
ok(!s3.earned.has('ACH_REUNIFICATION'), 'Start im Westen: kein Erfolg „Über die Wende“');
ok(s3.progress.ACH_TITLES_10 >= 0 && s3.progress.ACH_ONE_CLUB >= 1, `Fortschritt Titel ${s3.progress.ACH_TITLES_10}, Vereinstreue ${s3.progress.ACH_ONE_CLUB}`);

// --- 4) Ablage ---------------------------------------------------------------------
const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
const { noteAchievements, achievementRecords, onAchievement, resetAchievementCheck } = await import('../src/ui/achievements');
let told = 0;
onAchievement((a) => { told += a.length; });
const first = noteAchievements(t);
ok(first.length === s3.earned.size && told === first.length, `erste Prüfung meldet ${first.length} Erfolge`);
resetAchievementCheck();
ok(noteAchievements(t).length === 0, 'zweite Prüfung meldet nichts erneut');
ok(Object.keys(achievementRecords()).length === s3.earned.size, 'Ablage enthält alle erreichten Erfolge');

if (fails) { console.error(`${fails} Prüfung(en) fehlgeschlagen`); process.exit(1); }
console.log('Erfolge: alles in Ordnung');
