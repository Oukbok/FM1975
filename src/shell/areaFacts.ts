// =============================================================================
// Kennzahlen im Bereichskopf (shell/AreaHead.tsx): je Hauptbereich höchstens zwei
// Zahlen, die im ganzen Bereich nützen. Schlüssel = `MainCat.key` aus navigation.tsx.
// Regel (Wunsch Pascal): lieber leer als Füllwerk – nur schon berechnete Werte, nichts
// doppelt zur Kopfleiste (Kontostand steht dort). Bei Platzmangel entfällt zuerst die
// zweite, dann die erste Kennzahl.
// =============================================================================
import type { InfoKey } from '../data/infoTexts';
import type { Game } from '../game/state';
import { fmtPrice, fmtWage, wageUnit } from '../ui/format';

export interface AreaFact {
  label: string;
  value: string;
  /** kleiner Zusatz hinter dem Wert, z. B. „/ Woche“ */
  suffix?: string;
  /** i-Hilfe (Schlüssel in data/infoTexts.ts) */
  infoKey?: InfoKey;
}

type FactFn = (g: Game) => AreaFact[];

const ownSquad = (g: Game) => (g.clubs[g.managedClubId]?.playerIds ?? []).map((id) => g.players[id]).filter(Boolean);

/** Transfermarkt: Transferbudget und freier Gehaltsrahmen (Gehaltsbudget − laufende Gehälter). */
const transferFacts: FactFn = (g) => {
  const fin = g.clubs[g.managedClubId]?.finances;
  if (!fin) return [];
  const wages = ownSquad(g).reduce((s, p) => s + p.contract.weeklyWage, 0);
  return [
    { label: 'Transferbudget', value: fmtPrice(fin.transferBudget), infoKey: 'transferbudget' },
    { label: 'Gehaltsspielraum', value: fmtWage(Math.max(0, fin.wageBudget - wages), { unit: false }), suffix: `/ ${wageUnit()}`, infoKey: 'gehaltsbudget' },
  ];
};

const REGISTRY: Record<string, FactFn> = {
  transfers: transferFacts,
  kader: (g) => [{ label: 'Spieler', value: String(ownSquad(g).length) }],
  statistiken: (g) => {
    const i = g.table?.rows?.findIndex((r) => r.clubId === g.managedClubId) ?? -1;
    return i >= 0 ? [{ label: 'Tabellenplatz', value: `${i + 1}.` }] : [];
  },
};

/** Kennzahlen des Bereichs (höchstens zwei); unbekannter Bereich = keine. */
export function areaFacts(key: string, g: Game): AreaFact[] {
  const fn = REGISTRY[key];
  if (!fn) return [];
  try { return fn(g).slice(0, 2); } catch { return []; }
}
