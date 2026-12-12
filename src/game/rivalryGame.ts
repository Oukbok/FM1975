// =============================================================================
// RIVALITÄTEN, PUBLIKUMSLIEBLINGE & FANSZENE IM SPIELABLAUF (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Rechnung in engine/rivalry.ts (Hitze, Abkühlen) und engine/fanScene.ts
// (Gruppen je Epoche). Hier: was im Spiel passiert, schreibt Geschichte.
//   • täglich `fansDaily`: Finals/Pokal-Aus, hohe Ergebnisse, Abgänge und
//     Zugänge von Publikumslieblingen → Rivalitäten + Stimmung + Nachricht
//   • monatlich `fansMonthly` (aus environmentGame): Fanszene, Ereignisse
//   • Saisonwechsel `fansSeasonChange`: Titel-/Aufstiegsrennen, Abkühlen,
//     Szene wandelt sich mit der Epoche (neue Gruppen, Auflösungen)
// Alles nur für den eigenen Verein; gespeichert in optionalen Feldern von
// `g.environment` (alte Spielstände: werden beim ersten Aufruf angelegt).
// =============================================================================
import type { Game } from './state';
import { homeCountryOf, playerLevel } from './state';
import type { Club, Player } from '../types';
import {
  addFeudEvent, coolFeuds, feudLevel, feudWeight, FEUD_ARCH, FEUD_DERBY, FEUD_FORGET, FEUD_LEVEL_LABEL, type Feud, type FeudReason,
} from '../engine/rivalry';
import {
  FAN_GROUP_LABEL, eraWeights, groupName, initFanScene, normalise, sceneMood, stepScene, type FanGroupKind, type FanScene,
} from '../engine/fanScene';
import { personaOf } from '../engine/persona';
import { MERIT_MIN_APPS, clubMerit, meritReasons, seasonsAtClub } from '../engine/playerTraits';
import { titlesOf } from './clubRecords';
import { makeMessage, pushMessage } from '../engine/messages';
import { yearOf } from '../engine/economy';
import { priceOf, refPrice } from '../engine/seating';
import { stadiumComfort } from '../engine/stadiumStandard';
import { retiredPlayer } from './formerProfile';
import type { ClubEnvironment } from '../engine/environment';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// -----------------------------------------------------------------------------
// Publikumslieblinge
// -----------------------------------------------------------------------------
/**
 * Identifikationsfigur oder Publikumsliebling – nur mit besonderer Leistung für den Verein (Wunsch Pascal 12/2026):
 * mindestens 6 Spielzeiten am Stück und 150 Einsätze, dazu ein Verdienst: starker Notenschnitt, viele Tore,
 * 300 Einsätze (engine/playerTraits.ts `meritReasons`), Kapitän oder ein großer Titel mit dem Verein.
 * Identifikationsfigur zusätzlich 8 Spielzeiten und sehr vereinstreu.
 */
export type FavKind = 'icon' | 'fav';
export interface FavEntry { id: string; name: string; kind: FavKind }

const MAJOR_TITLES = new Set(['meister', 'ddr', 'pokal', 'ec', 'cwc', 'uefa']);

/** Verdienste eines Spielers für seinen Verein (leer = kein Liebling). */
export function favReasons(p: Player, g?: Game): string[] {
  const m = clubMerit(p);
  if (m.seasons < 6 || m.apps < MERIT_MIN_APPS) return [];
  const r = meritReasons(m);
  const club = g && p.clubId ? g.clubs[p.clubId] : undefined;
  if (club?.tactics?.captainId === p.id) r.push('Kapitän');
  if (g && p.clubId) {
    const won = titlesOf(g, p.clubId).filter((t) => MAJOR_TITLES.has(t.kind) && m.seasonList.includes(t.season)).length;
    if (won) r.push(won === 1 ? 'Titelgewinner' : `${won} Titel`);
  }
  return r;
}

export function favKindOf(p: Player, g?: Game): FavKind | null {
  if (!favReasons(p, g).length) return null;
  return seasonsAtClub(p) >= 8 && personaOf(p).loyalitaet >= 80 ? 'icon' : 'fav';
}

/** Gewicht für Stimmung und Fanszene: Identifikationsfigur 1, Publikumsliebling ½. */
export const favWeight = (k: FavKind): number => (k === 'icon' ? 1 : 0.5);

