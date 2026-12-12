// =============================================================================
// SAMMELALBUM (Wunsch Pascal 12/2026): je Saison eine Albumseite deines Vereins.
// -----------------------------------------------------------------------------
// • Jeder Spieler, der in der Saison zum Kader gehörte, bekommt einen Platz.
//   Eingeklebt ist das Bild erst nach dem ersten Pflichtspiel für den Verein –
//   wer nie spielte, bleibt eine Lücke.
// • Glanzbilder: Titel, Aufstieg, Spieler der Saison, Vereinsrekord (Tore einer
//   Saison), beste Platzierung der Vereinsgeschichte. Nicht erreichte bleiben leer.
// • Ziel: alle Spieler deines Vereins seit dem Spielstart.
// Ablauf: montags `albumWeekly` (day.ts) notiert Kader und Einsätze, am
// Saisonwechsel `albumSeasonEnd` (season.ts, vor closeSeason) schließt die Seite.
// Ablage je Mensch: game.humans[h].album (game/humanData.ts).
// =============================================================================
import type { Player } from '../../types';
import type { Game } from '../state';
import { humanData, humanDataPeek } from '../humanData';
import { titlesOf, recordBook, type TitleKind } from '../clubRecords';
import { awardsState } from '../seasonAwardsGame';
import { LEGEND_APPS } from '../../data/legacyRules';

/** Ein Spieler auf der Albumseite. */
export interface AlbumCard {
  /** Spieler-ID, Name, Position, Stärke (höchste der Saison), Rückennummer, Nationalität, Gesicht, Geburtsjahr */
  i: string; n: string; p: string; o: number; no: number; nt: string; f?: string; b: number;
  /** Pflichtspiele und Tore für den Verein in der Saison */
  a: number; g: number;
}

export type GlossKind = 'meister' | 'pokal' | 'europa' | 'welt' | 'super' | 'aufstieg' | 'spieler' | 'rekord' | 'platz';

/** Glanzbild (Titel, Aufstieg, Auszeichnung, Rekord). */
export interface GlossCard {
  k: GlossKind;
  /** Beschriftung, z. B. „Meister 1. Liga“ */
  t: string;
  /** Spieler (Spieler der Saison, Rekord) */
  pi?: string; pn?: string;
}

export interface AlbumPage {
  /** Verein (ID + Name zur Saison), Liga, Platz */
  c: string; cn: string; lg?: string; rk?: number; tier?: number;
  cards: AlbumCard[];
  gloss: GlossCard[];
  /** Seite abgeschlossen (Saison vorbei) */
  done?: 1;
  /** Beim Laden eines älteren Stands aus den Stationen nachgebaut (ohne Lücken) */
  r?: 1;
}

export interface AlbumState { v: 1; pages: Record<string, AlbumPage> }

const TITLE_GLOSS: Partial<Record<TitleKind, [GlossKind, string]>> = {
  meister: ['meister', 'Meisterschaft'], ddr: ['meister', 'Meisterschaft'], pokal: ['pokal', 'Landespokal'],
  ec: ['europa', 'Meisterpokal'], cwc: ['europa', 'Pokalsiegerpokal'], uefa: ['europa', 'Europapokal'],
  weltpokal: ['welt', 'Transatlantik-Pokal'], klubwm: ['welt', 'Klub-Weltturnier'], intercup: ['welt', 'Kontinentalsieger-Pokal'],
  super: ['super', 'Gipfelpokal'], ligapokal: ['super', 'Auftaktpokal'], uefasuper: ['super', 'Europäischer Gipfelpokal'],
};

export function albumOf(g: Game): AlbumState | undefined { return humanDataPeek(g)?.album; }
function ensureAlbum(g: Game): AlbumState { return (humanData(g).album ??= { v: 1, pages: {} }); }

function page(g: Game, season: string): AlbumPage {
  const al = ensureAlbum(g);
  const club = g.clubs[g.managedClubId];
  return (al.pages[season] ??= { c: club?.id ?? '', cn: club?.name ?? '', cards: [], gloss: [] });
}

