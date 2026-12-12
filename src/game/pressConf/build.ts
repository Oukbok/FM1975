// =============================================================================
// PRESSEKONFERENZEN — Anlässe, Takt und Aufbau einer Runde
// -----------------------------------------------------------------------------
// Gegen Wiederholung (Wunsch Pascal: „nicht repetitiv und nervig“):
//  1. Nur zu Anlässen: groß (Derby, Endspiel, Saisonstart, Spitzenspiel, späte
//     K.-o.-Runde, Titel, Derby-Ergebnis, Pokal-Blamage) oder klein (Krise, Serie,
//     Abstiegsplatz, Pokal, Europapokal, Kantersieg, Klatsche).
//  2. Kleine Anlässe frühestens 14 Tage nach der letzten Runde, höchstens 5 je Saison;
//     große frühestens 5 Tage danach, höchstens 7 je Saison (Endspiel, Titel, Blamage,
//     Saisonstart immer).
//  3. Drei Fragen aus verschiedenen Themen, gewichtet nach der echten Lage.
//  4. Zuletzt benutzte Fragen (90) und Fassungen (400) werden gemieden.
//  5. Alles fest aus dem Startwert (Datum + Spiel) – Neuladen ändert nichts.
//  6. Alltag (Ausbau 12/2026): gewöhnliche Ligaspiele bekommen ab und zu eine
//     kleine Runde (Anlass `normal`, eigenes Budget: ≥ 18 Tage Abstand, ≤ 4 je
//     Saison, nur jedes zweite Spiel kommt infrage) – mit eigenen Alltagsfragen.
//  7. Fragenpool als Daten (data/pressConf/pool/*.json, ≈ 400 Fragen); hat eine
//     Frage mehr als drei Antworten, werden drei mit verschiedenen Tönen gezeigt,
//     sichere und mutige gemischt.
// =============================================================================
import { exactText, isGerman, tr } from '../../i18n';
import { pressPool } from '../../data/pressConf/pool';
import { pickReporters, reactFor } from '../../data/pressConf/media';
import type { OwnMatchInfo } from '../ownMatch';
import type { Game } from '../state';
import { isLateRound, matchFacts, pcState } from './facts';
import { forecastWeather } from '../matchWeather';
import { riskOf } from './risk';
import { pressPace, type PressFreq } from './freq';
import type { PcAnswer, PcAnswerT, PcFacts, PcOccasion, PcQuestion, PcQuestionT, PressConference, PressConfState } from './types';

/** Einstellung je Manager: Aus / Gelegentlich (Standard) / Häufig (freq.ts). */
export type PcMode = PressFreq;
const RECENT_Q = 90, RECENT_T = 400;

const days = (a: string, b: string) => (Date.parse(b.slice(0, 10) + 'T00:00:00Z') - Date.parse(a.slice(0, 10) + 'T00:00:00Z')) / 86400000;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed: string): () => number {
  let x = hash(seed) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 0x100000000; };
}

export const OCCASION_TITLE: Record<PcOccasion, string> = {
  derby: 'Vor dem Derby', finale: 'Vor dem Endspiel', pokal: 'Vor dem Pokalspiel', europa: 'Vor dem Europapokal', spitze: 'Vor dem Spitzenspiel',
  abstieg: 'Im Abstiegskampf', auftakt: 'Zum Saisonstart', krise: 'In der Krise', serie: 'Auf der Erfolgswelle', normal: 'Vor dem Spiel',
  kantersieg: 'Nach dem Kantersieg', klatsche: 'Nach der Klatsche', derbysieg: 'Nach dem Derbysieg', derbypleite: 'Nach der Derby-Niederlage',
  pokalaus: 'Nach dem Aus', pokalsieg: 'Nach dem Titelgewinn', sensation: 'Nach der Pokal-Blamage',
};

/** Titel der Runde (Alltag nach dem Spiel heißt „Nach dem Spiel“). */
export const occasionTitle = (o: PcOccasion, phase: 'pre' | 'post') => (o === 'normal' && phase === 'post' ? 'Nach dem Spiel' : OCCASION_TITLE[o]);

