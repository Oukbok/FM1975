// =============================================================================
// ERINNERUNGSSTÜCKE FÜRS VEREINSMUSEUM (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Das Gebäude „Vereinsmuseum“ gibt es im Vereinsgelände (ab 2004, data/groundsCatalog.ts).
// Neu: Seit dem Spielstart sammelt der Verein Erinnerungsstücke – Meisterball,
// Endspielball, Finaltrikot, Aufstiegsschal, Trikots der Legenden, Spielball des
// Rekordsiegs, Eintrittskarte des ersten Europapokalspiels, Ehrenplakette.
// • Jedes Stück hat einen Wert (1–5). Die Summe ist die Anziehungskraft der Sammlung.
// • Mit gebautem Museum steigern sie dessen Einnahmen (bis zum Doppelten, engine/grounds.ts
//   `museumPullOf`) und die regionale Marke (Saisonwechsel, groundsGame.ts).
// • Ohne Museum lagern sie im Archiv – das Museum startet dann gleich mit voller Vitrine.
// Ablage am Verein (`Club.memorabilia`, gehört dem Verein, nicht dem Manager).
// Einträge: am Saisonwechsel `museumSeasonEnd` (season.ts), beim Abschied einer Legende
// `addLegendShirt` (game/families.ts).
// =============================================================================
import type { Club, Player } from '../../types';
import { LEGEND_APPS, LEGEND_APPS_STAR } from '../../data/legacyRules';
import type { Game } from '../state';
import { recordBook, titlesOf, type TitleKind } from '../clubRecords';
import { awardsState } from '../seasonAwardsGame';
import { compClubName } from '../competitionView';
import { makeMessage, pushMessage } from '../../engine/messages';
import { seasonLabel } from '../../engine/calendar';
import { personOf } from '../person';

export type ExhibitKind = 'ball' | 'trikot' | 'pokal' | 'schal' | 'karte' | 'plakette' | 'wimpel';

export interface Exhibit {
  /** feste Kennung (Art|Saison|Zusatz) – verhindert Doppelte */
  id: string;
  k: ExhibitKind;
  /** Titel, Beschreibung (Vitrinenschild) */
  t: string; d: string;
  /** Saison und Datum */
  s: string; y: string;
  /** Wert 1–5 */
  v: number;
  /** Spieler (Trikot, Plakette) */
  pid?: string;
}

export interface Memorabilia { v: 1; items: Exhibit[] }

export { collectionPoints, museumPullOf, MUSEUM_PULL_MAX, MUSEUM_PULL_POINTS } from '../../engine/museumPull';

export function memorabiliaOf(club: Club | undefined): Exhibit[] { return club?.memorabilia?.items ?? []; }

function add(g: Game, club: Club, x: Exhibit, notify = true): boolean {
  const m = (club.memorabilia ??= { v: 1, items: [] });
  if (m.items.some((e) => e.id === x.id)) return false;
  m.items.push(x);
  if (notify && club.id === g.managedClubId) {
    pushMessage(personOf(g).messages, makeMessage({
      date: x.y, category: 'milestone', from: 'Vereinschronist',
      subject: `Fürs Museum: ${x.t}`,
      shortText: 'Ein neues Erinnerungsstück für die Vitrine.',
      bodyText: `${x.d}\n\n${museumBuilt(club) ? 'Es kommt gleich in die Ausstellung des Vereinsmuseums.' : 'Bis es ein Vereinsmuseum gibt, lagert es sicher im Archiv.'} Alle Stücke stehen unter Verein › Erfolge › Museum.`,
    }));
  }
  return true;
}

export const museumBuilt = (club: Club | undefined) => !!club?.grounds?.modules?.museum?.level;

