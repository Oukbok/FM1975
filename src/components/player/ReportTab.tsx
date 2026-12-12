// Reiter „Bericht“: Einschätzung von Trainerteam/Scout – aus den Werten abgeleitet, kein Zufall.
import { Player, starsToPotential } from '../../types';
import { starRangeText } from '../../engine/scouting';
import { attrSpan, isEstimated, ovSpan, potentialSpan, spanText } from '../../game/knowledge';
import Icon from '../Icon';
import { POS_DE, playerTypeLabel, Section, Line, strengthsWeaknesses } from './shared';
import { useClubProfile } from '../club/ClubLink';
import type { Game } from '../../game/state';
import { estimateHidden, hiddenKnowledge } from '../../game/hiddenTraits';
import { HIDDEN_REPORT, HIDDEN_WORDS } from '../../data/hiddenTraitWords';
import { characterViewOf } from '../../game/characterView';
import { CHARACTER_REPORT, type CharacterKey } from '../../data/characterWords';
import { attrLabel } from '../../data/attrNames';

const level = (v: number) => (v >= 80 ? 'herausragend' : v >= 70 ? 'stark' : v >= 60 ? 'solide' : v >= 50 ? 'ausbaufähig' : 'schwach');

function personality(p: Player, g: Game | undefined): string[] {
  const a = p.attributes;
  const out: string[] = [];
  // Charakter (game/characterView.ts): Sätze nur für die äußeren Stufen, so genau wie der Kenntnisstand.
  const cv = characterViewOf(g, p);
  const said = (key: CharacterKey) => {
    const e = cv.entries.find((x) => x.key === key), r = CHARACTER_REPORT[key];
    if (!e || e.level == null || !r) return;
    const lo = e.level, hi = e.levelHi ?? e.level;
    if (lo >= 5 && r.top) out.push(r.top);
    else if (hi <= 1 && r.low) out.push(r.low);
  };
  // Verletzungsanfälligkeit bleibt verdeckt: nur Einschätzung (game/hiddenTraits.ts).
  const injury = () => {
    const k = hiddenKnowledge(g, p), own = !!g && p.clubId === g.managedClubId;
    if (k < 0.45) return;
    const e = estimateHidden(p, 'verletzung', k, own), top = HIDDEN_WORDS.verletzung.length - 1;
    if (e.level === top && HIDDEN_REPORT.verletzung?.high) out.push(HIDDEN_REPORT.verletzung.high);
  };
  if (a.leadership >= 75) out.push('Führungsspieler, der die Mannschaft mitreißt');
  if (a.aggression >= 78) out.push('geht keinem Zweikampf aus dem Weg – mitunter zu hitzig');
  if (a.workRate >= 78) out.push('enorm laufstark und mannschaftsdienlich');
  if (a.flair >= 78) out.push('kreativ und unberechenbar, für das Besondere zuständig');
  said('consistency'); said('bigMatchTemperament'); said('professionalism'); said('ambition'); injury();
  if (a.composure >= 78) out.push('behält auch unter Druck die Ruhe');
  if (out.length === 0) out.push('unauffälliger Charakter ohne besondere Ausschläge');
  return out;
}

function role(p: Player, squad?: Player[]): string {
  if (!squad || !squad.includes(p)) return '—';
  const same = squad.filter((x) => x.naturalPosition === p.naturalPosition).sort((a, b) => b.overall - a.overall);
  const best = [...squad].sort((a, b) => b.overall - a.overall);
  const top11 = best.indexOf(p) < 11;
  if (same[0] === p && top11) return 'Stammspieler';
  if (top11) return 'Wichtiger Spieler';
  if (best.indexOf(p) < 16) return 'Rotationsspieler';
  if (p.age <= 21) return 'Perspektivspieler';
  return 'Ergänzungsspieler';
}

export default function ReportTab({ p, squad }: { p: Player; squad?: Player[] }) {
  const g = useClubProfile()?.game;
  const { strengths, weaknesses } = strengthsWeaknesses(p);
  const [lo, hi] = potentialSpan(g, p);
  const maxOvr = Math.round((starsToPotential(lo) + starsToPotential(hi)) / 2);
  const outlook = maxOvr - p.overall >= 8 ? 'Hat noch viel Luft nach oben – Geduld und Einsatzzeit lohnen sich.'
    : maxOvr - p.overall >= 3 ? 'Kann sich noch etwas steigern.'
    : p.age >= 30 ? 'Hat seinen Zenit erreicht; der Abbau ist absehbar.' : 'Ist weitgehend ausentwickelt.';
  return (
    <div className="pp-grid pp-grid-report">
      <Section title="Scoutbericht" icon={<Icon name="watchlist" size={15} />}>
        <p className="pp-text">
          <b>{p.fullName}</b> ist vom Typ {playerTypeLabel(p, g ? Number(g.calendar.currentDate.slice(0, 4)) : undefined)} ({POS_DE[p.naturalPosition]}), Gesamtstärke {isEstimated(p) ? `etwa ${spanText(ovSpan(p))}` : p.overall} – {level(p.overall)}.
          Seine größten Stärken sind <b>{strengths.map((k) => attrLabel(k)).join(', ')}</b>.
          Verbesserungsbedarf sehen wir bei <b>{weaknesses.map((k) => attrLabel(k)).join(', ')}</b>.
        </p>
        <p className="pp-text">{outlook}</p>
        <div className="pp-section-title mt14">Persönlichkeit</div>
        <ul className="pp-bullets">{personality(p, g).map((t) => <li key={t}>{t}</li>)}</ul>
      </Section>
      <Section title="Einschätzung" icon={<Icon name="stats" size={15} />}>
        <div className="pp-list">
          <Line label="Kaderstatus" value={role(p, squad)} strong />
          <Line label="Gesamtstärke" value={`${spanText(ovSpan(p))} (${level(p.overall)})`} />
          <Line label="Potenzial (Scouts)" value={`${starRangeText(lo, hi)} · ${level(maxOvr)}`} />
          <Line label="Bester Fuß" value={p.preferredFoot === 'both' ? 'Beidfüßig – großer Vorteil' : p.preferredFoot === 'left' ? 'Links' : 'Rechts'} />
          <Line label="Erfahrung" value={level(attrSpan(p, 'experience').mid)} />
        </div>
      </Section>
    </div>
  );
}