/** Kommt ein gewöhnliches Spiel überhaupt für eine Alltagsrunde infrage? (fest je Spiel; Gelegentlich etwa jedes zweite) */
export const everydayChance = (key: string, mode: PcMode = 'occasional') => hash(`pc-normal|${key}`) % 100 < pressPace(mode).everydayPct;

/** Anlass vor einem eigenen Spiel (oder null = keine Pressekonferenz). `key` = Spiel, für die Alltagsrunde. */
export function preOccasion(f: PcFacts, key?: string, mode: PcMode = 'occasional'): { occasion: PcOccasion; major: boolean } | null {
  if (f.final) return { occasion: 'finale', major: true };
  if (f.derby) return { occasion: 'derby', major: (f.derbyLevel ?? 0) >= 2 };
  if (f.opener) return { occasion: 'auftakt', major: true };
  if (f.comp === 'Europapokal') return { occasion: 'europa', major: !!f.ko && isLateRound(f.label ?? '') };
  if (f.comp === 'Pokal' && f.ko) return { occasion: 'pokal', major: isLateRound(f.label ?? '') };
  if (f.comp === 'Liga' && f.pos && f.oppPos && f.pos <= 4 && f.oppPos <= 4) return { occasion: 'spitze', major: f.pos <= 2 && f.oppPos <= 2 };
  if (f.winless >= 4 || f.streak <= -3) return { occasion: 'krise', major: false };
  if (f.streak >= 4) return { occasion: 'serie', major: false };
  if (f.pos && f.size && f.pos > f.size - 3 && (f.points ?? 0) > 0) return { occasion: 'abstieg', major: false };
  if (key && f.comp === 'Liga' && f.opp && everydayChance(key, mode)) return { occasion: 'normal', major: false };
  return null;
}

/** Darf jetzt eine Runde stattfinden? */
export function allowed(st: PressConfState, mode: PcMode, major: boolean, date: string, season: string, occasion?: PcOccasion): boolean {
  if (mode === 'off') return false;
  const pace = pressPace(mode);
  const gap = st.last ? days(st.last, date) : 999;
  const top = occasion === 'finale' || occasion === 'pokalsieg' || occasion === 'sensation' || occasion === 'auftakt';
  if (major && top) return true;
  const sameSeason = st.season === season;
  if (occasion === 'normal' && !major) return gap >= pace.normalGap && (sameSeason ? st.normals ?? 0 : 0) < pace.normalCap;
  if (major) return gap >= pace.majorGap && (sameSeason ? st.majors ?? 0 : 0) < pace.majorCap;
  if (gap < pace.minorGap) return false;
  return (sameSeason ? st.count ?? 0 : 0) < pace.minorCap;
}

function fill(t0: string, f: PcFacts, extra: Record<string, string | number | undefined>): string {
  // Fassung in der Spielsprache (Wörterbuch oder Texte des Datensatzes), Platzhalter bleiben gleich.
  const loc = exactText(t0);
  const t = loc ?? t0;
  const map: Record<string, string | number | undefined> = {
    gegner: f.opp, verein: f.club, stadt: f.city, gstadt: f.oppCity || f.opp, trainer: f.coach, platz: f.pos, gplatz: f.oppPos,
    wettbewerb: f.comp === 'Europapokal' ? 'Europapokal' : f.comp === 'Pokal' ? 'Pokal' : 'Liga',
    ergebnis: f.gf != null && f.ga != null ? `${f.gf}:${f.ga}` : undefined,
    spieltag: f.round, punkte: f.points, letztes: f.lastScore, hinspiel: f.firstLegScore, ...extra,
  };
  if (loc != null && !isGerman()) {
    map.wettbewerb = tr(String(map.wettbewerb));
    for (const k of ['ergebnis', 'letztes', 'hinspiel']) if (typeof map[k] === 'string') map[k] = (map[k] as string).replace(/(\d):(\d)/g, '$1-$2');
  }
  return t.replace(/\{(\w+)\}/g, (m, k) => (map[k] != null ? String(map[k]) : m));
}

