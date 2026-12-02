// =============================================================================
// PUNKTE DER FÜNFJAHRESWERTUNG nach dem UEFA-Modell der jeweiligen Epoche (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Quelle: kassiesa.net/uefa/calc.html (Bert Kassies, UEFA European Cup Coefficients Database).
//   • je Spiel 2 Punkte für einen Sieg, 1 für ein Remis (Ergebnis nach Verlängerung, Elfmeter-
//     schießen = Remis) – K.-o.-Spiele, Gruppen und Ligaphase gleich,
//   • bis 2023/24: je 1 Bonuspunkt für Viertelfinale, Halbfinale und Finale (Europa-Trophäe ohne
//     Viertelfinal-Bonus); Gruppenphase der Meisterliga bis 1994/95 2, bis 2003/04 1, bis 2008/09 3,
//     danach 4 Bonuspunkte; Achtelfinale der Meisterliga 2004/05–2008/09 1, 2009/10–2023/24 5;
//     2021/22–2023/24 Gruppensieger/-zweiter Kontinental-Liga 4/2, Europa-Trophäe 2/1, Achtelfinale
//     Kontinental-Liga 1,
//   • ab 2024/25: je Runde ab dem Achtelfinale 1,5 / 1 / 0,5 (Meisterliga / Kontinental-Liga /
//     Europa-Trophäe) plus Bonus nach Platz der Ligaphase (Platz 1 → 12/6/4, 9 → 10/4/2,
//     17 → 8/2/1, ab 25 → 6/0/0, dazwischen linear),
//   • Länderwert = Summe der Vereinspunkte ÷ Zahl der Starter, abgeschnitten auf drei Stellen.
// Vereinfachung: Qualifikationsrunden spielt das Spiel nicht (engine/euroFormats.ts), ihre
// (seit 1999 halbierten) Punkte fehlen deshalb. Die Teilnahme allein bringt keine Punkte.
// Die alte Spiel-Formel (Teilnahme 1, je gewonnene Runde 2, Titel 2, Gruppensieg 1) lebt nur noch
// als Erfolgsmaß für Marke/Sponsoren weiter (engine/worldEuro.ts `seasonEuroPoints`).
// =============================================================================
import type { EuroCompId } from '../data/europe';
import type { CupState } from '../types';

/** Ein Spiel: [Heim, Gast, Tore Heim, Tore Gast] (nach Verlängerung). */
export type CoefMatch = [string, string, number, number];
export interface CoefRoundIn {
  /** Anzeigename der Runde (Achtelfinale, Viertelfinale, Halbfinale, Finale …). */
  name: string;
  /** Vereine der Runde (K.-o.: beide Seiten jeder Begegnung; Gruppen: alle Gruppenteams). */
  clubs: string[];
  matches: CoefMatch[];
  /** Gruppen/Ligaphase: Abschluss-Reihenfolge je Gruppe; Siege/Remis je Verein (falls keine Einzelspiele). */
  groups?: { order: string[]; wd?: Record<string, [number, number]> }[];
  league?: boolean;
}
export interface CoefCupIn { comp: EuroCompId; year: number; rounds: CoefRoundIn[]; participants: string[] }

export const truncCoef = (v: number) => Math.floor(v * 1000 + 1e-6) / 1000;

type Stage = 'r16' | 'qf' | 'sf' | 'f' | null;
function stageOf(name: string): Stage {
  const n = name.toLowerCase();
  if (n === 'finale' || n === 'final') return 'f';
  if (n.startsWith('halbfinale')) return 'sf';
  if (n.startsWith('viertelfinale')) return 'qf';
  if (n.startsWith('achtelfinale')) return 'r16';
  return null;
}

/** Bonus nach Platz der Ligaphase (ab 2024/25), linear zwischen den Stützstellen. */
function leagueRankBonus(comp: EuroCompId, rank: number): number {
  const pts = comp === 'ec' ? [12, 10, 8, 6] : comp === 'uefa' ? [6, 4, 2, 0] : [4, 2, 1, 0];
  const at = [1, 9, 17, 25];
  if (rank >= 25) return pts[3];
  for (let i = 0; i < 3; i++) {
    if (rank <= at[i + 1]) return pts[i] + ((pts[i + 1] - pts[i]) * (rank - at[i])) / (at[i + 1] - at[i]);
  }
  return pts[3];
}

