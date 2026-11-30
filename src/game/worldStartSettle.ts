// =============================================================================
// SPÄTER SPIELSTART: Welt im Gleichgewicht (Wunsch Pascal 11/2026: „Start 2026 soll ein realistischer
// Start sein – Weltstars, Kader, Stärken und Finanzen der Topvereine wie beim Football Manager“)
// -----------------------------------------------------------------------------
// Messung (docs/research/world-economy-2026.md): Beim Start 2026 lagen die Spitzenvereine der Welt bei
// Stärke 80–83 (Paris 75), ihre Größe unter ihrem natürlichen Wert und die Investoren hatten noch nicht
// gewirkt – in den ersten drei Saisons wuchsen sie auf 84–86, mit ihnen die Weltspitze (≥ 88: 12 → 29)
// und die Spitzengehälter (25 → 43 Mio. €). Hier wird beim Start nachgeholt, was die Welt sonst in den
// ersten Jahren ohnehin tut: Investoren wirken einmal (`investorWorld`), die Größe rückt 40 % zum
// natürlichen Wert (`meta.home`), die Stärke der 1./2. Ligen 60 % zur Zielstärke (ohne Zufall).
// Gleitend ab 1995, voll ab 2010; Start 1975 unverändert. Läuft vor dem Aufbau der Weltkader.
// =============================================================================
import type { Game } from './state';
import { countryLevel, softClubStrength, targetStrength } from '../engine/worldCountries';
import { investorWorld } from './worldInvestors';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function settleWorldStart(g: Game, year: number): void {
  const f = clamp((year - 1995) / 15, 0, 1);
  const w = g.world, euro = g.euroClubs;
  if (f <= 0 || !w || !euro) return;
  investorWorld(g, year);
  for (const c of Object.values(w.countries)) {
    if (!c.active || c.ovs) continue;
    const level = countryLevel(c, year);
    c.tiers.forEach((ids, t) => {
      if (t > 1) return;
      for (const id of ids) {
        const club = euro[id], m = w.meta[id];
        if (!club || !m) continue;
        m.size = clamp(m.size + (m.home - m.size) * 0.4 * f, 0, 1);
        const target = softClubStrength(targetStrength(level, m.size, t) + m.cycle);
        club.strength = Math.round(clamp(club.strength + (target - club.strength) * 0.6 * f, 40, 86));
      }
    });
  }
}
