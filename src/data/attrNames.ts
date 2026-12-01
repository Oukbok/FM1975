// Namen der Fähigkeiten, wie das Spielerprofil sie zeigt (components/player/shared.tsx `ATTR_DE`).
// Hier, damit auch Spiel und Editor sie lesen können (z. B. Paradewerte der Starspieler).
import type { AttributeKey } from '../types';
import { ATTRIBUTE_LABELS_DE } from '../types';

export const PROFILE_ATTR_DE: Record<AttributeKey, string> = {
  fitness: 'Fitness', stamina: 'Ausdauer', speed: 'Schnelligkeit', acceleration: 'Antritt',
  strength: 'Robustheit', jumping: 'Sprungkraft', agility: 'Beweglichkeit', balance: 'Balance',
  technique: 'Technik', firstTouch: 'Ballannahme', shooting: 'Torriecher', shotPower: 'Schusskraft',
  longShots: 'Fernschüsse', passing: 'Passspiel', longPassing: 'Lange Pässe', crossing: 'Flanken',
  dribbling: 'Dribbling', ballControl: 'Ballkontrolle', heading: 'Kopfball', tackling: 'Tackling',
  marking: 'Manndeckung', positioning: 'Stellungsspiel', interceptions: 'Abfangen', experience: 'Erfahrung',
  vision: 'Kreativität', composure: 'Ruhe', concentration: 'Konzentration', decisions: 'Entscheidungen',
  leadership: 'Führungsqualitäten', workRate: 'Lauffreudigkeit', aggression: 'Aggressivität', teamwork: 'Teamwork',
  flair: 'Genius', reflexes: 'Reflexe', handling: 'Fangsicherheit', kicking: 'Abschlag',
  aerialReach: 'Strafraumbeherrschung', oneOnOnes: 'Eins-gegen-Eins', communication: 'Kommunikation',
  penalties: 'Elfmeter', freeKicks: 'Freistöße', corners: 'Ecken',
};

/** Wert aus Schlüssel oder Namen (Profil oder Liste, Groß-/Kleinschreibung egal); null = unbekannt. */
export function attrKeyOf(name: string): AttributeKey | null {
  const n = name.trim().toLowerCase();
  if (!n) return null;
  const keys = Object.keys(PROFILE_ATTR_DE) as AttributeKey[];
  return keys.find((k) => k.toLowerCase() === n)
    ?? keys.find((k) => PROFILE_ATTR_DE[k].toLowerCase() === n)
    ?? keys.find((k) => ATTRIBUTE_LABELS_DE[k].toLowerCase() === n)
    ?? null;
}