function currentFavs(g: Game, club: Club): FavEntry[] {
  const out: FavEntry[] = [];
  for (const id of club.playerIds) {
    const p = g.players[id];
    if (!p) continue;
    const k = favKindOf(p, g);
    if (k) out.push({ id, name: p.fullName ?? id, kind: k });
  }
  return out;
}

/** Stimmungsbeitrag der Lieblinge im Kader (+1,5 je Identifikationsfigur, höchstens +4,5). */
export function favMood(favs: FavEntry[] | undefined): number {
  return Math.min(4.5, (favs ?? []).reduce((a, f) => a + favWeight(f.kind) * 1.5, 0));
}

// -----------------------------------------------------------------------------
// Zustand
// -----------------------------------------------------------------------------
export interface FanState { feuds: Feud[]; scene: FanScene; favs: FavEntry[]; scan: string; ties: string[] }

function sceneFor(g: Game, club: Club, env: ClubEnvironment): FanScene {
  return initFanScene(yearOf(g.calendar.currentDate), homeCountryOf(g), club.city ?? club.name, club.name, env.fanMood, club.id);
}

/** Felder anlegen (neues Spiel, alter Spielstand, Vereinswechsel). Idempotent. */
export function ensureFanState(g: Game, env: ClubEnvironment): FanState {
  const club = g.clubs[g.managedClubId];
  env.feuds ??= [];
  env.scene ??= sceneFor(g, club, env);
  env.favs ??= club ? currentFavs(g, club) : [];
  env.fanScan ??= g.calendar.currentDate;
  env.feudTies ??= [];
  return { feuds: env.feuds, scene: env.scene, favs: env.favs, scan: env.fanScan, ties: env.feudTies };
}

// -----------------------------------------------------------------------------
// Abfragen für andere Systeme
// -----------------------------------------------------------------------------
const nameOf = (g: Game, id: string) => g.clubs[id]?.name ?? g.simClubs?.[id]?.name ?? id;

/** Hitze der Rivalität mit einem Verein (0 = keine). */
export function feudHeat(g: Game, clubId: string): number {
  return clubMgmt(g).environment?.feuds?.find((f) => f.clubId === clubId)?.heat ?? 0;
}

/** Spiel gegen diesen Gegner zählt wie ein Derby (fester Rivale oder Rivalität ≥ 40). */
export function isRivalOfMine(g: Game, oppId: string): boolean {
  return !!clubMgmt(g).environment?.rivals.includes(oppId) || feudHeat(g, oppId) >= FEUD_DERBY;
}

/** Gewicht eines Spiels gegen den Gegner für die Fan-Stimmung (fester Rivale = 1). */
export function rivalWeight(g: Game, oppId: string): number {
  return Math.max(clubMgmt(g).environment?.rivals.includes(oppId) ? 1 : 0, feudWeight(feudHeat(g, oppId)));
}

/** Erzfeinde des eigenen Vereins (Hitze ≥ 70), heißeste zuerst. */
export function archFoes(g: Game): string[] {
  return (clubMgmt(g).environment?.feuds ?? []).filter((f) => f.heat >= FEUD_ARCH).sort((a, b) => b.heat - a.heat).map((f) => f.clubId);
}

// -----------------------------------------------------------------------------
// Anlässe
// -----------------------------------------------------------------------------
function moodJolt(env: ClubEnvironment, d: number): void { env.fanMood = clamp(env.fanMood + d, 0, 100); }

function msg(g: Game, date: string, subject: string, shortText: string, bodyText: string, from = 'Fanbeauftragter'): void {
  pushMessage(personOf(g).messages, makeMessage({ date, category: 'media', from, subject, shortText, bodyText }));
}

function feud(g: Game, st: FanState, clubId: string, reason: FeudReason, date: string, text: string, scale = 1): void {
  if (!clubId || clubId === g.managedClubId) return;
  const { feud: f, levelUp } = addFeudEvent(st.feuds, clubId, { date, reason, text }, scale);
  if (levelUp) {
    const lvl = feudLevel(f.heat);
    msg(g, date, lvl === 'erzfeind' ? `${nameOf(g, clubId)} ist jetzt unser Erzfeind` : `Neue Rivalität: ${nameOf(g, clubId)}`,
      `${FEUD_LEVEL_LABEL[lvl]} – ${text}`,
      `${text}\n\n${lvl === 'erzfeind'
        ? 'Die Kurve hat ein neues Feindbild. Spiele gegen diesen Gegner zählen für die Fans doppelt, und kaum ein Spieler mit Herz für unseren Verein würde dorthin wechseln.'
        : 'Spiele gegen diesen Gegner sind für die Fans ab jetzt so wichtig wie ein Derby.'}\n\nAlle Rivalitäten: Verein › Fans › Rivalitäten.`);
  }
}