/** Punkte je Verein (Summe über alle Wettbewerbe der Saison). */
export function coefClubPoints(cups: CoefCupIn[]): Record<string, number> {
  const pts: Record<string, number> = {};
  const add = (id: string, v: number) => { pts[id] = (pts[id] ?? 0) + v; };
  for (const cup of cups) {
    const { comp, year } = cup;
    for (const id of cup.participants) add(id, 0);
    let groupBonusDone = false;
    for (const r of cup.rounds) {
      for (const id of r.clubs) add(id, 0);
      for (const [h, a, hg, ag] of r.matches) {
        if (hg > ag) add(h, 2); else if (ag > hg) add(a, 2); else { add(h, 1); add(a, 1); }
      }
      for (const gr of r.groups ?? []) {
        if (gr.wd) for (const [id, [w, d]] of Object.entries(gr.wd)) add(id, 2 * w + d);
      }
      // Bonus: Gruppenphase/Ligaphase
      if (r.groups?.length) {
        if (comp === 'ec' && year < 2024 && !groupBonusDone) {
          const b = year < 1995 ? 2 : year < 2004 ? 1 : year < 2009 ? 3 : 4;
          for (const id of r.clubs) add(id, b);
          groupBonusDone = true;
        }
        if (year >= 2021 && year < 2024 && comp !== 'ec') {
          const [w1, w2] = comp === 'uefa' ? [4, 2] : [2, 1];
          for (const g of r.groups) { if (g.order[0]) add(g.order[0], w1); if (g.order[1]) add(g.order[1], w2); }
        }
        if (year >= 2024 && r.league) {
          const order = r.groups[0]?.order ?? [];
          order.forEach((id, i) => add(id, leagueRankBonus(comp, i + 1)));
        }
      }
      // Bonus: erreichte Runde
      const st = stageOf(r.name);
      if (!st) continue;
      let b = 0;
      if (year >= 2024) b = comp === 'ec' ? 1.5 : comp === 'uefa' ? 1 : 0.5;
      else if (st === 'r16') b = comp === 'ec' ? (year >= 2009 ? 5 : year >= 2004 ? 1 : 0) : comp === 'uefa' && year >= 2021 ? 1 : 0;
      else b = st === 'qf' && comp === 'cwc' && year >= 2021 ? 0 : 1;
      if (b) for (const id of r.clubs) add(id, b);
    }
  }
  return pts;
}

/** Spiele einer Begegnung im Spielstand (Hin-/Rückspiel bzw. ein Spiel). */
function tieMatches(t: CupState['rounds'][number]['ties'][number]): CoefMatch[] {
  if (t.legs?.length) {
    return t.legs.filter((l) => l.played && l.homeGoals != null && l.awayGoals != null)
      .map((l) => [l.home, l.away, l.homeGoals!, l.awayGoals!] as CoefMatch);
  }
  if (!t.played || t.homeGoals == null || t.awayGoals == null) return [];
  return [[t.homeClubId, t.awayClubId, t.homeGoals, t.awayGoals]];
}

/** Eingabe aus dem laufenden Spielstand (g.euroCups). */
export function coefCupsOf(cups: Record<EuroCompId, CupState | null> | undefined): CoefCupIn[] {
  const out: CoefCupIn[] = [];
  if (!cups) return out;
  for (const comp of ['ec', 'cwc', 'uefa'] as EuroCompId[]) {
    const cup = cups[comp];
    if (!cup) continue;
    const year = Number(cup.season.slice(0, 4));
    out.push({
      comp, year, participants: cup.participantIds,
      rounds: cup.rounds.map((r) => ({
        name: r.name,
        league: r.kind === 'league',
        clubs: r.groups?.length ? r.groups.flatMap((g) => g.ids) : r.ties.flatMap((t) => [t.homeClubId, t.awayClubId]),
        matches: [
          ...r.ties.flatMap(tieMatches),
          ...(r.groups ?? []).flatMap((g) => g.matches.filter((m) => m.hg != null && m.ag != null)
            .map((m) => [m.home, m.away, m.hg!, m.ag!] as CoefMatch)),
        ],
        // Bonus nach Gruppenplatz erst nach dem letzten Spieltag (Abschluss-Reihenfolge).
        groups: r.groups?.length ? r.groups.map((g) => ({ order: g.final ?? [] })) : undefined,
      })),
    });
  }
  return out;
}

/** Punkte je Verein in der Saison (Fünfjahreswertung). */
export function seasonCoefPoints(cups: Record<EuroCompId, CupState | null> | undefined): Record<string, number> {
  return coefClubPoints(coefCupsOf(cups));
}
