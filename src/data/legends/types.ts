// =============================================================================
// Starspieler der Fußballgeschichte – Datenformat (Datensatz-Feld `legendsV2`)
// -----------------------------------------------------------------------------
// Jeder Eintrag beschreibt einen Spieler mit verfremdetem Namen, echtem
// Geburtsdatum, Land, Position, Spielertyp, Potenzial und seinen VERDECKTEN
// Werten. Das Spiel lässt ihn im passenden Jahr als Jugendspieler auftauchen
// (bzw. 1975 schon im Kader); danach entwickelt er sich über die normalen
// Systeme. Nichts davon erscheint als Zahl oder Markierung in der Oberfläche.
// Logik: game/legendsGame.ts, Erzeugung game/legendFactory.ts.
// =============================================================================
import type { AttributeKey, Position } from '../../types';

/** Spielertyp: hebt die typischen Attribute an (Profil des Spielers). */
export type LegendType =
  | 'libero' | 'vorstopper' | 'aussen' | 'abraeumer' | 'regisseur' | 'antreiber'
  | 'dribbler' | 'torjaeger' | 'wandspieler' | 'sprinter' | 'kuenstler' | 'reflex' | 'mitspielend';

export const LEGEND_TYPES: { id: LegendType; label: string; attrs: AttributeKey[] }[] = [
  { id: 'libero', label: 'Libero / Abwehrstratege', attrs: ['passing', 'vision', 'composure', 'positioning', 'ballControl', 'decisions'] },
  { id: 'vorstopper', label: 'Abwehrchef / Manndecker', attrs: ['tackling', 'marking', 'heading', 'strength', 'positioning', 'interceptions'] },
  { id: 'aussen', label: 'Offensiver Außenverteidiger', attrs: ['crossing', 'stamina', 'speed', 'acceleration', 'tackling', 'workRate'] },
  { id: 'abraeumer', label: 'Abräumer', attrs: ['tackling', 'interceptions', 'workRate', 'stamina', 'positioning', 'aggression'] },
  { id: 'regisseur', label: 'Regisseur', attrs: ['passing', 'longPassing', 'vision', 'technique', 'ballControl', 'composure'] },
  { id: 'antreiber', label: 'Antreiber (Box-to-Box)', attrs: ['stamina', 'workRate', 'passing', 'shotPower', 'tackling', 'leadership'] },
  { id: 'dribbler', label: 'Dribbler / Flügelspieler', attrs: ['dribbling', 'agility', 'acceleration', 'flair', 'ballControl', 'balance'] },
  { id: 'torjaeger', label: 'Torjäger', attrs: ['shooting', 'positioning', 'composure', 'firstTouch', 'acceleration', 'decisions'] },
  { id: 'wandspieler', label: 'Wandspieler / Kopfballstürmer', attrs: ['heading', 'strength', 'jumping', 'shooting', 'balance', 'firstTouch'] },
  { id: 'sprinter', label: 'Schneller Stürmer', attrs: ['speed', 'acceleration', 'shooting', 'dribbling', 'agility', 'shotPower'] },
  { id: 'kuenstler', label: 'Ballkünstler / Allrounder', attrs: ['technique', 'dribbling', 'vision', 'flair', 'shooting', 'passing'] },
  { id: 'reflex', label: 'Torwart (Reflexe)', attrs: ['reflexes', 'handling', 'oneOnOnes', 'agility', 'concentration', 'communication'] },
  { id: 'mitspielend', label: 'Torwart (mitspielend)', attrs: ['reflexes', 'kicking', 'oneOnOnes', 'passing', 'aerialReach', 'composure'] },
];

/**
 * Werte je 0–100 (Feldname `hidden` bleibt fürs Datensatz-Format): Charakter – Konstanz, Nervenstärke,
 * Professionalität, Ehrgeiz, Anpassungsfähigkeit – ist im Spiel sichtbar (game/characterView.ts);
 * verdeckt bleiben Verletzungsanfälligkeit (hoch = anfälliger) und Entwicklungstempo.
 */
export interface LegendHidden {
  /** Konstanz: wie gleichmäßig er von Spiel zu Spiel spielt. */
  consistency: number;
  /** Nervenstärke in großen Spielen. */
  nerves: number;
  /** Verletzungsanfälligkeit (hoch = anfällig). */
  injury: number;
  /** Entwicklungstempo (Lerngeschwindigkeit). */
  tempo: number;
  /** Professionalität (Trainingsfleiß). */
  professionalism: number;
  /** Ehrgeiz. */
  ambition: number;
  /** Anpassungsfähigkeit. */
  adaptability: number;
}

