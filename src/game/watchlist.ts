// =============================================================================
// Beobachtungslisten (Wunsch Pascal: eigene Listen statt automatischer Vorschläge;
// Spieler zwischen den Listen verschieben). Angezeigt unter Transfermarkt ›
// Beobachtung, je Liste ein Reiter. Es gibt immer die Standardliste „Beobachtet“
// (ID `std`, nicht löschbar); weitere legt der Spieler selbst an, benennt sie um
// oder löscht sie. Ein Spieler steht in höchstens einer Liste.
//
// Spielstand: optionales `game.watchLists` (fehlt = nur die leere Standardliste).
// Nur IDs (volle Spieler und Weltspieler `wp…`), höchstens WATCH_MAX je Liste und
// WATCH_LISTS_MAX Listen. Ältere Stände mit `game.watchlist` (eine Liste von IDs)
// werden beim Laden verlustfrei zur Standardliste (`migrateWatchLists`); bis dahin
// liest `watchLists` das alte Feld mit. Keine Wirkung auf den Spielablauf.
// Reihenfolge je Liste: älteste zuerst gespeichert, angezeigt neueste zuerst.
// =============================================================================
import type { Game } from './state';
import { personOf } from './person';
import { tr } from '../i18n';

export interface WatchList { id: string; name: string; ids: string[] }

/** Höchstzahl je Liste, damit der Spielstand nicht wächst. */
export const WATCH_MAX = 60;
/** Höchstzahl der Listen (inkl. Standardliste). */
export const WATCH_LISTS_MAX = 10;
/** Längster Listenname. */
export const WATCH_NAME_MAX = 24;
export const DEFAULT_LIST_ID = 'std';
export const DEFAULT_LIST_NAME = 'Beobachtet';
/** Anzeigename einer Liste: die unveränderte Standardliste in der Spielsprache, eigene Namen wie eingegeben. */
export const listLabel = (name: string): string => (name === DEFAULT_LIST_NAME ? tr(name) : name);

/** Listen zum Lesen (ändert den Spielstand nicht; liest auch das alte Feld). */
export function watchLists(g: Game): readonly WatchList[] {
  if (personOf(g).watchLists?.length) return personOf(g).watchLists;
  return [{ id: DEFAULT_LIST_ID, name: DEFAULT_LIST_NAME, ids: [...(personOf(g).watchlist ?? [])] }];
}

/** Listen zum Ändern: legt das Feld an und übernimmt das alte `watchlist`. */
function lists(g: Game): WatchList[] {
  if (!personOf(g).watchLists?.length) {
    personOf(g).watchLists = [{ id: DEFAULT_LIST_ID, name: DEFAULT_LIST_NAME, ids: [...(personOf(g).watchlist ?? [])].slice(-WATCH_MAX) }];
    delete personOf(g).watchlist;
  }
  return personOf(g).watchLists;
}

/** Ladeschritt (game/loadMigrations.ts): altes Feld → Standardliste, idempotent. */
export function migrateWatchLists(g: Game): void {
  if (personOf(g).watchlist && !personOf(g).watchLists?.length) lists(g);
  else if (personOf(g).watchlist) delete personOf(g).watchlist;
  if (personOf(g).watchLists && !personOf(g).watchLists.some((l) => l.id === DEFAULT_LIST_ID)) {
    personOf(g).watchLists.unshift({ id: DEFAULT_LIST_ID, name: DEFAULT_LIST_NAME, ids: [] });
  }
}

export function listById(g: Game, listId: string): WatchList | undefined {
  return watchLists(g).find((l) => l.id === listId);
}

/** Liste, in der der Spieler steht. */
export function listOf(g: Game, playerId: string): WatchList | undefined {
  return watchLists(g).find((l) => l.ids.includes(playerId));
}

export function isWatched(g: Game, id: string): boolean {
  return !!listOf(g, id);
}