function noteSquad(g: Game, pg: AlbumPage, season: string): void {
  const club = g.clubs[g.managedClubId];
  if (!club || pg.c !== club.id) return;
  const year = Number(season.slice(0, 4));
  const byId = new Map(pg.cards.map((c) => [c.i, c]));
  for (const id of club.playerIds) {
    const p: Player | undefined = g.players[id];
    if (!p || p.clubId !== club.id) continue;
    const s = p.seasonStats;
    let c = byId.get(id);
    if (!c) {
      c = { i: id, n: p.fullName, p: p.naturalPosition, o: p.overall, no: p.shirtNumber, nt: p.nationality, f: p.face, b: Number((p.dateOfBirth ?? `${year - p.age}`).slice(0, 4)), a: 0, g: 0 };
      pg.cards.push(c); byId.set(id, c);
    }
    c.n = p.fullName; c.no = p.shirtNumber || c.no; c.o = Math.max(c.o, p.overall);
    // Saisonstatistik zählt nur für den aktuellen Verein; nach einem Wechsel bleibt der letzte Stand.
    c.a = Math.max(c.a, s?.appearances ?? 0); c.g = Math.max(c.g, s?.goals ?? 0);
  }
}

/** Montags: Kader und Einsätze der laufenden Saison notieren. */
export function albumWeekly(g: Game): void {
  if (!g.managedClubId || (g as { simAutoManage?: boolean }).simAutoManage) return;
  noteSquad(g, page(g, g.season), g.season);
}

