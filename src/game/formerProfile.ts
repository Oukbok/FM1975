// =============================================================================
// Profil ehemaliger Spieler (Karriereende) – Auflösung einer Spieler-ID für Ehrungen,
// Bestenlisten und jeden <PlayerLink>. Reihenfolge:
//   1. aktiver Spieler (voll, Jugend, Weltspieler), auch nach einem Kennungswechsel,
//   2. eingefrorenes Profil (game/formerPlayers.ts): Stand des letzten Spielertags,
//   3. Eckdaten ohne Werte (alte Spielstände: Spieler-Archiv bzw. Angaben der Ehrungen).
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { currentPlayerId, formerState, honourIndex, type RetiredPlayer } from './formerPlayers';
import { buildWorldPlayer, worldEntryFast, worldPreviewPlayer, WP_FIELD as W } from './worldPool';

/** Eckdaten eines Spielers, von dem nur noch Name & Co. bekannt sind (keine Werte). */
export interface RetiredStub {
  id: string; name: string; nat?: string; pos?: string; born?: number; age?: number;
  /** Jahr des Karriereendes, falls bekannt (Archiv). */
  retiredYear?: number;
  /** Auslandsspieler, der nur für ein Europapokal-Duell einen vollen Kader hatte (kein Karriereende bekannt). */
  abroad?: boolean;
  /** Zuletzt bekannter Verein (ID/Name) und Jahr dieser Angabe. */
  clubId?: string; clubName?: string; seenYear?: number;
  apps?: number; goals?: number; clubs?: string[];
}

export const isRetired = (p: Player | null | undefined): p is RetiredPlayer => !!p && !!(p as Partial<RetiredPlayer>).retiredOn;

/** Aktiver Spieler unter dieser (oder der neuen) Kennung. */
export function livePlayer(g: Game, id: string): Player | undefined {
  const find = (x: string) => g.players[x] ?? g.youthPlayers?.[x] ?? (worldEntryFast(g, x) ? worldPreviewPlayer(g, x) : undefined);
  const p = find(id);
  if (p) return p;
  const cur = currentPlayerId(g, id);
  return cur !== id ? find(cur) : undefined;
}

const worldCache = new WeakMap<Game, Map<string, RetiredPlayer>>();

/** Eingefrorenes Profil (voller Spieler oder Weltspieler) nach dem Karriereende. */
export function retiredPlayer(g: Game, id: string): RetiredPlayer | undefined {
  const st = formerState(g);
  if (!st) return undefined;
  const cur = currentPlayerId(g, id);
  const full = st.p[id] ?? st.p[cur];
  if (full) return full;
  const w = st.w[id] ?? st.w[cur];
  if (!w) return undefined;
  let cache = worldCache.get(g);
  if (!cache) worldCache.set(g, (cache = new Map()));
  let p = cache.get(w[0][W.id]);
  if (!p) {
    const [tuple, year] = w;
    p = buildWorldPlayer(g, tuple) as RetiredPlayer;
    p.age = year - tuple[W.born];
    p.retiredOn = `${year}-06-30`;
    delete (p as Player & { world?: boolean }).world;
    cache.set(tuple[W.id], p);
  }
  return p;
}

/** Eckdaten ohne Werte (Spieler ist schon vor dieser Fassung aus dem Spielstand verschwunden). */
export function retiredStub(g: Game, id: string): RetiredStub | undefined {
  const a = g.archive?.find((x) => x.id === id);
  const h = honourIndex(g).get(id);
  if (!a && !h) return undefined;
  return {
    id, abroad: !a && id.startsWith('w_'), name: a?.name ?? h!.n, nat: a?.nationality ?? h?.nat, pos: a?.pos ?? h?.pos,
    born: a?.born ?? h?.born ?? (h?.age != null && h.year ? h.year - h.age : undefined),
    age: h?.age, retiredYear: a?.retired,
    clubId: a?.lastClubId ?? h?.c, clubName: h?.cn ?? a?.clubs[a.clubs.length - 1], seenYear: h?.year,
    apps: a?.apps, goals: a?.goals, clubs: a?.clubs,
  };
}

/** Profil zu einer ID: aktiv, eingefroren oder nur Eckdaten. */
export function profileOf(g: Game, id: string): { p?: Player; stub?: RetiredStub } | undefined {
  const p = livePlayer(g, id) ?? retiredPlayer(g, id);
  if (p) return { p };
  const stub = retiredStub(g, id);
  return stub ? { stub } : undefined;
}

/** Gibt es zu dieser ID etwas zu zeigen (Spielerlink klickbar)? */
export const hasProfile = (g: Game, id: string | null | undefined): boolean => !!id && !!profileOf(g, id);
