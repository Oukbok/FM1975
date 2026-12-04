// =============================================================================
// ERSTE LIGEN ALLER LÄNDER – Typen (Wunsch Pascal 12/2026: „integriere alle fehlenden
// Länder mit der jeweils ersten Liga und lass diese im Hintergrund mitsimulieren“).
// -----------------------------------------------------------------------------
// Jedes Land außerhalb der europäischen Weltdaten (data/world/clubs) läuft im Modell
// der Übersee-Ligen (game/overseasLeagues.ts): nur 1. Liga, Spieltag für Spieltag, Vereine
// mit Weltspieler-Kadern. Je Land stehen hier nur Rahmendaten – Spielbetrieb, Ligagröße je
// Zeitraum, Stärke des Spitzenvereins je Epoche und die Städte der übrigen Vereine.
// Die Vereine selbst entstehen daraus fest (data/world/leagues/fill.ts): Name = Stadt +
// Farbe (verfremdet), Stärke = Landesniveau minus Rang plus eine langsame Welle.
// Länder mit Kontinentalvereinen (data/world/continents) behalten diese als Spitze.
// Quellen und Vereinfachungen: docs/research/world-leagues.md.
// =============================================================================
import type { ContinentKey } from '../continents/types';

/** Vier Stützjahre wie die Kontinentaldaten: 1975/1990/2005/2025. */
export type Anchor4 = [number, number, number, number];

export interface LeagueDef {
  /** Landeskürzel (klein; bei Ländern der Kontinentaldaten deren `cc`). Vereins-IDs `w_ct_<cc>_<key>`. */
  cc: string;
  /** Länder-/Flaggenschlüssel (data/countryFlags.ts, zugleich `WorldCountry.name`). */
  key: string;
  /**
   * Herkunft der Spielernamen (data/origins.ts). `n_<cc>` = eigene Herkunft aus der Namensliste der Nation
   * (data/worldNations.ts `NATION_NAMES`), angelegt in origins.ts dieses Ordners.
   */
  origin: string;
  /** Nationalitätskürzel (data/nationalTeams.ts), z. B. 'BOL'; fehlt = aus der Herkunft. */
  nat?: string;
  /** Zuschlag auf das Landesniveau aus der Stärke der Nationalmannschaft (reiche Ligen +, Exportländer −). */
  adj?: number;
  /** Kontinent (Gruppierung in Listen, Kontinentalpokal). */
  conf: ContinentKey | 'eu';
  /** Spielbetrieb von–bis (Gründung, Krieg, Teilung); fehlt = Kontinentaldaten bzw. immer. */
  league?: [number, number][];
  /**
   * Aufgelöster Vorgängerstaat (Länderschlüssel der Weltdaten, z. B. 'Sowjetunion'): Beim Zerfall wechseln die
   * Spieler seiner Vereine zum Verein derselben Stadt in diesem Land (game/worldYouth.ts `fallbackClub`).
   */
  prev?: string;
  /** Erste Saison (Startjahr) mit Europapokal-Startplätzen (Aufnahme in den Europaverband); nur Länder Europas. */
  euro?: number;
  /** Vereine der 1. Liga ab Saison (Startjahr), aufsteigend; ungerade Zahlen werden abgerundet. */
  size: [number, number][];
  /**
   * Stärke des Spitzenvereins 1975/1990/2005/2025 (Maßstab der Hintergrund-Welt, Europas Spitze
   * ≈ 82–86). Fehlt = Schnitt der Kontinentalvereine des Landes.
   */
  level?: Anchor4;
  /** Städte der übrigen Vereine, ungefähr nach Bedeutung; eine Stadt zweimal = zwei Vereine. Nur hinten anhängen (IDs). */
  towns: string[];
  /** Geschlossene Liga ohne Auf-/Abstieg (Franchise): jede Saison die stärksten aktiven Vereine. */
  closed?: boolean;
  /**
   * Saison im Kalenderjahr (Februar bis November) ab Jahr: [ab Jahr, ja/nein], aufsteigend; fehlt = August bis Mai.
   * Apertura/Clausura gelten vereinfacht als eine Saison.
   */
  cal?: [number, boolean][];
  /** Ligaansehen 1975/1990/2005/2025 (Rohwert wie data/leagueReputation.ts); fehlt = aus der Stärke. */
  rep?: Anchor4;
}
