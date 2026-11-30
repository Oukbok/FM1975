// =============================================================================
// SPÄTER SPIELSTART: Welt im Gleichgewicht (Wunsch Pascal 11/2026: „Start 2026 soll ein realistischer
// Start sein – Weltstars, Kader, Stärken und Finanzen der Topvereine wie beim Football Manager“)
// -----------------------------------------------------------------------------
// Messung (docs/research/world-economy-2026.md): Beim Start 2026 lagen die Spitzenvereine der Welt bei
// Stärke 80–83 (Paris 75), ihre Größe unter ihrem natürlichen Wert und die Investoren hatten noch nicht
// gewirkt – in den ersten drei Saisons wuchsen sie auf 84–86, mit ihnen die Weltspitze (≥ 88: 12 → 29)
// und die Spitzengehälter (25 → 43 Mio. €). Hier wird beim Start nachgeholt, was die Welt sonst in den
// ersten Jahren ohnehin tut: Investoren wirken einmal (`investorWorld`), die Größe rückt 40 % zum
// natürlichen Wert (`meta.home`), die Stärke der 1./2. Ligen ganz auf ihr Gleichgewicht (ohne Zufall):
// Zielstärke + Zuschläge – jede Saison zieht world.ts 40 % zur Zielstärke, danach legen investorWorld
// 0,8 × (Faktor − 1) und historicWorldAfter (Option Vereine) ihren Schub drauf: Gleichgewicht Ziel + Schub / 0,4. Vorher (60 % zur
// Zielstärke ohne Investor-Anteil) stiegen die Spitzenvereine in den ersten Saisons noch von 82 auf 86.
// Gleitend ab 1995, voll ab 2010; Start 1975 unverändert. Läuft vor dem Aufbau der Weltkader.
// =============================================================================
import type { Game } from './state';
import { countryLevel, softClubStrength, targetStrength } from '../engine/worldCountries';
import { activeClubs, investorWorld } from './worldInvestors';
import { historicWorldPush } from './historicSteer';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function settleWorldStart(g: Game, year: number): void {
  const f = clamp((year - 1995) / 15, 0, 1);
  const w = g.world, euro = g.euroClubs;
  if (f <= 0 || !w || !euro) return;
  investorWorld(g, year);
  const boost = activeClubs(g, year);
  for (const c of Object.values(w.countries)) {
    if (!c.active || c.ovs) continue;
    const level = countryLevel(c, year);
    c.tiers.forEach((ids, t) => {
      if (t > 1) return;
      for (const id of ids) {
        const club = euro[id], m = w.meta[id];
        if (!club || !m) continue;
        m.size = clamp(m.size + (m.home - m.size) * 0.4 * f, 0, 1);
        const k = Math.max(0, boost.get(id) ?? 0);
        // Gleichgewicht: Ziel + (Investor 0,8k + historischer Schub) / 0,4 (beides jede Saison nach dem 40-%-Zug).
        const push = 0.8 * k + historicWorldPush(g, id, club, year);
        const target = clamp(softClubStrength(targetStrength(level, m.size, t) + m.cycle) + push / 0.4, 40, 86);
        club.strength = Math.round(clamp(club.strength + (target - club.strength) * f, 40, 86));
      }
    });
  }
}
