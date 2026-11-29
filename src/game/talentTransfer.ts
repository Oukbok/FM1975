// =============================================================================
// TALENTE UND MINDERJÄHRIGE AM VERHANDLUNGSTISCH (Wunsch Pascal: „Große Talente
// möchte ein Verein ungern verkaufen und sträubt sich häufig dagegen oder nur
// gegen besonders hohe Ablösesummen.“) – Anbindung für game/transferTalks.ts.
//   • `minorBlocker`: unter 16 kein Vertrag; ab 2001/02 FIFA-Minderjährigenschutz
//     für internationale Wechsel (18, innerhalb von EU/EWR 16; data/worldYouthRules.ts).
//   • `sellerTalent`: Haltung des Verkäufers zu einem großen Talent
//     (engine/clubNegotiation.ts `talentHold`) – Nein oder Aufschlag.
// =============================================================================
import { talentHold, type TalentHold } from '../engine/clubNegotiation';
import type { SellerPosition } from '../engine/transferMarket';
import { minTransferAge, MIN_SIGN_AGE } from '../data/worldYouthRules';
import type { Club, Player } from '../types';
import { countryName, worldClubInfo } from './worldPool';
import { homeCountryKey, type Game } from './state';

const seasonYear = (g: Game) => Number((g.season ?? '1975').slice(0, 4));

/** Land des Vereins eines Spielers (Hintergrund-Welt, alte Europapokal-Kader, sonst Heimatland). */
function countryOfClub(g: Game, clubId: string): string {
  return worldClubInfo(g, clubId)?.country ?? g.euroClubs?.[clubId]?.country ?? homeCountryKey(g);
}

/** Darf der Spieler (Alter) zu dir wechseln? Grund, falls nicht. */
export function minorBlocker(g: Game, p: Player): string | null {
  if (p.age >= 18) return null;
  if (p.age < MIN_SIGN_AGE) return `Mit ${p.age} Jahren darf er noch keinen Vertrag unterschreiben (ab ${MIN_SIGN_AGE}).`;
  const from = countryOfClub(g, p.clubId), to = homeCountryKey(g);
  const min = minTransferAge(from, to, seasonYear(g));
  if (p.age < min) return `FIFA-Minderjährigenschutz: Ein Wechsel aus ${countryName(from)} ist erst mit ${min} Jahren erlaubt.`;
  return null;
}

/** Talent aus Sicht des Verkäufers (fest je Verein, Spieler und Saison). */
export function sellerTalent(g: Game, p: Player, seller: Club): TalentHold {
  const pot = Math.max(p.overall, p.development?.basePotential ?? p.development?.potentialAbility ?? p.overall);
  return talentHold(p.age, pot, seller.reputation ?? 60, `${seller.id}|${p.id}|${seasonYear(g)}`, !!p.transferListed);
}

/**
 * Vor dem Vereinsgespräch: Nein bei großem Talent (Text) oder Forderung und Schmerzgrenze anheben
 * (`pos` wird geändert). null = Gespräch kann beginnen.
 */
export function applyTalentHold(g: Game, p: Player, seller: Club, pos: SellerPosition): string | null {
  if (seller.id === g.managedClubId) return null;
  const h = sellerTalent(g, p, seller);
  if (h.refuse) return `${seller.name} lehnt ab: ${p.fullName} gilt als eines der größten Talente des Vereins und ist nicht zu haben – vielleicht in einer späteren Saison.`;
  if (h.factor > 1) {
    const r5k = (x: number) => Math.round(x / 5000) * 5000;
    pos.asking = r5k(pos.asking * h.factor);
    pos.walkaway = r5k(pos.walkaway * h.factor);
    if (h.talent >= 0.5) { pos.untouchable = true; pos.notes.push('großes Talent'); }
  }
  return null;
}