/** IDs einer Liste ohne eigene Spieler (neueste zuerst). */
export function watchIds(g: Game, listId: string = DEFAULT_LIST_ID): string[] {
  const l = listById(g, listId);
  return [...(l?.ids ?? [])].reverse().filter((id) => g.players[id]?.clubId !== g.managedClubId);
}

/** Spieler in eine Liste setzen bzw. dorthin verschieben (aus jeder anderen heraus).
 *  Rückgabe: Fehlertext oder null. Spieler, die schon in der Zielliste stehen, bleiben, wo sie sind. */
export function moveToList(g: Game, ids: string[], listId: string = DEFAULT_LIST_ID): string | null {
  const ls = lists(g);
  const to = ls.find((l) => l.id === listId);
  if (!to) return 'Diese Liste gibt es nicht mehr.';
  const add = [...new Set(ids)].filter((id) => !to.ids.includes(id));
  if (!add.length) return null;
  if (to.ids.length + add.length > WATCH_MAX) {
    const free = WATCH_MAX - to.ids.length;
    return free > 0 ? `In „${to.name}“ ist nur noch Platz für ${free} Spieler (höchstens ${WATCH_MAX}).` : `„${to.name}“ ist voll (höchstens ${WATCH_MAX} Spieler).`;
  }
  for (const l of ls) if (l !== to) l.ids = l.ids.filter((id) => !add.includes(id));
  to.ids.push(...add);
  return null;
}

/** Beobachtung beenden (aus jeder Liste). */
export function unwatch(g: Game, ids: string[]): void {
  if (!ids.some((id) => isWatched(g, id))) return;
  for (const l of lists(g)) l.ids = l.ids.filter((id) => !ids.includes(id));
}

/** In die Standardliste bzw. heraus. Rückgabe: jetzt beobachtet? (Volle Liste → bleibt draußen.) */
export function toggleWatch(g: Game, id: string): boolean {
  if (isWatched(g, id)) { unwatch(g, [id]); return false; }
  return moveToList(g, [id], DEFAULT_LIST_ID) === null;
}

/** Name prüfen/säubern: Text oder Fehler. */
function cleanName(g: Game, raw: string, self?: string): { name: string } | { err: string } {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, WATCH_NAME_MAX);
  if (!name) return { err: 'Gib der Liste einen Namen.' };
  if (watchLists(g).some((l) => l.id !== self && l.name.toLowerCase() === name.toLowerCase())) return { err: `Eine Liste „${name}“ gibt es schon.` };
  return { name };
}

/** Neue Liste anlegen. Rückgabe: die Liste oder ein Fehlertext. */
export function createList(g: Game, raw: string): WatchList | string {
  const ls = lists(g);
  if (ls.length >= WATCH_LISTS_MAX) return `Höchstens ${WATCH_LISTS_MAX} Listen.`;
  const c = cleanName(g, raw);
  if ('err' in c) return c.err;
  const n = ls.reduce((m, l) => Math.max(m, Number(l.id.slice(1)) || 0), 0) + 1;
  const l: WatchList = { id: `w${n}`, name: c.name, ids: [] };
  ls.push(l);
  return l;
}

/** Liste umbenennen (auch die Standardliste). Rückgabe: Fehlertext oder null. */
export function renameList(g: Game, listId: string, raw: string): string | null {
  const l = lists(g).find((x) => x.id === listId);
  if (!l) return 'Diese Liste gibt es nicht mehr.';
  const c = cleanName(g, raw, listId);
  if ('err' in c) return c.err;
  l.name = c.name;
  return null;
}

/** Liste löschen (nicht die Standardliste); ihre Spieler werden nicht mehr beobachtet. */
export function deleteList(g: Game, listId: string): string | null {
  if (listId === DEFAULT_LIST_ID) return 'Die Standardliste lässt sich nicht löschen.';
  const ls = lists(g);
  const i = ls.findIndex((l) => l.id === listId);
  if (i < 0) return 'Diese Liste gibt es nicht mehr.';
  ls.splice(i, 1);
  return null;
}
