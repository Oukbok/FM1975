// =============================================================================
// SAISON-AUFTAKT — Eröffnungsanimation vor dem Saison-Briefing (ca. 6 s)
// -----------------------------------------------------------------------------
// Bühne in Textmodus-Größe: Mittellinie und Mittelkreis (um die Saisonzahl, schneidet keinen Text) zeichnen sich, die
// Saisonzahl rollt ein (bis 1986 als Fallblatt-Anzeigetafel), Schlagzeile,
// Epoche, dann Wappen, Verein, Liga und Saisonziel. Der Bernstein-Bogen um den
// Mittelkreis läuft einmal voll. Weiter nur über den Knopf „Los geht’s“ unten rechts
// (Wunsch Pascal: kein automatischer Übergang; Tasten fängt BriefingModal ab). Nur CSS-Animationen (28-season-intro.css),
// `prefers-reduced-motion` → BriefingModal zeigt die Bühne gar nicht.
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import type { EraTipSet } from '../../../data/briefings/eraTips';
import type { SeasonBriefing } from '../../../game/seasonBriefing';
import type { Club } from '../../../types';

/** Dauer der Animation (Bogen um den Mittelkreis, ms). */
export const INTRO_MS = 6200;

/** Ziffernfolge einer Rolle: von `from` mehrfach durchlaufen bis `to`. */
function rollSeq(from: number, to: number, spins: number): number[] {
  const seq: number[] = [from];
  let d = from;
  const steps = spins * 10 + ((to - from + 10) % 10);
  for (let i = 0; i < steps; i++) { d = (d + 1) % 10; seq.push(d); }
  return seq;
}

function RollingYear({ year, prev, flap }: { year: number; prev: number; flap: boolean }) {
  const digits = String(year).split('').map(Number);
  const from = String(prev).padStart(4, '0').split('').map(Number);
  return (
    <span className={`si-year ${flap ? 'flap' : ''}`} aria-label={String(year)}>
      {digits.map((d, i) => {
        // Hintere Stellen drehen länger – wie ein Zählwerk.
        const seq = rollSeq(from[i], d, i >= 2 ? i - 1 : 0);
        const n = seq.length - 1;
        return (
          <span key={i} className="si-digit" style={{ ['--i' as string]: i }}>
            <span className="si-digit-col" style={{ ['--n' as string]: n, animationDuration: `${900 + i * 160}ms`, animationDelay: `${450 + i * 110}ms` }}>
              {seq.map((x, k) => <span key={k}>{x}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function SeasonIntro({ b, club, era, leaving, onSkip }: {
  b: SeasonBriefing; club?: Club; era: EraTipSet; leaving: boolean; onSkip?: () => void;
}) {
  const y = b.startYear;
  const tail = b.season.slice(b.season.indexOf('/') + 1).slice(-2);
  const sit = b.situation;
  const flap = era.motif === 'tv';
  return (
    <div className={`si-stage si-motif-${era.motif} ${leaving ? 'leaving' : ''}`} role="presentation">
      <div className="si-pattern" />
      <div className="si-top">
        <div className="si-kicker">Saison-Briefing · {b.first ? 'Spielbeginn' : 'Saisonwechsel'}</div>
        <div className="si-era">{era.label}</div>
      </div>

      <div className="si-center">
        {/* Mittelkreis + Mittellinie in HTML um die Saisonzahl herum (Fehlerbericht Pascal 30.11.: der Kreis
            schnitt Ziffern und Schlagzeile). Größe in 28-season-intro.css (--si-r), Zahl passt immer hinein. */}
        <div className="si-ring" aria-hidden>
          <span className="si-halfway l" /><span className="si-halfway r" />
          <svg viewBox="0 0 640 640">
            <circle className="si-circle" cx="320" cy="320" r="316" />
            <circle className="si-arc" cx="320" cy="320" r="316" pathLength={1000} style={{ animationDuration: `${INTRO_MS}ms` }} />
            <circle className="si-spot" cx="320" cy="320" r="5" />
          </svg>
        </div>
        <div className="si-season">
          <RollingYear year={y} prev={b.first ? 0 : y - 1} flap={flap} />
          <span className="si-slash">/{tail}</span>
        </div>
      </div>
      {/* Schlagzeile der Saison (Fußball allgemein, nicht dein Verein) – eigene Zeile mit Etikett, damit sie
          nicht wie ein Untertitel des Vereinsnamens wirkt (Fehlerbericht Pascal: „Videozentrale am Main“ über Hamburg). */}
      <div className="si-headline-wrap">
        <span className="si-headline-kicker">Schlagzeile der Saison {b.season}</span>
        <h1 className="si-headline">{b.headline}</h1>
      </div>

      <div className="si-club">
        {club && <span className="si-crest"><ClubCrest club={club} size={136} /></span>}
        <div className="si-club-id">
          <div className="si-club-name">{club?.name ?? ''}</div>
          {sit && (
            <div className="si-facts">
              <span className="si-fact" style={{ ['--k' as string]: 0 }}><small>Liga</small><b>{sit.league}</b></span>
              <span className="si-fact goal" style={{ ['--k' as string]: 1 }}><small>Saisonziel</small><b>{sit.goal}</b></span>
              <span className="si-fact" style={{ ['--k' as string]: 2 }}><small>Kaderstärke</small><b>Rang {sit.rank} von {sit.of}</b></span>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
