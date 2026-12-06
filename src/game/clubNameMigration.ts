// =============================================================================
// VEREINSNAMEN IN LANDESSPRACHE für ältere Spielstände (Wunsch Pascal 12/2026, data/clubNames)
// -----------------------------------------------------------------------------
// Bis 12/2026 trugen Auslandsvereine den deutschen Spielnamen „Stadt + Farbe“ („Mailand Rot“).
// Beim Laden bekommen sie den Heimatnamen, den ein neues Spiel vergibt: feste Vereine (Weltdaten,
// Kontinente, Städtevereine) genau denselben, erfundene Vereine (`w_<zahl>`) den nächsten freien
// im Land. IDs bleiben. Gespeicherte Namen in Laufbahn (`history.stations.clubName`) und Wechselliste
// (`history.transfers`) werden mitgeführt. Idempotent über `clubNamesLocal`.
// =============================================================================
import type { Game } from './state';
import { ccOfCountry, freshClubName, knownClubName, looksGerman, profileFor } from '../data/clubNames/index';
import { COUNTRY_BY_CC } from '../data/world/countries';

interface Named { id: string; name: string; city: string }

/** Alter deutscher Spielname? (Farbname, Himmelsrichtung, bloße Stadt oder Stammname eines festen Vereins). */
function isOld(cc: string, c: Named): boolean {
  return looksGerman(c.name, c.city) || knownClubName(cc, c.name) !== undefined;
}

export function migrateLocalClubNames(g: Game): void {
  if (g.clubNamesLocal) return;
  const renamed = new Map<string, string>(); // alter Name → neuer Name (nur eindeutige)
  const byId = new Map<string, string>(); // ID → neuer Name
  const groups = new Map<string, Named[]>(); // Land → Vereine
  const put = (cc: string, c: Named) => { if (cc && c?.name) groups.set(cc, [...(groups.get(cc) ?? []), c]); };
  for (const c of Object.values(g.euroClubs ?? {})) put(ccOfCountry(c.country), c);
  const home = g.homeCountry ?? 'ger';
  if (COUNTRY_BY_CC[home]) {
    for (const c of Object.values(g.clubs)) put(home, c as Named);
    for (const c of Object.values(g.simClubs ?? {})) if (!c.ddr) put(home, c);
  }
  for (const [cc, list] of groups) {
    const todo = list.filter((c) => profileFor(cc, c.city) && isOld(cc, c));
    if (!todo.length) continue;
    const taken = new Set(list.filter((c) => !todo.includes(c)).map((c) => c.name));
    // Feste Vereine zuerst (gleicher Name wie im neuen Spiel), dann erfundene.
    const fixed = todo.filter((c) => !/^w_\d+$/.test(c.id) && knownClubName(cc, c.name) !== undefined);
    const rest = todo.filter((c) => !fixed.includes(c));
    for (const c of [...fixed, ...rest]) {
      const known = fixed.includes(c) ? knownClubName(cc, c.name) : undefined;
      const next = known && !taken.has(known) ? known : freshClubName(cc, c.name, c.city, taken);
      taken.add(next);
      if (next === c.name) continue;
      renamed.set(c.name, renamed.has(c.name) && renamed.get(c.name) !== next ? '' : next);
      byId.set(c.id, next);
      c.name = next;
    }
  }
  if (byId.size) {
    for (const p of [...Object.values(g.players ?? {}), ...Object.values(g.youthPlayers ?? {})]) {
      for (const st of p.history?.stations ?? []) { const n = byId.get(st.clubId); if (n) st.clubName = n; }
      for (const t of p.history?.transfers ?? []) {
        const f = renamed.get(t.fromClub), to = renamed.get(t.toClub);
        if (f) t.fromClub = f;
        if (to) t.toClub = to;
      }
    }
  }
  g.clubNamesLocal = true;
}