function pickVariant(list: string[], key: string, recent: Set<string>, r: () => number): [string, string] {
  const fresh = list.map((t, i) => [t, `${key}#${i}`] as [string, string]).filter(([, k]) => !recent.has(k));
  const pool = fresh.length ? fresh : list.map((t, i) => [t, `${key}#${i}`] as [string, string]);
  return pool[Math.floor(r() * pool.length)];
}

/** Drei Antworten aus der Vorlage: alle, wenn es nur drei sind; sonst verschiedene Töne,
 *  mindestens eine sichere und eine mutige, frische Fassungen bevorzugt (fest aus dem Startwert). */
export function pickAnswers(list: PcAnswerT[], qid: string, recent: Set<string>, r: () => number, n = 3): number[] {
  if (list.length <= n) return list.map((_, i) => i);
  const stale = (i: number) => list[i].say.every((_, k) => recent.has(`${qid}.a${i}#${k}`));
  const order = list.map((_, i) => ({ i, k: r() + (stale(i) ? 1 : 0) })).sort((a, b) => a.k - b.k).map((x) => x.i);
  const out: number[] = [];
  const tones = new Set<string>();
  const add = (i: number) => { out.push(i); tones.add(list[i].tone); };
  const safe = order.find((i) => riskOf(list[i]) === 0);
  const bold = order.find((i) => riskOf(list[i]) > 0);
  if (safe != null) add(safe);
  if (bold != null) add(bold);
  for (const i of order) if (out.length < n && !out.includes(i) && !tones.has(list[i].tone)) add(i);
  for (const i of order) if (out.length < n && !out.includes(i)) add(i);
  return out.slice(0, n).sort((a, b) => a - b);
}

/** Je kürzer her, desto seltener: letzte zwei Runden fast nie, danach langsam wieder. */
function freshness(recent: string[], id: string): number {
  const at = recent.lastIndexOf(id);
  if (at < 0) return 1;
  const ago = recent.length - at; // 1 = zuletzt gestellt
  return ago <= 6 ? 0.02 : ago <= 15 ? 0.25 : 0.6;
}

/** Drei Fragen wählen und ausformulieren. */
export function buildQuestions(st: PressConfState, f: PcFacts, phase: 'pre' | 'post', seed: string, n = 3): PcQuestion[] {
  const r = rng(seed);
  const recentT = new Set(st.recentT);
  const pool = pressPool().filter((q) => q.phase === phase || q.phase === 'any')
    .map((q) => { const base = q.when(f); return { q, base, w: Math.pow(base, 1.5) * freshness(st.recentQ, q.id) }; })
    .filter((x) => x.w > 0);
  // Die erste Frage trifft den Anlass: aus den Fragen zur besonderen Lage (Gewicht ≥ 2,5), falls es welche gibt.
  const LEAD = 2.5;
  const chosen: PcQuestionT[] = [];
  const topics = new Set<string>();
  // Zeitgeist höchstens einmal und nicht als erste Frage
  while (chosen.length < n) {
    let cand = pool.filter((x) => !topics.has(x.q.topic) && !chosen.includes(x.q) && !(x.q.topic === 'zeitgeist' && chosen.length === 0));
    if (chosen.length === 0 && cand.some((x) => x.base >= LEAD)) cand = cand.filter((x) => x.base >= LEAD);
    if (!cand.length) break;
    const sum = cand.reduce((a, x) => a + x.w, 0);
    let roll = r() * sum;
    const pick = cand.find((x) => (roll -= x.w) <= 0) ?? cand[cand.length - 1];
    chosen.push(pick.q);
    topics.add(pick.q.topic);
  }
  const reps = pickReporters(seed, f, chosen.length);
  return chosen.map((q, i) => {
    const who = q.about?.(f);
    const extra = { spieler: who?.name, n: q.num?.(f) };
    const [ask, askKey] = pickVariant(q.ask, `${q.id}.q`, recentT, r);
    const answers: PcAnswer[] = pickAnswers(q.answers, q.id, recentT, r).map((ai) => {
      const a = q.answers[ai];
      const [say, key] = pickVariant(a.say, `${q.id}.a${ai}`, recentT, r);
      const react = a.react?.length ? a.react[Math.floor(r() * a.react.length)] : reactFor(a.tone, f.media, `${seed}|${q.id}|${ai}`);
      const head = a.head?.length ? a.head[Math.floor(r() * a.head.length)] : '';
      return { tone: a.tone, text: fill(say, f, extra), fx: a.fx, react: fill(react, f, extra), head: head ? fill(head, f, extra) : '', key };
    });
    return { id: q.id, text: fill(ask, f, extra), askKey, reporter: reps[i], answers, playerId: who?.id, playerName: who?.name };
  });
}