/** Finals und K.-o.-Runden im Landespokal und in den Europapokalen. */
function scanCups(g: Game, st: FanState, today: string): void {
  const me = g.managedClubId;
  const cups = [g.cup, g.euroCups?.ec, g.euroCups?.cwc, g.euroCups?.uefa];
  for (const cup of cups) {
    if (!cup?.rounds?.length) continue;
    const last = cup.rounds.length - 1;
    for (const r of cup.rounds) {
      for (const t of r.ties ?? []) {
        if (!t.played || !t.winnerClubId || (t.homeClubId !== me && t.awayClubId !== me)) continue;
        if (st.ties.includes(t.id)) continue;
        st.ties.push(t.id);
        if (st.ties.length > 60) st.ties.splice(0, st.ties.length - 60);
        const opp = t.homeClubId === me ? t.awayClubId : t.homeClubId;
        const won = t.winnerClubId === me;
        const final = r.index === last && r.ties.length === 1;
        const date = t.date <= today ? t.date : today;
        if (final) {
          feud(g, st, opp, won ? 'finaleGewonnen' : 'finaleVerloren', date,
            won ? `Finalsieg gegen ${nameOf(g, opp)} (${cup.season})` : `Im Finale ${cup.season} an ${nameOf(g, opp)} gescheitert`);
        } else if (!won && r.index >= last - 2) {
          feud(g, st, opp, 'pokalAus', date, `${r.name} ${cup.season}: Aus gegen ${nameOf(g, opp)}`);
        }
      }
    }
  }
}

/** Hohe Ergebnisse in der Liga (ab vier Toren Unterschied). */
function scanLeague(g: Game, st: FanState, from: string, today: string): void {
  const me = g.managedClubId;
  for (const m of g.fixtures) {
    if (m.status !== 'finished' || !m.result || m.date <= from || m.date > today) continue;
    if (m.homeClubId !== me && m.awayClubId !== me) continue;
    const home = m.homeClubId === me;
    const opp = home ? m.awayClubId : m.homeClubId;
    const diff = (home ? 1 : -1) * (m.result.homeGoals - m.result.awayGoals);
    const score = home ? `${m.result.homeGoals}:${m.result.awayGoals}` : `${m.result.awayGoals}:${m.result.homeGoals}`;
    if (diff <= -4) feud(g, st, opp, 'klatsche', m.date, `${score}-Niederlage gegen ${nameOf(g, opp)}`);
    else if (diff >= 4) feud(g, st, opp, 'kantersieg', m.date, `${score}-Sieg gegen ${nameOf(g, opp)}`);
  }
}

/** Abgänge von Publikumslieblingen. */
function scanDepartures(g: Game, st: FanState, env: ClubEnvironment, club: Club, today: string): void {
  const now = currentFavs(g, club);
  const ids = new Set(now.map((f) => f.id));
  for (const f of st.favs) {
    if (ids.has(f.id) || club.playerIds.includes(f.id)) continue;
    const p = g.players[f.id];
    if (p?.loan?.fromClubId === club.id) { now.push(f); continue; } // nur verliehen
    const w = favWeight(f.kind);
    const label = f.kind === 'icon' ? 'Identifikationsfigur' : 'Publikumsliebling';
    if (!p) {
      if (retiredPlayer(g, f.id)) {
        moodJolt(env, 3 * w);
        msg(g, today, `Abschied von ${f.name}`, 'Die Kurve sagt Danke.',
          `${f.name} beendet seine Karriere. Die Fans verabschieden ihre ${label} mit Spruchbändern und Sprechchören – so ein Spieler kommt nicht oft.`);
      } else {
        moodJolt(env, -4 * w);
        msg(g, today, `${f.name} geht ins Ausland`, `Die Fans verlieren eine ${label}.`,
          `${f.name} spielt künftig im Ausland. Die Anhänger hätten ihn gern behalten, aber ein Wechsel ins Ausland trifft sie weniger als einer zur Konkurrenz.`);
      }
      continue;
    }
    if (!p.clubId || !(g.clubs[p.clubId] || g.simClubs?.[p.clubId])) {
      moodJolt(env, -3 * w);
      continue;
    }
    const to = p.clubId;
    const rival = isRivalOfMine(g, to);
    moodJolt(env, -(rival ? 12 : 6) * w);
    feud(g, st, to, 'idolWechsel', today, `${f.name} wechselte zu ${nameOf(g, to)}`, (rival ? 1.2 : 0.55) * w);
    msg(g, today, rival ? `Verrat! ${f.name} wechselt zu ${nameOf(g, to)}` : `${f.name} verlässt den Verein`,
      rival ? 'Die Kurve kocht.' : 'Die Fans sind enttäuscht.',
      rival
        ? `Unsere ${label} spielt jetzt ausgerechnet beim Rivalen. In der Kurve hängt ein Banner „Judas“, Trikots mit seinem Namen werden verbrannt. Die Fan-Stimmung ist deutlich gesunken; die Rivalität mit ${nameOf(g, to)} ist heißer denn je.`
        : `Unsere ${label} wechselt zu ${nameOf(g, to)}. Viele Fans verstehen den Abschied nicht – die Stimmung leidet. Beim ersten Wiedersehen werden Pfiffe und Applaus gemischt sein.`);
  }
  st.favs.length = 0;
  st.favs.push(...now.filter((f, i, a) => a.findIndex((x) => x.id === f.id) === i));
}