const TITLE_PIECE: Partial<Record<TitleKind, [ExhibitKind, number, (s: string) => string, string]>> = {
  meister: ['ball', 5, (s) => `Meisterball ${s}`, 'Der Ball aus dem letzten Spiel der Meistersaison, mit allen Unterschriften der Mannschaft.'],
  ddr: ['ball', 5, (s) => `Meisterball ${s}`, 'Der Ball aus dem letzten Spiel der Meistersaison, mit allen Unterschriften der Mannschaft.'],
  pokal: ['ball', 3, (s) => `Endspielball Landespokal ${s}`, 'Der Spielball des gewonnenen Pokalendspiels.'],
  ec: ['trikot', 5, (s) => `Finaltrikot Meisterpokal ${s}`, 'Das verschwitzte Trikot des Kapitäns aus der Nacht des größten Triumphs.'],
  cwc: ['trikot', 4, (s) => `Finaltrikot Pokalsiegerpokal ${s}`, 'Das Trikot des Kapitäns aus dem gewonnenen Europapokal-Finale.'],
  uefa: ['trikot', 4, (s) => `Finaltrikot Europapokal ${s}`, 'Das Trikot des Kapitäns aus dem gewonnenen Europapokal-Finale.'],
  weltpokal: ['pokal', 5, (s) => `Nachbildung Transatlantik-Pokal ${s}`, 'Eine Nachbildung des Pokals, den der Verein als bestes Team der Welt gewann.'],
  klubwm: ['pokal', 5, (s) => `Nachbildung Klub-Weltturnier-Pokal ${s}`, 'Eine Nachbildung des Pokals, den der Verein als bestes Team der Welt gewann.'],
  intercup: ['pokal', 4, (s) => `Nachbildung Kontinentalsieger-Pokal ${s}`, 'Eine Nachbildung des Pokals aus dem Duell der Kontinentalsieger.'],
  super: ['wimpel', 2, (s) => `Wimpel Gipfelpokal ${s}`, 'Der Wimpel, den die Kapitäne vor dem Gipfelpokal tauschten.'],
  ligapokal: ['wimpel', 2, (s) => `Wimpel Auftaktpokal ${s}`, 'Der Wimpel aus dem gewonnenen Auftaktpokal.'],
  uefasuper: ['wimpel', 3, (s) => `Wimpel Europäischer Gipfelpokal ${s}`, 'Der Wimpel aus dem Europäischen Gipfelpokal.'],
  halle: ['wimpel', 1, (s) => `Hallenwimpel ${s}`, 'Ein Wimpel vom gewonnenen Hallenturnier.'],
  jugendA: ['wimpel', 1, (s) => `Wimpel A-Jugend-Meister ${s}`, 'Der Meisterwimpel der A-Jugend.'],
  jugendB: ['wimpel', 1, (s) => `Wimpel B-Jugend-Meister ${s}`, 'Der Meisterwimpel der B-Jugend.'],
  jugendPokal: ['wimpel', 1, (s) => `Wimpel Junioren-Pokal ${s}`, 'Der Wimpel des Junioren-Pokals.'],
};

