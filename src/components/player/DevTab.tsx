// Reiter „Entwicklung“ (Wunsch Pascal 12/2026, aus dem früheren Reiter Statistiken):
// Diagramm der Spielerentwicklung (Stärke immer im Bild, dazu der links angeklickte bzw. oben
// gewählte Wert, y-Achse 0–100), Attribut-Veränderungen seit einem wählbaren Tag und die
// Bewertungen mit Gründen. Fremde Spieler: nur der Hinweis – Verläufe verrieten wahre Werte.
import type { Player } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { InfoTip } from '../../ui/InfoTip';
import DevChart from './DevChart';
import { AttributeChanges, RatingHistory, TrainingLog } from './DevelopmentParts';
import { Section } from './shared';
import { isEstimated } from '../../game/knowledge';

export default function DevTab({ p, view, onView }: { p: Player; view: string; onView: (v: string) => void }) {
  const g = useClubProfile()?.game;
  if (isEstimated(p)) {
    return (
      <div className="pp3-stats">
        <Section title="Spielerentwicklung">
          <div className="pp-note">Den Verlauf von Stärke und Werten kennt nur, wer den Spieler täglich sieht – bei fremden Spielern gibt es nur die Schätzung deines Stabs.</div>
        </Section>
      </div>
    );
  }
  return (
    <div className="pp3-stats">
      <Section title={<>Spielerentwicklung<InfoTip k="spielerentwicklung" /></>}>
        <DevChart p={p} g={g} view={view} onView={onView} />
      </Section>
      <Section title="Attribut-Veränderungen"><AttributeChanges p={p} /></Section>
      <Section title="Training Woche für Woche"><TrainingLog p={p} /></Section>
      <Section title="Auf- und Abwertungsrunden"><RatingHistory p={p} /></Section>
    </div>
  );
}