/** Saisonwechsel (vor `closeSeason`): letzte Einsätze, Glanzbilder, Seite schließen. */
export function albumSeasonEnd(g: Game, oldSeason: string, newTier?: number, live = true): void {
  if (!g.managedClubId || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const al = ensureAlbum(g);
  const pg = al.pages[oldSeason] ?? page(g, oldSeason);
  if (pg.done) return;
  if (live) noteSquad(g, pg, oldSeason);
  const clubId = pg.c || g.managedClubId;
  // Liga und Platz aus dem Vereinsbuch (game/clubRecords.ts).
  const book = recordBook(g);
  const rows = book?.seasons[clubId] ?? [];
  const row = rows.find((r) => r[0] === oldSeason);
  if (row) { pg.tier = row[1]; pg.rk = row[2]; pg.lg = book!.divs[row[4]] ?? undefined; }
  const gloss: GlossCard[] = [];
  for (const t of titlesOf(g, clubId)) {
    if (t.season !== oldSeason) continue;
    const def = TITLE_GLOSS[t.kind];
    if (def && !gloss.some((x) => x.t === def[1])) gloss.push({ k: def[0], t: def[1] });
  }
  if (newTier != null && pg.tier != null && newTier < pg.tier) gloss.push({ k: 'aufstieg', t: 'Aufstieg' });
  // Beste Platzierung der Vereinsgeschichte (seit Spielstart, ab der zweiten Seite).
  const prev = rows.filter((r) => r[0] < oldSeason);
  if (row && prev.length && prev.every((r) => r[1] > row[1] || (r[1] === row[1] && r[2] > row[2]))) gloss.push({ k: 'platz', t: `Bester Platz der Geschichte: ${row[2]}.` });
  // Spieler der Saison (Liga-Auszeichnung) aus dem eigenen Verein.
  const aw = awardsState(g)?.seasons.find((s) => s.season === oldSeason);
  const best = aw?.best ? aw.cats[aw.best]?.[0] : undefined;
  if (best && best.c === clubId) gloss.push({ k: 'spieler', t: 'Spieler der Saison', pi: best.p, pn: best.n });
  // Vereinsrekord: meiste Saisontore eines Spielers auf allen bisherigen Seiten.
  const top = [...pg.cards].sort((a, b) => b.g - a.g)[0];
  if (top && top.g >= 10) {
    const before = Object.entries(al.pages).filter(([s]) => s < oldSeason).flatMap(([, x]) => x.cards.map((c) => c.g));
    if (before.length && top.g > Math.max(...before)) gloss.push({ k: 'rekord', t: `Vereinsrekord: ${top.g} Saisontore`, pi: top.i, pn: top.n });
  }
  pg.gloss = gloss;
  pg.done = 1;
}

/** Feste Glanzbild-Plätze einer Seite: erreichte und mögliche (leer). */
export function glossSlots(pg: AlbumPage): { k: GlossKind; t: string; got?: GlossCard }[] {
  const want: [GlossKind, string][] = [['meister', 'Meisterschaft'], ['pokal', 'Landespokal']];
  if ((pg.tier ?? 1) > 1) want.push(['aufstieg', 'Aufstieg']);
  want.push(['spieler', 'Spieler der Saison']);
  const out: { k: GlossKind; t: string; got?: GlossCard }[] = want.map(([k, t]) => ({ k, t, got: pg.gloss.find((x) => x.k === k) }));
  for (const x of pg.gloss) if (!out.some((o) => o.got === x)) out.push({ k: x.k, t: x.t, got: x });
  return out;
}

export interface AlbumStats {
  /** eingeklebte / mögliche Bilder (alle Seiten) */
  got: number; all: number;
  /** verschiedene Spieler eingeklebt / im Kader gewesen */
  players: number; playersAll: number;
  gloss: number;
  /** Pflichtspiele je Spieler über alle Seiten (für den Legenden-Rahmen) */
  apps: Map<string, number>;
}

export function albumStats(g: Game): AlbumStats {
  const pages = Object.values(albumOf(g)?.pages ?? {});
  const apps = new Map<string, number>();
  const seen = new Set<string>();
  let got = 0, all = 0, gloss = 0;
  for (const pg of pages) {
    for (const c of pg.cards) {
      all++; seen.add(c.i);
      if (c.a > 0) { got++; apps.set(c.i, (apps.get(c.i) ?? 0) + c.a); }
    }
    gloss += pg.gloss.length;
  }
  return { got, all, players: apps.size, playersAll: seen.size, gloss, apps };
}

export const isLegendCard = (st: AlbumStats, id: string) => (st.apps.get(id) ?? 0) >= LEGEND_APPS;

/**
 * Ältere Spielstände (Laden, game/loadMigrations.ts): vergangene Seiten aus den Stationen
 * der Spieler (aktive + eingefrorene ehemalige) und dem Vereinsbuch nachbauen. Lücken
 * (Kader ohne Einsatz) kennt das Nachbauen nicht. Idempotent: nur ohne Album.
 */
export function migrateAlbum(g: Game): void {
  if (albumOf(g) || !g.managedClubId || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const clubId = g.managedClubId;
  const rows = recordBook(g)?.seasons[clubId] ?? [];
  // Nur Saisons seit dem Spielstart (das Vereinsbuch reicht historisch weiter zurück).
  const startY = g.startYear ?? 1975;
  const past = new Set(rows.map((r) => r[0]).filter((s) => s < g.season && Number(s.slice(0, 4)) >= startY));
  if (!past.size) return;
  const al = ensureAlbum(g);
  const club = g.clubs[clubId];
  const former = Object.values((g as { former?: { p?: Record<string, Player> } }).former?.p ?? {});
  for (const p of [...Object.values(g.players), ...former]) {
    for (const st of p.history?.stations ?? []) {
      if (st.clubId !== clubId || !past.has(st.season) || !(st.appearances > 0)) continue;
      const pg = (al.pages[st.season] ??= { c: clubId, cn: st.clubName || club?.name || '', cards: [], gloss: [], r: 1 });
      if (pg.cards.some((c) => c.i === p.id)) continue;
      const y = Number(st.season.slice(0, 4));
      const snap = (p.development?.abilityHistory ?? []).filter((h) => h.date.slice(0, 4) <= String(y + 1)).pop();
      pg.cards.push({ i: p.id, n: p.fullName, p: p.naturalPosition, o: snap?.ability ?? p.overall, no: 0, nt: p.nationality, f: p.face,
        b: Number((p.dateOfBirth ?? '1950').slice(0, 4)), a: st.appearances, g: st.goals ?? 0 });
    }
  }
  // Glanzbilder und Liga je Seite wie am Saisonende; Aufstieg aus der Ebene der Folgesaison.
  const seasons = [...past].sort();
  for (const s of seasons) {
    al.pages[s] ??= { c: clubId, cn: club?.name ?? '', cards: [], gloss: [], r: 1 };
    const next = rows.find((r) => r[0] > s);
    albumSeasonEnd(g, s, next?.[1], false);
  }
  // Laufende Saison gleich anlegen (sonst erst am nächsten Montag).
  noteSquad(g, page(g, g.season), g.season);
}