/** Pressekonferenz vor einem eigenen Spiel, falls fällig (sonst null). Merkt nichts – siehe `markHeld`. */
export function preConference(g: Game, info: OwnMatchInfo, mode: PcMode): PressConference | null {
  const st = pcState(g);
  if (st.seen.includes(info.matchId)) return null;
  const date = g.calendar.currentDate;
  const f = matchFacts(g, info, date);
  const occ = preOccasion(f, info.matchId, mode);
  if (!occ || !allowed(st, mode, occ.major, date, g.season, occ.occasion)) return null;
  const seed = `pc|${info.matchId}|${date}`;
  const questions = buildQuestions(st, f, 'pre', seed);
  if (questions.length < 2) return null;
  return {
    id: seed, phase: 'pre', occasion: occ.occasion, major: occ.major, title: occasionTitle(occ.occasion, 'pre'),
    sub: `${f.home ? f.club : f.opp} – ${f.home ? f.opp : f.club} · ${info.label}`, date, matchId: info.matchId,
    oppId: info.homeId === g.managedClubId ? info.awayId : info.homeId, homeId: info.homeId, label: info.label, media: f.media, questions,
  };
}

/** Pressekonferenz nach dem Spiel (vorgemerkt in `completeOwnMatch`), falls erlaubt. */
export function postConference(g: Game, mode: PcMode): PressConference | null {
  const st = pcState(g);
  const p = st.pendingPost;
  if (!p) return null;
  const date = g.calendar.currentDate;
  // Nur direkt nach dem Spiel (spätestens am Tag danach), sonst passt die Lage nicht mehr.
  if (days(p.date, date) > 1 || days(p.date, date) < 0) return null;
  if (!allowed(st, mode, p.major, date, g.season, p.occasion)) return null;
  // Schon vor dem Spiel geredet: danach nur bei Titel oder Blamage noch einmal.
  if (st.seen.includes(p.matchId) && p.occasion !== 'pokalsieg' && p.occasion !== 'sensation') return null;
  const info = { homeId: g.managedClubId, awayId: p.oppId, competition: p.comp, label: p.label, knockout: p.comp !== 'Liga', kind: p.comp === 'Liga' ? 'liga' : p.comp === 'Pokal' ? 'pokal' : 'euro' } as const;
  const f = matchFacts(g, info, date);
  f.home = p.homeId ? p.homeId === g.managedClubId : undefined; f.opener = false;
  f.weather = forecastWeather(p.date, p.homeId ?? g.managedClubId);
  // Nach dem Spiel ist das „letzte Spiel“ dieses Spiel selbst: Vorher-Werte nicht verwenden
  f.lastRes = undefined; f.lastScore = undefined; f.firstLeg = undefined; f.firstLegScore = undefined;
  f.gf = p.gf; f.ga = p.ga; f.out = p.out; f.won = p.won; f.underdog = p.underdog;
  // Lagebild: Ergebnis samt Elfmeterschießen (ältere Vormerkungen: aus den Toren), Verlauf, Verletzung im Spiel
  f.res = p.res ?? (p.gf > p.ga ? 'w' : p.gf < p.ga ? 'l' : p.won ? 'w' : p.out ? 'l' : 'd');
  f.flow = p.flow ?? [];
  const hurt = p.injId ? g.players[p.injId] : undefined;
  if (hurt) f.injuredNow = { id: hurt.id, name: hurt.lastName };
  // Liga: Spiele ohne Sieg vor diesem Spiel
  if (p.comp === 'Liga') f.prevWinless = f.res === 'w' ? Math.max(0, streaksBefore(g)) : Math.max(0, f.winless - 1);
  // Fragen nach dem Spiel handeln vom Spiel: nur Spieler, die heute auf dem Platz standen
  const today = (id: string | undefined) => { const m = id ? g.players[id]?.history?.matches?.slice(-1)[0] : undefined; return m && m.date === p.date && m.minutes > 0 ? m : undefined; };
  for (const k of ['scorer', 'youngster', 'newSigning', 'keeper', 'captain', 'drought'] as const) if (f[k] && !today(f[k]!.id)) f[k] = undefined;
  f.scorerScored = !!f.scorer && (today(f.scorer.id)?.goals ?? 0) > 0;
  const hero = p.heroId ? g.players[p.heroId] : undefined;
  if (hero) f.hero = { id: hero.id, name: hero.lastName, goals: heroGoals(g, p) };
  const off = p.sentOffId ? g.players[p.sentOffId] : undefined;
  if (off) f.sentOff = { id: off.id, name: off.lastName };
  const seed = `pc|post|${p.matchId}|${p.date}`;
  const questions = buildQuestions(st, f, 'post', seed);
  if (questions.length < 2) return null;
  return {
    id: seed, phase: 'post', occasion: p.occasion, major: p.major, title: occasionTitle(p.occasion, 'post'),
    sub: `${f.club} ${p.gf}:${p.ga} ${f.opp ?? ''} · ${p.label}`, date: p.date, matchId: p.matchId, oppId: p.oppId, media: f.media, questions,
    homeId: p.homeId ?? g.managedClubId, label: p.label, score: (p.homeId ?? g.managedClubId) === g.managedClubId ? `${p.gf}:${p.ga}` : `${p.ga}:${p.gf}`,
  };
}