/** Persönlichkeit (engine/persona.ts), 0–100; Ehrgeiz kommt aus `hidden.ambition`. */
export interface LegendPersona {
  loyalitaet: number;
  geld: number;
  heimat: number;
  abenteuer: number;
  rampenlicht: number;
  familie: number;
}

export interface LegendDef {
  /** Eindeutige Kennung (Kleinbuchstaben, Ziffern, _ und -). */
  id: string;
  firstName: string;
  lastName: string;
  /** Geburtsdatum JJJJ-MM-TT. */
  birth: string;
  /** Land (Nationalitätskürzel, z. B. GER, BRA; „DDR“ = bis 1990 in der DDR). */
  country: string;
  /** Gesichtstyp (optional, sonst nach Land). */
  face?: string;
  pos: Position;
  /** Weitere Positionen. */
  pos2?: Position[];
  foot: 'right' | 'left' | 'both';
  type: LegendType;
  /** Höchstpotenzial (Datensatz-Skala, 50–99); liegt innerhalb der Spanne der Sterne (`STAR_POT`). */
  potential: number;
  /**
   * Sternebewertung des Starspielers (Wunsch Pascal 11/2026): 1–5 in halben Schritten, legt das
   * Potenzial zum Karrierestart fest (Spanne `STAR_POT`, 5 = Jahrhunderttalent). Fehlt = aus dem
   * Potenzial abgeleitet (`starsOf`). Nur im Editor sichtbar, im Spiel nie.
   */
  stars?: number;
  /** Körpergröße in cm (optional). */
  height?: number;
  /** Jugendverein (Vereins-ID des Datensatzes). Leer = zufällig im Land, gewichtet nach Jugendarbeit. */
  club?: string;
  /**
   * Erscheinungsjahr (Wunsch Pascal, Editor): taucht am 1. Juli dieses Jahres auf – unter 18
   * als Jugendspieler, sonst als Profi. Leer = nach Alter und Land wie gewohnt.
   */
  spawnYear?: number;
  /**
   * Bedingungen für den vorgegebenen Verein (`club`): nur, wenn er sie im Erscheinungsjahr
   * erfüllt; sonst `fallback` 'random' = zufälliger Verein (Standard), 'wait' = ein Jahr warten
   * (höchstens bis 23, dann zufällig).
   */
  clubIf?: { minRep?: number; maxRep?: number; tier1?: boolean; fallback?: 'random' | 'wait' };
  /** Darf auch beim Verein des Spielers erscheinen (Standard: nein). */
  ownOk?: boolean;
  /**
   * Jahrhunderttalent (Wunsch Pascal: nur 1–2 je Jahrzehnt, deutlich über 90). Fehlt = ab
   * Potenzial 98 (`isCentury`).
   */
  century?: boolean;
  /** Nur zufällige Starspieler (game/starGen.ts): Potenzial bereits auf der Spielskala. */
  gamePot?: number;
  /** Frühreife −1 (Spätentwickler) … +1 (früh fertig). */
  maturity: number;
  /** Langlebigkeit −1 (früher Abbau) … +1 (spielt lange auf hohem Niveau). */
  longevity: number;
  hidden: LegendHidden;
  persona?: LegendPersona;
}

/** Kompakte Schreibweise für die eingebaute Liste. */
export function L(
  id: string, firstName: string, lastName: string, birth: string, country: string,
  pos: Position, pos2: Position[], foot: 'R' | 'L' | 'B', type: LegendType, potential: number, height: number,
  curve: [number, number], h: [number, number, number, number, number, number, number],
  pe: [number, number, number, number, number, number], face?: string,
): LegendDef {
  const d: LegendDef = {
    id, firstName, lastName, birth, country, pos, foot: foot === 'L' ? 'left' : foot === 'B' ? 'both' : 'right', type, potential, height,
    maturity: curve[0], longevity: curve[1],
    hidden: { consistency: h[0], nerves: h[1], injury: h[2], tempo: h[3], professionalism: h[4], ambition: h[5], adaptability: h[6] },
    persona: { loyalitaet: pe[0], geld: pe[1], heimat: pe[2], abenteuer: pe[3], rampenlicht: pe[4], familie: pe[5] },
  };
  if (pos2.length) d.pos2 = pos2;
  if (face) d.face = face;
  return d;
}