/** Saisonwechsel (season.ts, nach dem Vereinsbuch, vor closeSeason). */
export function museumSeasonEnd(g: Game, season: string, newTier?: number, notify = true): void {
  const club = g.clubs[g.managedClubId];
  if (!club || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const day = g.calendar.currentDate;
  for (const t of titlesOf(g, club.id)) {
    if (t.season !== season) continue;
    const p = TITLE_PIECE[t.kind];
    if (p) add(g, club, { id: `${t.kind}|${season}`, k: p[0], t: p[2](season), d: p[3], s: season, y: day, v: p[1] }, notify);
  }
  const book = recordBook(g);
  const row = book?.seasons[club.id]?.find((r) => r[0] === season);
  if (row && newTier != null && newTier < row[1]) {
    add(g, club, { id: `auf|${season}`, k: 'schal', t: `Aufstiegsschal ${season}`, d: `Der Schal, den die Fans nach dem Aufstieg ${season} auf den Rasen warfen. Er hängt noch genauso zerknittert da.`, s: season, y: day, v: 2 }, notify);
  }
  // Spieler der Saison aus dem eigenen Verein.
  const aw = awardsState(g)?.seasons.find((s) => s.season === season);
  const best = aw?.best ? aw.cats[aw.best]?.[0] : undefined;
  if (best && best.c === club.id) add(g, club, { id: `sds|${season}`, k: 'plakette', t: `Ehrenplakette ${best.n}`, d: `${best.n} wurde ${season} zum Spieler der Saison gewählt. Die Plakette überließ er dem Verein.`, s: season, y: day, v: 2, pid: best.p }, notify);
  // Direkter Vergleich der Saison: Rekordsieg und erstes Europapokalspiel.
  if (book && book.h2hClub === club.id) {
    let bestWin: { opp: string; f: number; a: number } | null = null;
    let firstEuro: { opp: string; f: number; a: number; d: string } | null = null;
    const seenEuroBefore = Object.values(book.h2h).some((l) => l.some((t) => t[2] === 'E' && t[0] < season));
    for (const [opp, list] of Object.entries(book.h2h)) {
      for (const t of list) {
        if (t[0] !== season) continue;
        const [, d, comp, , f, a] = t;
        if (f - a >= 5 && (!bestWin || f - a > bestWin.f - bestWin.a)) bestWin = { opp, f, a };
        if (comp === 'E' && !seenEuroBefore && (!firstEuro || d < firstEuro.d)) firstEuro = { opp, f, a, d };
      }
    }
    if (bestWin) {
      const record = memorabiliaOf(club).filter((e) => e.id.startsWith('sieg|')).every((e) => e.v < 99 && (Number(e.id.split('|')[2]) || 0) < bestWin!.f - bestWin!.a);
      if (record) {
        const opp = compClubName(g, bestWin.opp, season);
        add(g, club, { id: `sieg|${season}|${bestWin.f - bestWin.a}`, k: 'ball', t: `Spielball vom ${bestWin.f}:${bestWin.a} gegen ${opp}`, d: `Der höchste Sieg der Vereinsgeschichte seit Spielbeginn: ${bestWin.f}:${bestWin.a} gegen ${opp} (${season}).`, s: season, y: day, v: 2 }, notify);
      }
    }
    if (firstEuro) {
      const opp = compClubName(g, firstEuro.opp, season);
      add(g, club, { id: `euro1|${season}`, k: 'karte', t: 'Eintrittskarte erstes Europapokalspiel', d: `Die Eintrittskarte vom ersten Europapokalspiel des Vereins gegen ${opp} (${firstEuro.f}:${firstEuro.a}).`, s: season, y: day, v: 2 }, notify);
    }
  }
}

/** Abschied einer Vereinslegende (game/families.ts): ihr Trikot kommt ins Museum. */
export function addLegendShirt(g: Game, clubId: string, p: { id: string; fullName: string; shirtNumber: number }, apps: number, peak: number, date: string, season: string, notify = true): void {
  const club = g.clubs[clubId];
  if (!club) return;
  const v = peak >= 85 ? 4 : apps >= 300 ? 3 : 2;
  add(g, club, { id: `trikot|${p.id}`, k: 'trikot', t: `Trikot von ${p.fullName}${p.shirtNumber ? ` (Nr. ${p.shirtNumber})` : ''}`, d: `${apps} Pflichtspiele für ${club.name}. Das letzte Trikot seiner Laufbahn, gerahmt und signiert.`, s: season, y: date, v, pid: p.id }, notify);
}

/**
 * Ältere Spielstände: Titel und Aufstiege seit dem Spielstart nachtragen (ohne Nachrichten).
 * Idempotent über die festen Kennungen.
 */
export function migrateMemorabilia(g: Game): void {
  const club = g.clubs[g.managedClubId];
  if (!club || club.memorabilia || (g as { simAutoManage?: boolean }).simAutoManage) return;
  const rows = recordBook(g)?.seasons[club.id] ?? [];
  const startY = g.startYear ?? 1975;
  const past = rows.filter((r) => r[0] < g.season && Number(r[0].slice(0, 4)) >= startY);
  if (!past.length) return;
  club.memorabilia = { v: 1, items: [] };
  for (const r of past) {
    const next = rows.find((x) => x[0] > r[0]);
    museumSeasonEnd(g, r[0], next?.[1], false);
  }
  // Trikots der Legenden, die schon aufgehört haben (eingefrorene Profile, game/formerPlayers.ts).
  const former = Object.values((g as { former?: { p?: Record<string, Player & { retiredOn: string }> } }).former?.p ?? {});
  for (const p of former) {
    if (!p.retiredOn || p.isYouth) continue;
    const apps = (p.history?.stations ?? []).filter((s) => s.clubId === club.id).reduce((n, s) => n + (s.appearances ?? 0), 0);
    const peak = Math.max(p.overall, ...(p.development?.abilityHistory ?? []).map((h) => h.ability));
    if (apps < LEGEND_APPS && !(apps >= LEGEND_APPS_STAR && peak >= 80)) continue;
    const y = Number(p.retiredOn.slice(0, 4));
    const season = seasonLabel(Number(p.retiredOn.slice(5, 7)) >= 7 ? y : y - 1);
    addLegendShirt(g, club.id, p, apps, peak, p.retiredOn, season, false);
  }
  for (const it of club.memorabilia.items) if (!it.id.startsWith('trikot|')) it.y = `${Number(it.s.slice(0, 4)) + 1}-06-30`;
}