/** Spiele ohne Sieg vor dem letzten (gewonnenen) Ligaspiel. */
function streaksBefore(g: Game): number {
  const ms = g.fixtures.filter((m) => m.status === 'finished' && m.result && (m.homeClubId === g.managedClubId || m.awayClubId === g.managedClubId))
    .sort((a, b) => a.date.localeCompare(b.date));
  let n = 0;
  for (let i = ms.length - 2; i >= 0; i--) {
    const m = ms[i], home = m.homeClubId === g.managedClubId;
    const my = home ? m.result!.homeGoals : m.result!.awayGoals, ot = home ? m.result!.awayGoals : m.result!.homeGoals;
    if (my > ot) break;
    n++;
  }
  return n;
}

function heroGoals(g: Game, p: NonNullable<PressConfState['pendingPost']>): number {
  const ms = g.players[p.heroId!]?.history?.matches ?? [];
  const last = ms[ms.length - 1];
  return last && last.date === p.date ? last.goals : 2;
}

/** Runde gehalten oder übersprungen: Takt und Verlauf fortschreiben. */
export function markHeld(g: Game, c: PressConference, usedKeys: string[]): void {
  const st = pcState(g);
  if (c.matchId && c.phase === 'pre') st.seen = [...st.seen.filter((x) => x !== c.matchId).slice(-30), c.matchId];
  if (c.phase === 'post') st.pendingPost = undefined;
  st.last = c.date;
  if (st.season !== g.season) { st.season = g.season; st.count = 0; st.majors = 0; st.normals = 0; }
  if (c.occasion === 'normal' && !c.major) st.normals = (st.normals ?? 0) + 1;
  else if (c.major) st.majors = (st.majors ?? 0) + 1;
  else st.count = (st.count ?? 0) + 1;
  st.recentQ = [...st.recentQ, ...c.questions.map((q) => q.id)].slice(-RECENT_Q);
  st.recentT = [...st.recentT, ...usedKeys].slice(-RECENT_T);
}