/** Jahrhunderttalent? (eigenes Feld, 5 Sterne oder – ohne Sterne – Potenzial ab 98) */
export const isCentury = (d: LegendDef): boolean => d.century ?? (d.stars != null ? d.stars >= 5 : d.potential >= 98);

/**
 * Sterne → Potenzial-Spanne auf der Spielskala (Wunsch Pascal: Sterne legen das Potenzial zum
 * Karrierestart fest; Jahrhunderttalente 5 Sterne, Spitze um 95). Werte der Spielskala wie
 * engine/talent.ts `legendPotential` (normale Talente höchstens ~85, Weltklasse 88–92).
 */
export const STAR_POT: Record<string, [number, number]> = {
  '1': [75, 77], '1.5': [78, 79], '2': [80, 81], '2.5': [82, 83], '3': [84, 85], '3.5': [86, 87], '4': [88, 90], '4.5': [91, 94], '5': [93, 97],
};
export const STAR_STEPS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
/** Sterne auf halbe Schritte 1–5 runden. */
export const clampLegendStars = (s: number): number => Math.max(1, Math.min(5, Math.round((Number.isFinite(s) ? s : 3) * 2) / 2));
/** Spanne der Spielskala zu einer Sternezahl. */
export const starPotRange = (s: number): [number, number] => STAR_POT[String(clampLegendStars(s))];
/** Datensatz-Skala → Spielskala (wie engine/talent.ts `legendPotential`). */
export const dataToGamePot = (p: number): number => (p <= 88 ? p : Math.round(88 + (p - 88) * 0.6));
/** Spielskala → Datensatz-Skala (Umkehrung, gerundet). */
export const gameToDataPot = (p: number): number => (p <= 88 ? p : Math.min(99, Math.round(88 + (p - 88) / 0.6)));

/** Sterne eines Eintrags: eigenes Feld oder aus dem Potenzial abgeleitet. */
export function starsOf(d: LegendDef): number {
  if (d.stars != null) return clampLegendStars(d.stars);
  if (d.century ?? (d.gamePot == null && d.potential >= 98)) return 5;
  const g = d.gamePot ?? dataToGamePot(d.potential);
  return g >= 91 ? 4.5 : g >= 88 ? 4 : g >= 86 ? 3.5 : g >= 84 ? 3 : g >= 82 ? 2.5 : g >= 80 ? 2 : g >= 78 ? 1.5 : 1;
}

/**
 * Potenzial auf der Spielskala: aus dem Feld `potential` (Jahrhunderttalente +1), begrenzt auf
 * die Spanne der Sterne. So bleiben die abgestimmten Werte der Liste erhalten, und eine geänderte
 * Sternezahl im Editor wirkt sofort.
 */
export function legendGamePot(d: LegendDef): number {
  const raw = d.gamePot ?? dataToGamePot(d.potential) + (isCentury(d) ? 1 : 0);
  if (d.stars == null) return raw;
  const [lo, hi] = starPotRange(d.stars);
  return Math.max(lo, Math.min(hi, raw));
}

/** Potenzial (Datensatz-Skala) in die Spanne der Sterne schieben (Editor, Import). */
export function fitPotentialToStars(d: LegendDef): void {
  if (d.stars == null) return;
  d.stars = clampLegendStars(d.stars);
  const [lo, hi] = starPotRange(d.stars);
  const g = Number.isFinite(d.potential) ? dataToGamePot(d.potential) + (isCentury(d) ? 1 : 0) : NaN;
  if (g >= lo && g <= hi) return;
  const t = Math.max(lo, Math.min(hi, Number.isFinite(g) ? g : Math.round((lo + hi) / 2)));
  d.potential = gameToDataPot(t - (isCentury(d) ? 1 : 0));
}

