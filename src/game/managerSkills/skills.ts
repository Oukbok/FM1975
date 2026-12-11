// =============================================================================
// MANAGER-FÄHIGKEITEN — Stammdaten (Wunsch Pascal 8.12.2026)
// -----------------------------------------------------------------------------
// Acht Fähigkeiten in drei Bereichen, Stufen 1–10 (Anzeige: 10 Kästchen von
// dunkelrot bis dunkelgrün, ui/StepBoxes.tsx). Stufe 4 ist neutral, darunter
// schadet es, darüber wächst der Nutzen mit jeder Stufe stärker.
// Punkte: frei aus XP (Siege, gewichtet nach Wettbewerb) und aus Meilensteinen
// mit Rang. Der Rang bestimmt, bis zu welcher Stufe ein Punkt reicht:
// Start/XP/Bronze bis 6, Silber bis 7, Gold bis 9, Platin (große internationale
// Titel) bis 10. Wirkung: game/managerSkills/effects.ts, Daten: state.ts.
// =============================================================================

export type MgrSkill = 'angriff' | 'abwehr' | 'athletik' | 'taktik' | 'fuehrung' | 'jugend' | 'verhandlung' | 'marketing';
export type MgrArea = 'training' | 'team' | 'business';
export type PointRank = 'start' | 'xp' | 'bronze' | 'silver' | 'gold' | 'platinum';

export const MGR_MIN = 1;
export const MGR_MAX = 10;
/** Stufe ohne Vor- und Nachteil. */
export const MGR_NEUTRAL = 4;
/** Startstufe jeder Fähigkeit vor dem Verteilen der Startpunkte. */
export const MGR_BASE = 2;

export const MGR_SKILLS: MgrSkill[] = ['angriff', 'abwehr', 'athletik', 'taktik', 'fuehrung', 'jugend', 'verhandlung', 'marketing'];

export const MGR_AREAS: { id: MgrArea; label: string; skills: MgrSkill[] }[] = [
  { id: 'training', label: 'Training', skills: ['angriff', 'abwehr', 'athletik'] },
  { id: 'team', label: 'Mannschaft', skills: ['taktik', 'fuehrung', 'jugend'] },
  { id: 'business', label: 'Geschäft', skills: ['verhandlung', 'marketing'] },
];

export const AREA_OF: Record<MgrSkill, MgrArea> = {
  angriff: 'training', abwehr: 'training', athletik: 'training',
  taktik: 'team', fuehrung: 'team', jugend: 'team',
  verhandlung: 'business', marketing: 'business',
};

export const MGR_LABEL: Record<MgrSkill, string> = {
  angriff: 'Angriffstraining', abwehr: 'Abwehrtraining', athletik: 'Athletik', taktik: 'Taktik',
  fuehrung: 'Menschenführung', jugend: 'Jugendarbeit', verhandlung: 'Verhandlung', marketing: 'Marketing',
};

/** Was eine Fähigkeit verbessert (Seite, Spielstart, Wiki). Ohne Zahlen – die stehen in `effectLine`. */
export const MGR_TEXT: Record<MgrSkill, string> = {
  angriff: 'Trainingsfortschritt bei Technik, Passen, Abschluss und Standards.',
  abwehr: 'Trainingsfortschritt bei Zweikampf, Stellungsspiel und Kopfball.',
  athletik: 'Trainingsfortschritt bei Ausdauer, Tempo und Kraft, weniger Verletzungen im Training.',
  taktik: 'Wie schnell die Mannschaft eine Taktik verinnerlicht (Eingespieltheit).',
  fuehrung: 'Erfolg in Spielergesprächen, Moral nach Niederlagen.',
  jugend: 'Potenzial der neuen Jahrgänge in der Jugendakademie.',
  verhandlung: 'Ablöse, die andere Vereine verlangen, wenn du kaufst, und Gehaltsforderungen in Vertragsgesprächen. Verkäufe sind nicht betroffen.',
  marketing: 'Einnahmen aus Sponsoren, Werbung, Fanartikeln und Vermarktung.',
};

/** Anteil der vollen Wirkung je Stufe 1–10 (Stufe 4 = 0, Stufe 10 = volle Wirkung). */
export const STEP_SHARE = [-0.4, -0.25, -0.1, 0, 0.1, 0.22, 0.36, 0.52, 0.74, 1];

export function shareOf(level: number): number {
  const l = Math.max(MGR_MIN, Math.min(MGR_MAX, Math.round(level)));
  return STEP_SHARE[l - 1];
}

/** Höchste Stufe, bis zu der ein Punkt dieses Rangs reicht. */
export const RANK_CAP: Record<PointRank, number> = { start: 6, xp: 6, bronze: 6, silver: 7, gold: 9, platinum: 10 };
export const RANK_LABEL: Record<PointRank, string> = {
  start: 'Startpunkt', xp: 'Erfahrungspunkt', bronze: 'Bronze', silver: 'Silber', gold: 'Gold', platinum: 'Platin',
};

/** Startpunkte zum freien Verteilen je Schwierigkeitsgrad (Wunsch Pascal: selbst verteilen, Menge nach Schwierigkeit). */
export const START_POINTS: Record<'easy' | 'normal' | 'hard', number> = { easy: 22, normal: 16, hard: 10 };

/** Volle Wirkung (Stufe 10) je Fähigkeit – Grundlage für Text und Rechnung. */
export const FULL: Record<MgrSkill, number> = {
  angriff: 0.15,     // +15 % Trainingsfortschritt
  abwehr: 0.15,
  athletik: 0.15,    // dazu −12 % Trainingsverletzungen (effects.ts)
  taktik: 0.6,       // +60 % Tempo der Eingespieltheit
  fuehrung: 0.15,    // +15 Prozentpunkte Gesprächserfolg, −35 % Moralverlust
  jugend: 5,         // +5 Potenzial je neuem Jugendspieler
  verhandlung: 0.12, // −12 % Ablöse, −8 % Gehaltsforderung
  marketing: 0.15,   // +15 % Erlöse
};

const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))} %`;
const num = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 10) / 10).toLocaleString('de-DE')}`;

/** Wirkung einer Stufe in Worten (ohne Epochengewicht). */
export function effectLine(k: MgrSkill, level: number): string {
  const s = shareOf(level);
  if (s === 0) return 'keine Wirkung (neutral)';
  const f = FULL[k] * s;
  switch (k) {
    case 'angriff': case 'abwehr': return `${pct(f)} Trainingsfortschritt`;
    case 'athletik': return `${pct(f)} Trainingsfortschritt, ${pct(-0.12 * s)} Trainingsverletzungen`;
    case 'taktik': return `${pct(f)} Tempo der Eingespieltheit`;
    case 'fuehrung': return `${num(f * 100)} Pp. Gesprächserfolg, ${pct(-0.35 * s)} Moralverlust nach Niederlagen`;
    case 'jugend': return `${num(f)} Potenzial je neuem Jugendspieler`;
    case 'verhandlung': return `Beim Kauf ${pct(-f)} Ablöse, ${pct(-0.08 * s)} Gehaltsforderungen (${s > 0 ? 'du zahlst weniger' : 'du zahlst mehr'})`;
    case 'marketing': return `${pct(f)} Erlöse aus Sponsoren, Werbung, Fanartikeln`;
  }
}
