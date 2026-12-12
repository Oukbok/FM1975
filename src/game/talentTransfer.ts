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
import { minTransferAge, MIN_SIGN_AGE, MINOR_RULE_FROM } from '../data/worldYouthRules';
import type { Club, Player } from '../types';
import { countryName, worldClubInfo } from './worldPool';
import { homeCountryKey, type Game } from './state';
import { isHumanClub } from './humanData';

const seasonYear = (g: Game) => Number((g.season ?? '1975').slice(0, 4));

/** Land des Vereins eines Spielers (Hintergrund-Welt, alte Europapokal-Kader, sonst Heimatland). */
function countryOfClub(g: Game, clubId: string): string {
  return worldClubInfo(g, clubId)?.country ?? g.euroClubs?.[clubId]?.country ?? homeCountryKey(g);
}

/**
 * Darf ein Spieler dieses Alters von diesem Verein zu dir wechseln? Grund, falls nicht
 * (Wunsch Pascal: Grund beim Zeigen auf den gesperrten Knopf). Erster Satz = Kurzfassung.
 */
export function minorBlockerAt(g: Game, age: number, clubId: string): string | null {
  if (age >= 18) return null;
  if (age < MIN_SIGN_AGE) return `Unter ${MIN_SIGN_AGE} – kein Vertrag möglich. Mit ${age} Jahren darf er noch nicht unterschreiben, frühestens mit ${MIN_SIGN_AGE}.`;
  const from = countryOfClub(g, clubId), to = homeCountryKey(g);
  const min = minTransferAge(from, to, seasonYear(g));
  if (age < min) return `Internationaler Wechsel erst mit ${min} (Regel des Weltverbands seit ${MINOR_RULE_FROM}). Er ist ${age} – ein Wechsel aus ${countryName(from)} ist erst mit ${min} Jahren erlaubt (Minderjährigenschutz${min === 16 ? ', innerhalb von EU/EWR ab 16' : ''}).`;
  return null;
}

/** Darf der Spieler (Alter) zu dir wechseln? Grund, falls nicht. */
export function minorBlocker(g: Game, p: Player): string | null {
  return minorBlockerAt(g, p.age, p.clubId);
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
  if (isHumanClub(g, seller.id)) return null;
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

/**
 * Sperrgrund für eine Zeile des Spielerpools, ohne den Spieler anzulegen (Weltspieler/-jugend):
 * Alter und Verein (Minderjährigenschutz), Jugend voller Kader nur über das Jugend-Scouting.
 * null = keine Sperre aus Alter/Art (weitere Gründe prüft `talkBlocker` am vollen Spieler).
 */
export function rowTalkBlocker(g: Game, r: { kind: string; age: number; clubId: string }): string | null {
  const minor = r.clubId ? minorBlockerAt(g, r.age, r.clubId) : null;
  if (minor) return minor;
  if (r.kind === 'youth') return 'Jugendspieler holst du über das Jugend-Scouting (Beobachtung).';
  return null;
}