/** Gesichtstyp nach Land (Vorgabe, wenn `face` fehlt). */
export const COUNTRY_FACE: Record<string, string> = {
  GER: 'mitteleuropa', DDR: 'mitteleuropa', NED: 'mitteleuropa', FRA: 'mitteleuropa', ENG: 'mitteleuropa', SCO: 'mitteleuropa',
  BEL: 'mitteleuropa', ITA: 'suedeuropa', ESP: 'suedeuropa', POR: 'suedeuropa', BRA: 'lateinamerika', ARG: 'lateinamerika',
  URU: 'lateinamerika', DEN: 'nordeuropa', SWE: 'nordeuropa', NOR: 'nordeuropa', POL: 'osteuropa', UKR: 'osteuropa',
  CZE: 'osteuropa', BUL: 'balkan', CRO: 'balkan', LBR: 'westafrika', CMR: 'westafrika', CIV: 'westafrika', EGY: 'nordafrika',
  NIR: 'mitteleuropa', IRL: 'mitteleuropa', ROU: 'balkan', YUG: 'balkan', HUN: 'osteuropa', RUS: 'osteuropa', GHA: 'westafrika',
  CHI: 'lateinamerika', PER: 'lateinamerika', COL: 'lateinamerika', MEX: 'lateinamerika', JPN: 'ostasien', KOR: 'ostasien',
  SRB: 'balkan', AUT: 'mitteleuropa', SUI: 'mitteleuropa', TUR: 'tuerkei', GRE: 'suedeuropa', NGA: 'westafrika', MAR: 'nordafrika', USA: 'mitteleuropa',
  ALG: 'nordafrika', TUN: 'nordafrika', SEN: 'westafrika', MLI: 'westafrika', GAB: 'westafrika', TOG: 'westafrika', COD: 'westafrika',
  RSA: 'westafrika', ZAM: 'westafrika', PAR: 'lateinamerika', ECU: 'lateinamerika', CRC: 'lateinamerika', AUS: 'mitteleuropa',
  CAN: 'mitteleuropa', WAL: 'mitteleuropa', FIN: 'nordeuropa', ISL: 'nordeuropa', SVK: 'osteuropa', SVN: 'balkan', BIH: 'balkan',
  MKD: 'balkan', MNE: 'balkan', ALB: 'balkan', GEO: 'osteuropa', ISR: 'suedeuropa', IRN: 'tuerkei', KSA: 'nordafrika', CHN: 'ostasien',
  JAM: 'westafrika',
};

/** Länder für die Auswahl im Editor (Kürzel → Anzeigename). */
export const LEGEND_COUNTRIES: Record<string, string> = {
  GER: 'Deutschland', DDR: 'DDR (bis 1990)', NED: 'Niederlande', FRA: 'Frankreich', ITA: 'Italien', ESP: 'Spanien', ENG: 'England',
  SCO: 'Schottland', POR: 'Portugal', BEL: 'Belgien', DEN: 'Dänemark', SWE: 'Schweden', NOR: 'Norwegen', POL: 'Polen',
  UKR: 'Ukraine', CZE: 'Tschechien', BUL: 'Bulgarien', CRO: 'Kroatien', BRA: 'Brasilien', ARG: 'Argentinien', URU: 'Uruguay',
  LBR: 'Liberia', CMR: 'Kamerun', CIV: 'Elfenbeinküste', EGY: 'Ägypten', AUT: 'Österreich', SUI: 'Schweiz', HUN: 'Ungarn',
  YUG: 'Jugoslawien', TUR: 'Türkei', GRE: 'Griechenland', RUS: 'Russland', USA: 'USA', JPN: 'Japan', KOR: 'Südkorea',
  GHA: 'Ghana', NGA: 'Nigeria', MAR: 'Marokko', NIR: 'Nordirland', IRL: 'Irland', ROU: 'Rumänien', CHI: 'Chile', PER: 'Peru',
  COL: 'Kolumbien', MEX: 'Mexiko', ALG: 'Algerien', TUN: 'Tunesien', SEN: 'Senegal', MLI: 'Mali', GAB: 'Gabun', TOG: 'Togo',
  COD: 'DR Kongo', RSA: 'Südafrika', ZAM: 'Sambia', PAR: 'Paraguay', ECU: 'Ecuador', AUS: 'Australien',
  CAN: 'Kanada', WAL: 'Wales', FIN: 'Finnland', ISL: 'Island', SVK: 'Slowakei', SVN: 'Slowenien', BIH: 'Bosnien-Herzegowina',
  MKD: 'Nordmazedonien', MNE: 'Montenegro', ALB: 'Albanien', GEO: 'Georgien', ISR: 'Israel', IRN: 'Iran', KSA: 'Saudi-Arabien',
  CHN: 'China', JAM: 'Jamaika', SRB: 'Serbien',
};

/** Länder mit simulierten deutschen Vereinen (Spawn bei einem Verein des Landes). */
export const DOMESTIC = new Set(['GER', 'DDR']);
