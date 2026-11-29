// =============================================================================
// AUSLÄNDER-QUOTE DER KI-VEREINE (Wunsch Pascal: KI hält die Regeln der Epoche ein)
// -----------------------------------------------------------------------------
// Reine Rechnung ohne Spielstand. Regeln je Saison: data/registrationRules.ts, Zählung
// (wer ist Ausländer, Nicht-Europäer, Einheimischer): engine/registration.ts.
// • Bis 2003/04 gilt die Grenze nur für den Spielberichtsbogen. Unter Vertrag hatten
//   Vereine historisch meist ein paar mehr: KI höchstens Grenze + 1 (bis 1995/96),
//   nach Bosman (nur Nicht-Europäer zählen, drei pro Spiel) höchstens Grenze + 2.
// • 2004/05 und 2005/06: zusätzlich höchstens 5 bzw. 4 Nicht-Europäer unter Vertrag.
// • Ab 2006/07: keine Ausländergrenze, aber mindestens zwölf Einheimische unter Vertrag.
// • Andere Heimatländer (data/registrationAbroad.ts): Grenze der Meldeliste (Spanien drei
//   Nicht-EU-Spieler …) → höchstens Grenze + 1 unter Vertrag; ohne Arbeitserlaubnis
//   (England, Schottland, Niederlande, Belgien – engine/workPermit.ts) kein Kauf aus dem Ausland;
//   wer schon bei einem Verein des Landes spielt, hat sie (Wechsel im Land frei).
// Der eigene Verein ist davon unberührt (Spieler entscheidet, Hinweise/Sperren bleiben).
// =============================================================================
import type { Player } from '../types';
import { countsAsForeign, homeRules, isNational, lacksWorkPermit, matchForeignCap } from './registration';

export interface ForeignQuota {
  /** Höchstens so viele Ausländer (Zählung der Saison) unter Vertrag; null = frei. */
  foreign: number | null;
  /** Höchstens so viele Ausländer laut Vertragsgrenze (Deutschland 2004–2006: Nicht-Europäer); null = frei. */
  nonEurope: number | null;
  /** Mindestens so viele Einheimische unter Vertrag (ab 2006); null = keine Pflicht. */
  minNational: number | null;
}

/** Spielraum über der Spielberichtsgrenze (historisch üblich: ein bzw. ab Bosman zwei Spieler mehr). */
export const quotaSlack = (year: number) => (year >= 1996 ? 2 : 1);

export function quotaFor(year: number): ForeignQuota {
  const r = homeRules(year);
  const cap = matchForeignCap(year);
  const foreign = cap == null ? (r.contractForeign ?? null) : Math.min(cap + quotaSlack(year), r.listForeign != null ? r.listForeign + 1 : 99, r.contractForeign ?? 99);
  return { foreign, nonEurope: r.contractForeign ?? null, minNational: r.minNational ?? null };
}

export interface QuotaCount { foreign: number; nonEurope: number; national: number }
export function quotaCount(squad: Player[], year: number): QuotaCount {
  let foreign = 0, nonEurope = 0, national = 0;
  for (const p of squad) {
    if (isNational(p, year)) { national++; continue; }
    if (countsAsForeign(p, year)) { foreign++; nonEurope++; }
  }
  return { foreign, nonEurope, national };
}

/** Passt `p` zusätzlich in den Kader (ohne `drop`, z. B. beim Tausch), ohne die Quote zu brechen? */
export function quotaRoom(squad: Player[], p: Player, year: number, drop?: Player): boolean {
  if (isNational(p, year)) return true;
  if (lacksWorkPermit(p, year, { buyer: squad[0]?.clubId })) return false;
  const q = quotaFor(year);
  const c = quotaCount(squad.filter((x) => x.id !== p.id && x.id !== drop?.id), year);
  if (q.foreign != null && countsAsForeign(p, year) && c.foreign >= q.foreign) return false;
  if (q.nonEurope != null && countsAsForeign(p, year) && c.nonEurope >= q.nonEurope) return false;
  if (q.minNational != null && c.national < q.minNational) return false; // erst Einheimische holen
  return true;
}

/** Darf der Verein `p` abgeben, ohne unter die Pflichtzahl Einheimischer zu fallen? */
export function quotaCanLose(squad: Player[], p: Player, year: number): boolean {
  const q = quotaFor(year);
  if (q.minNational == null || !isNational(p, year)) return true;
  return quotaCount(squad, year).national > q.minNational;
}

export type QuotaExcess = 'foreign' | 'nonEurope' | 'national';
/** Was liegt über der Quote (zuerst Ausländer, dann Nicht-Europäer, dann zu wenige Einheimische)? */
export function quotaExcess(squad: Player[], year: number): QuotaExcess | null {
  const q = quotaFor(year);
  const c = quotaCount(squad, year);
  if (q.foreign != null && c.foreign > q.foreign) return 'foreign';
  if (q.nonEurope != null && c.nonEurope > q.nonEurope) return 'nonEurope';
  if (q.minNational != null && c.national < q.minNational) return 'national';
  return null;
}

/** Zählt `p` für diese Überschreitung (Kandidat für einen Verkauf)? */
export function quotaCulprit(p: Player, kind: QuotaExcess, year: number): boolean {
  return kind === 'national' ? !isNational(p, year) : countsAsForeign(p, year);
}

/** Wie viele Spieler höchstens noch zu viel sind (Ausländer bzw. Nicht-Europäer). */
export function quotaOver(squad: Player[], year: number): number {
  const q = quotaFor(year);
  const c = quotaCount(squad, year);
  return Math.max(q.foreign == null ? 0 : c.foreign - q.foreign, q.nonEurope == null ? 0 : c.nonEurope - q.nonEurope);
}

/**
 * Kader aus einer Rangliste zusammenstellen (Startkader, Übernahme der Weltspieler): in der
 * Reihenfolge von `ranked`, Ausländer/Nicht-Europäer nur bis zur Quote, Nicht-Einheimische ab 2006
 * höchstens `size` − Pflichtzahl. `rest` = übersprungen (über der Quote).
 */
export function quotaSplit<T>(ranked: T[], size: number, year: number, asPlayer: (x: T) => Player): { out: T[]; rest: T[] } {
  const q = quotaFor(year);
  const out: T[] = [];
  const rest: T[] = [];
  let foreign = 0, nonEurope = 0, other = 0;
  for (const x of ranked) {
    if (out.length >= size) break;
    const p = asPlayer(x);
    if (isNational(p, year)) { out.push(x); continue; }
    const f = countsAsForeign(p, year), ne = f;
    // Startkader/Übernahme: Erlaubnis neu prüfen (erzeugte Spieler ohne Erlaubnis werden Einheimische).
    if (lacksWorkPermit(p, year, { ignoreHeld: true }) || (f && q.foreign != null && foreign >= q.foreign) || (ne && q.nonEurope != null && nonEurope >= q.nonEurope)
      || (q.minNational != null && other >= size - q.minNational)) { rest.push(x); continue; }
    out.push(x);
    if (f) foreign++;
    if (ne) nonEurope++;
    other++;
  }
  return { out, rest };
}

/** Wie `quotaSplit`; fehlen danach Spieler, rücken Übersprungene nach (Kadergröße geht vor). */
export function quotaPick<T>(ranked: T[], size: number, year: number, asPlayer: (x: T) => Player): T[] {
  const { out, rest } = quotaSplit(ranked, size, year, asPlayer);
  return out.length < size ? [...out, ...rest.slice(0, size - out.length)] : out;
}