/** Zugänge, die anderswo Publikumsliebling waren (der alte Verein grollt). */
function scanArrivals(g: Game, st: FanState, club: Club, from: string, today: string): void {
  for (const id of club.playerIds) {
    const p = g.players[id];
    const t = p?.history?.transfers?.[p.history.transfers.length - 1];
    if (!p || !t || t.kind || t.date <= from || t.date > today || t.toClub !== club.name) continue;
    const stns = p.history?.stations ?? [];
    let i = stns.length - 1;
    while (i >= 0 && stns[i].clubId === club.id) i--;
    if (i < 0) continue;
    const prev = stns[i].clubId;
    const m = { seasons: 0, apps: 0, goals: 0, rating: 0, seasonList: [] as string[] };
    let rs = 0;
    for (let j = i; j >= 0 && stns[j].clubId === prev; j--) { m.seasons++; m.apps += stns[j].appearances; m.goals += stns[j].goals; rs += (stns[j].averageRating || 0) * stns[j].appearances; }
    m.rating = m.apps ? rs / m.apps : 0;
    const n = m.seasons;
    // Nur echte Lieblinge des alten Vereins (Wunsch Pascal: besondere Leistung, nicht nur lange Zeit).
    if (n < 6 || !meritReasons(m).length || !(g.clubs[prev] || g.simClubs?.[prev])) continue;
    const icon = n >= 8 && personaOf(p).loyalitaet >= 70;
    feud(g, st, prev, 'idolGeholt', t.date, `${p.fullName} von ${nameOf(g, prev)} geholt`, icon ? 1 : 0.6);
  }
}

/** Täglich (day.ts): neue Anlässe seit dem letzten Lauf. */
export function fansDaily(g: Game, today: string): void {
  const club = g.clubs[g.managedClubId];
  const env = clubMgmt(g).environment;
  if (!club || !env) return;
  const st = ensureFanState(g, env);
  const from = st.scan;
  if (from >= today) return;
  scanCups(g, st, today);
  scanLeague(g, st, from, today);
  scanArrivals(g, st, club, from, today);
  scanDepartures(g, st, env, club, today);
  env.fanScan = today;
}

// -----------------------------------------------------------------------------
// Monat: Fanszene
// -----------------------------------------------------------------------------
export interface FansMonthInput { today: string; ppg: number; games: number; rivalry: number; priceRatio: number }

/** Beitrag von Lieblingen und Fanszene zum Zielwert der Stimmung (vor `monthlyEnvironment`). */
export function fansMoodBonus(g: Game): number {
  const env = clubMgmt(g).environment;
  if (!env) return 0;
  ensureFanState(g, env);
  return favMood(env.favs) + sceneMood(env.scene, env.fanMood);
}

