// =============================================================================
// SPIELERBERATER — Stammdaten (Arten je Epoche, Charakter-Spannen, Texte)
// -----------------------------------------------------------------------------
// Spielablauf: game/agents.ts. Doku: docs/systems/agents.md.
// Historie (vereinfacht): In den 70ern verhandeln die meisten Profis selbst,
// einzelne lassen einen Anwalt oder Steuerberater mitlesen. In den 80ern kommen
// persönliche Manager auf. Private Arbeitsvermittlung ist in Deutschland bis
// 1994 Sache der Bundesanstalt für Arbeit; ab 1994 vergibt der Weltverband
// Lizenzen für Spielervermittler. Nach dem Bosman-Urteil (12/1995) werden
// Berater mächtig, ab etwa 2000 entstehen große Agenturen und ab 2010 einige
// wenige Superberater mit vielen Weltklassespielern.
// =============================================================================

export type AgentKind = 'anwalt' | 'manager' | 'berater' | 'agentur' | 'super';

export interface AgentKindDef {
  label: string;
  /** Mehrzahl für Listen. */
  plural: string;
  /** Charakter-Spannen [von, bis] (0–100). */
  gier: [number, number];
  druck: [number, number];
  serioes: [number, number];
  netzwerk: [number, number];
  /** Provisions-Faktor gegenüber dem Epochen-Satz. */
  fee: number;
}

export const AGENT_KINDS: Record<AgentKind, AgentKindDef> = {
  anwalt: { label: 'Anwalt', plural: 'Anwälte', gier: [15, 45], druck: [10, 40], serioes: [65, 95], netzwerk: [10, 35], fee: 0.8 },
  manager: { label: 'Manager', plural: 'Manager', gier: [30, 70], druck: [25, 60], serioes: [40, 85], netzwerk: [20, 50], fee: 0.9 },
  berater: { label: 'Spielerberater', plural: 'Spielerberater', gier: [30, 80], druck: [30, 80], serioes: [25, 85], netzwerk: [25, 65], fee: 1 },
  agentur: { label: 'Agentur', plural: 'Agenturen', gier: [45, 85], druck: [40, 80], serioes: [35, 80], netzwerk: [55, 85], fee: 1.15 },
  super: { label: 'Superberater', plural: 'Superberater', gier: [70, 95], druck: [70, 95], serioes: [30, 70], netzwerk: [85, 100], fee: 1.6 },
};

/** Wie viele Berater je Art in einem Jahr aktiv sind (Zielgröße des Pools). */
export function agentTargets(year: number): Record<AgentKind, number> {
  if (year < 1985) return { anwalt: 6, manager: 2, berater: 0, agentur: 0, super: 0 };
  if (year < 1994) return { anwalt: 6, manager: 10, berater: 0, agentur: 0, super: 0 };
  if (year < 1996) return { anwalt: 4, manager: 6, berater: 14, agentur: 0, super: 0 };
  if (year < 2005) return { anwalt: 3, manager: 4, berater: 30, agentur: 8, super: 0 };
  if (year < 2010) return { anwalt: 2, manager: 0, berater: 34, agentur: 14, super: 1 };
  if (year < 2018) return { anwalt: 0, manager: 0, berater: 36, agentur: 16, super: 3 };
  return { anwalt: 0, manager: 0, berater: 36, agentur: 18, super: 5 };
}

/** Einfluss der Berater in der Epoche (0–1): kaum vor 1985, mächtig nach Bosman. */
export function agentEraPower(year: number): number {
  return year < 1985 ? 0.35 : year < 1996 ? 0.6 : year < 2010 ? 0.85 : 1;
}

/** Agenturnamen (ab 1994; {n} = Nachname, {i} = Initialen). Frei erfunden, keine echten Firmen. */
export const AGENCY_PATTERNS: Record<'berater' | 'agentur' | 'super', string[]> = {
  berater: ['{n} Sportmanagement', '{n} Spielervermittlung', 'Sportbüro {n}', '{n} & Partner', 'Kanzlei {n}'],
  agentur: ['{n} Sports Group', '{i} Sportmarketing', '{n} Athletes', 'Profisport {n}', '{n} Sports & Media'],
  super: ['{i} Global Sports', '{n} International', '{n} World Football', '{i} Elite Management'],
};

/** Ein Wort zum Charakter (für Profil und Liste). */
export function agentTraitWords(a: { gier: number; druck: number; serioes: number }): string[] {
  const out: string[] = [];
  if (a.gier >= 70) out.push('geldgierig'); else if (a.gier <= 30) out.push('bescheiden');
  if (a.druck >= 70) out.push('macht Druck'); else if (a.druck <= 30) out.push('geduldig');
  if (a.serioes >= 75) out.push('seriös'); else if (a.serioes <= 35) out.push('blufft gern');
  return out.length ? out : ['unauffällig'];
}

/** Verhältnis zu dir in Worten (−100 … +100). */
export function agentRelationWord(rel: number): string {
  return rel >= 50 ? 'sehr gut' : rel >= 20 ? 'gut' : rel > -20 ? 'neutral' : rel > -50 ? 'angespannt' : 'zerrüttet';
}
