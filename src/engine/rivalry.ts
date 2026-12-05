// =============================================================================
// RIVALITÄTEN AUS DER SPIELGESCHICHTE (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Neben den festen Derbygegnern aus der Region (engine/environment.ts
// `findRivals`) entstehen Feindschaften aus dem, was im Spiel passiert:
// ein verlorenes Finale, ein Titelkampf bis zum letzten Spieltag, ein
// Publikumsliebling, der zum Gegner wechselt, eine hohe Niederlage …
// Jede Rivalität hat eine „Hitze“ (0–100). Neue Anlässe heizen sie an, mit
// jeder Saison ohne neuen Anlass kühlt sie ab. Ab 40 zählt sie wie ein Derby,
// ab 70 ist der Gegner ein Erzfeind (Spieler wechseln ungern dorthin).
// Nur für den eigenen Verein gespeichert (`ClubEnvironment.feuds`).
// =============================================================================

export type FeudReason =
  | 'finaleVerloren' | 'finaleGewonnen' | 'pokalAus' | 'titelkampf' | 'aufstiegskampf'
  | 'idolWechsel' | 'idolGeholt' | 'klatsche' | 'kantersieg' | 'derby';

/** Ein Anlass in der Geschichte einer Rivalität. */
export interface FeudEvent { date: string; reason: FeudReason; text: string; heat: number }

/** Rivalität mit einem Verein (nur eigener Verein). */
export interface Feud {
  clubId: string;
  /** Hitze 0–100. */
  heat: number;
  /** Anlass, der die Rivalität begründet hat (der erste). */
  origin: FeudReason;
  /** Beginn (ISO-Datum). */
  since: string;
  /** Höchste je erreichte Hitze. */
  peak: number;
  /** Anlässe, neueste zuletzt (höchstens {@link FEUD_EVENTS_MAX}). */
  events: FeudEvent[];
}

export const FEUD_EVENTS_MAX = 8;
/** Ab dieser Hitze zählt ein Spiel wie ein Derby. */
export const FEUD_DERBY = 40;
/** Ab dieser Hitze ist der Gegner ein Erzfeind. */
export const FEUD_ARCH = 70;
/** Unter dieser Hitze wird die Rivalität beim Saisonwechsel vergessen. */
export const FEUD_FORGET = 12;
/** Höchstzahl gespeicherter Rivalitäten. */
export const FEUD_MAX = 8;

/** Grundwert je Anlass (Hitze-Zuwachs). */
export const FEUD_HEAT: Record<FeudReason, number> = {
  finaleVerloren: 38, finaleGewonnen: 18, pokalAus: 8, titelkampf: 24, aufstiegskampf: 16,
  idolWechsel: 36, idolGeholt: 16, klatsche: 7, kantersieg: 4, derby: 3,
};

export const FEUD_REASON_LABEL: Record<FeudReason, string> = {
  finaleVerloren: 'Verlorenes Finale', finaleGewonnen: 'Gewonnenes Finale', pokalAus: 'Pokal-Aus',
  titelkampf: 'Titelkampf', aufstiegskampf: 'Aufstiegsrennen', idolWechsel: 'Idol gewechselt',
  idolGeholt: 'Idol abgeworben', klatsche: 'Hohe Niederlage', kantersieg: 'Kantersieg', derby: 'Derby',
};

export type FeudLevel = 'spannung' | 'rivalitaet' | 'erzfeind';

export function feudLevel(heat: number): FeudLevel {
  return heat >= FEUD_ARCH ? 'erzfeind' : heat >= FEUD_DERBY ? 'rivalitaet' : 'spannung';
}
export const FEUD_LEVEL_LABEL: Record<FeudLevel, string> = { spannung: 'Spannung', rivalitaet: 'Rivalität', erzfeind: 'Erzfeind' };

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Anlass eintragen: legt die Rivalität an oder heizt sie an. Je heißer sie schon ist,
 * desto weniger kommt dazu (Sättigung), damit 100 selten bleibt.
 * Rückgabe: die Rivalität und ob sie dabei eine Stufe aufgestiegen ist.
 */
export function addFeudEvent(feuds: Feud[], clubId: string, ev: Omit<FeudEvent, 'heat'>, scale = 1): { feud: Feud; levelUp: boolean } {
  let f = feuds.find((x) => x.clubId === clubId);
  if (!f) { f = { clubId, heat: 0, origin: ev.reason, since: ev.date, peak: 0, events: [] }; feuds.push(f); }
  const before = feudLevel(f.heat);
  const add = Math.round(FEUD_HEAT[ev.reason] * scale * (1 - f.heat / 140));
  f.heat = clamp(f.heat + add, 0, 100);
  f.peak = Math.max(f.peak, f.heat);
  f.events.push({ ...ev, heat: add });
  if (f.events.length > FEUD_EVENTS_MAX) f.events.splice(0, f.events.length - FEUD_EVENTS_MAX);
  if (feuds.length > FEUD_MAX) {
    feuds.sort((a, b) => b.heat - a.heat);
    feuds.length = FEUD_MAX;
  }
  return { feud: f, levelUp: f.heat >= FEUD_DERBY && feudLevel(f.heat) !== before && (before === 'spannung' || feudLevel(f.heat) === 'erzfeind') };
}

/**
 * Saisonwechsel: Rivalitäten kühlen ab. Eine Saison ohne neuen Anlass kostet ein Viertel
 * und 3 Punkte; sehr alte Feindschaften (Spitze ≥ 70) behalten einen Sockel von 20 –
 * ein großes verlorenes Finale vergessen Fans nie ganz.
 */
export function coolFeuds(feuds: Feud[], seasonStart: string): Feud[] {
  for (const f of feuds) {
    const fresh = f.events.some((e) => e.date >= seasonStart);
    if (fresh) continue;
    const floor = f.peak >= FEUD_ARCH ? 20 : 0;
    f.heat = Math.max(floor, Math.round(f.heat * 0.75 - 3));
  }
  return feuds.filter((f) => f.heat >= FEUD_FORGET || f.peak >= FEUD_ARCH);
}

/** Gewicht eines Spiels gegen diesen Gegner für die Fan-Stimmung (0 = normales Spiel, 1 = volles Derby). */
export function feudWeight(heat: number): number {
  return heat < FEUD_DERBY ? 0 : clamp(heat / FEUD_ARCH, 0.55, 1.25);
}