/** Monatsschritt der Szene + seltene Ereignisse (nach `monthlyEnvironment`). */
export function fansMonthly(g: Game, inp: FansMonthInput): void {
  const club = g.clubs[g.managedClubId];
  const env = clubMgmt(g).environment;
  if (!club || !env) return;
  const st = ensureFanState(g, env);
  const year = yearOf(inp.today);
  const prevMonth = (() => { const d = new Date(`${inp.today}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 1); return d.toISOString().slice(0, 7); })();
  const incidents = (club.grounds?.log ?? []).filter((e) => e.kind === 'incident' && e.date.startsWith(prevMonth)).length;
  const comfort = stadiumComfort(club, year);
  stepScene(st.scene, {
    year, fanMood: env.fanMood, ppg: inp.games ? inp.ppg : -1, rivalry: clamp(inp.rivalry, -2, 2),
    standRatio: priceOf(club, 'steh', year) / Math.max(0.01, refPrice(club, 'steh', year)), priceRatio: inp.priceRatio,
    tradition: env.tradition, icons: st.favs.reduce((a, f) => a + favWeight(f.kind), 0),
    investor: !!(club.corporate?.investorShare || club.corporate?.owner), naming: !!club.namingRights,
    incidents, comfort: comfort ? clamp((comfort.comfort - comfort.expect) / 15, -1, 1) : 0,
  });
  sceneEvents(g, st, env, inp.today);
}

function sceneEvents(g: Game, st: FanState, env: ClubEnvironment, today: string): void {
  const month = today.slice(0, 7);
  if (st.scene.lastEvent && monthsBetween(st.scene.lastEvent, month) < 3) return;
  const ul = st.scene.groups.find((x) => x.kind === 'ultras' && x.share >= 0.1);
  const ho = st.scene.groups.find((x) => x.kind === 'hools' && x.share >= 0.08);
  const fc = st.scene.groups.find((x) => x.kind === 'fanclub');
  const year = yearOf(today);
  const roll = hash01(`${g.managedClubId}|${month}`);
  if (ul && ul.mood >= 70 && roll < 0.35) {
    moodJolt(env, 2);
    st.scene.lastEvent = month;
    msg(g, today, `Choreo der ${ul.name}`, 'Die ganze Kurve in Vereinsfarben.',
      `Beim letzten Heimspiel haben die ${ul.name} eine Choreografie über die ganze Kurve gezeigt – wochenlang vorbereitet, aus eigener Tasche bezahlt. Die Spieler sprachen danach von Gänsehaut.`);
  } else if (ul && ul.mood < 30 && roll < 0.5) {
    moodJolt(env, -2);
    st.scene.lastEvent = month;
    msg(g, today, `Stimmungsboykott der ${ul.name}`, 'Die ersten zwölf Minuten Schweigen.',
      `Die ${ul.name} schweigen zu Beginn der Heimspiele und hängen Banner auf. Sie fühlen sich vom Verein nicht mehr vertreten – zu teure Stehplätze, zu viel Kommerz, zu wenig Herz. Ein Gespräch mit dem Fanbeauftragten könnte helfen, wichtiger sind aber Taten.`);
  } else if (ho && ho.mood < 35 && year < 2008 && roll < 0.4) {
    st.scene.lastEvent = month;
    msg(g, today, 'Polizei warnt vor Hooligans', `${ho.name} sind unruhig.`,
      `Die Polizei meldet, dass die Gruppe „${ho.name}“ nach den letzten Ergebnissen Ärger sucht. Bei den nächsten Heimspielen, vor allem gegen Rivalen, steigt das Risiko von Ausschreitungen. Ordner und ein Fanprojekt (Vereinsgelände) helfen.`, 'Polizei');
  } else if (fc && (year - fc.founded) % 25 === 0 && year > fc.founded && month.endsWith('-08')) {
    moodJolt(env, 1);
    st.scene.lastEvent = month;
    msg(g, today, `${year - fc.founded} Jahre ${fc.name}`, 'Jubiläum in der Fanszene.',
      `Der Fanclub „${fc.name}“ feiert sein ${year - fc.founded}-jähriges Bestehen. Ein Besuch der Mannschaft beim Fest wäre eine schöne Geste.`);
  }
}

function monthsBetween(a: string, b: string): number {
  const [ya, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

// -----------------------------------------------------------------------------
// Saisonwechsel
// -----------------------------------------------------------------------------
/** Vor dem Saisonwechsel (Tabelle der alten Saison liegt noch vor). */
export function fansSeasonChange(g: Game, oldSeason: string, date: string): void {
  const club = g.clubs[g.managedClubId];
  const env = clubMgmt(g).environment;
  if (!club || !env) return;
  const st = ensureFanState(g, env);
  // Titel- bzw. Aufstiegsrennen: die beiden Ersten trennen höchstens drei Punkte.
  const rows = g.table.rows;
  const me = rows.findIndex((r) => r.clubId === club.id);
  if (me >= 0 && me <= 1 && rows.length > 2) {
    const other = rows[me === 0 ? 1 : 0];
    if (Math.abs(rows[0].points - rows[1].points) <= 3) {
      const tier = playerLevel(g);
      feud(g, st, other.clubId, tier <= 1 ? 'titelkampf' : 'aufstiegskampf', date,
        `${tier <= 1 ? 'Titelkampf' : 'Aufstiegsrennen'} ${oldSeason} mit ${nameOf(g, other.clubId)} (${me === 0 ? 'gewonnen' : 'verloren'})`, me === 0 ? 0.8 : 1);
    }
  }
  // Abkühlen: Saisonbeginn der alten Saison = 1.7. des ersten Jahres.
  const startYear = Number(oldSeason.slice(0, 4));
  env.feuds = coolFeuds(st.feuds, `${startYear}-07-01`);
  evolveScene(g, club, env, date);
}

/** Die Szene folgt der Epoche: Anteile wandern, neue Gruppen entstehen, alte lösen sich auf. */
function evolveScene(g: Game, club: Club, env: ClubEnvironment, date: string): void {
  const scene = env.scene!;
  const year = yearOf(date) + 1; // neue Saison
  const w = eraWeights(year, homeCountryOf(g));
  for (const k of Object.keys(w) as FanGroupKind[]) {
    const gr = scene.groups.find((x) => x.kind === k);
    if (!gr && w[k] >= 0.04) {
      const name = groupName(k, club.city ?? club.name, club.name, year, `${club.id}|${k}|${year}`);
      scene.groups.push({ kind: k, name, founded: year, share: w[k] * 0.5, mood: Math.round(env.fanMood) });
      msg(g, date, `Neue Gruppe in der Kurve: ${name}`, `${FAN_GROUP_LABEL[k]} formieren sich.`, newGroupText(k, name));
    } else if (gr) {
      gr.share = gr.share + (w[k] - gr.share) * 0.35;
    }
  }
  const gone = scene.groups.filter((x) => x.share < 0.02 && x.kind !== 'fanclub');
  for (const x of gone) {
    msg(g, date, `${x.name} löst sich auf`, `${FAN_GROUP_LABEL[x.kind]}: Zeit vorbei.`,
      x.kind === 'hools' ? `Stadionverbote, Videoüberwachung und älter gewordene Mitglieder: Von „${x.name}“ ist nichts mehr übrig. Die Kurve ist friedlicher geworden.`
        : `„${x.name}“ hat sich aufgelöst. Die Mitglieder gehen jetzt in anderen Gruppen ins Stadion.`);
  }
  scene.groups = scene.groups.filter((x) => !gone.includes(x));
  normalise(scene.groups);
}

function newGroupText(k: FanGroupKind, name: string): string {
  switch (k) {
    case 'hools': return `Eine Gruppe junger Männer nennt sich „${name}“ und sucht vor allem bei Spielen gegen Rivalen Streit. Die Polizei beobachtet sie; Ordner und Fanprojekt halten das Risiko klein.`;
    case 'ultras': return `„${name}“ heißt die neue Gruppe in der Kurve: Fahnen, Trommeln, Choreos, Gesänge über 90 Minuten. Sie wollen günstige Stehplätze und einen Verein, der seine Seele nicht verkauft.`;
    case 'familie': return `Mit „${name}“ kommen mehr Familien und Sitzplatzfans ins Stadion. Sie schätzen Sicherheit, Komfort und faire Preise.`;
    case 'online': return `„${name}“ – die Fans diskutieren jetzt auch im Netz. Siege werden dort schnell zum Hype, Niederlagen zur Krise.`;
    default: return `Ein neuer Fanclub: „${name}“.`;
  }
}

/** Rivalitäten zur Anzeige: feste Derbygegner und Rivalitäten aus der Geschichte, heißeste zuerst. */
export interface RivalView { clubId: string; name: string; derby: boolean; feud?: Feud; heat: number }
export function rivalViews(g: Game): RivalView[] {
  const env = clubMgmt(g).environment;
  if (!env) return [];
  const out = new Map<string, RivalView>();
  for (const id of env.rivals) out.set(id, { clubId: id, name: nameOf(g, id), derby: true, heat: 55 });
  for (const f of env.feuds ?? []) {
    const r = out.get(f.clubId);
    if (r) { r.feud = f; r.heat = Math.max(55, f.heat); } else out.set(f.clubId, { clubId: f.clubId, name: nameOf(g, f.clubId), derby: false, feud: f, heat: f.heat });
  }
  return [...out.values()].filter((r) => r.derby || r.heat >= FEUD_FORGET).sort((a, b) => b.heat - a.heat);
}
