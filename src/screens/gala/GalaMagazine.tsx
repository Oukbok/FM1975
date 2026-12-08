// =============================================================================
// GALA KRISTALLSTERN — Epoche 1975–1989 „Sonderheft“: Damals gab es keine TV-Gala, das
// Ergebnis stand im Fachmagazin. Auf dem Holztisch liegt das Heft; ein Abdeckblatt deckt die
// Rangliste Zeile für Zeile von unten auf (step.k = aufgedeckte Zeilen), daneben ein Telegramm
// an die Geschäftsstelle, wenn eigene Spieler dabei sind. Zum Schluss die Titelseite mit dem
// Sieger in Schwarz-Weiß. Magazinname erfunden („Flutlicht“). CSS 28-gala.css (.gl-mag*).
// =============================================================================
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import type { GBYear } from '../../game/goldenBallGame';
import type { Game } from '../../game/state';
import { GoldenBallTrophy, StageFace } from './GalaParts';
import { type GalaStep, juryPoints } from './galaSteps';

const MONTH = 'Dezember';
const ROW = 52;

export function GalaMagazine({ g, y, step, mine, clubName }: { g: Game; y: GBYear; step: GalaStep; mine?: string; clubName?: string }) {
  const top = y.top;
  const n = top.length;
  const w = top[0];
  const own = top.filter((e) => e.c === mine);
  if (step.a === 'cover') {
    const w2 = top[1], w3 = top[2];
    const last = (s: string) => s.split(' ').pop();
    return (
      <div className="gl-scene gl-desk" key="cover">
        <div className="gl-mag gl-mag-cover">
          <div className="gl-mag-mast"><span className="gl-mag-name big">Flutlicht</span><span className="gl-mag-date">Das Fußballmagazin · 20. {MONTH} {y.year}</span></div>
          <div className="gl-mag-photo">
            <div className="gl-mag-face"><StageFace g={g} e={w} h={600} /></div>
            <div className="gl-mag-trophy"><GoldenBallTrophy size={200} /></div>
            <div className="gl-mag-badge">Kristallstern {y.year}</div>
          </div>
          <div className="gl-mag-hl"><PlayerLink id={w.p}>{last(w.n)}</PlayerLink> ist {y.title}</div>
          <div className="gl-mag-dek">
            {juryPoints(w)} Punkte – {w.n} ({w.cn}) setzt sich {w2 ? `gegen ${last(w2.n)} durch` : 'durch'}.{w3 ? ` ${last(w3.n)} wird Dritter.` : ''}
          </div>
          <div className="gl-mag-foot">
            <span>Alle Stimmen der Jury · Seite 4</span>
            {own.length > 0 && clubName && <span>{own.length === 1 ? `Einer von ${clubName} in den besten ${n}` : `${own.length} von ${clubName} in den besten ${n}`} · Seite 7</span>}
          </div>
        </div>
      </div>
    );
  }
  const k = step.k ?? 0;
  const covered = n - k;
  return (
    <div className="gl-scene gl-desk" key="mag">
      <div className="gl-mag gl-mag-list">
        <div className="gl-mag-mast"><span className="gl-mag-name">Flutlicht</span><span className="gl-mag-date">Sonderheft · {MONTH} {y.year}</span></div>
        <div className="gl-mag-over">Die Wahl der Fachjournalisten</div>
        <div className="gl-mag-title">{y.title}</div>
        <div className="gl-mag-cols"><span>Pl.</span><span>Spieler</span><span>Verein</span><span>Tore</span><span>Vorl.</span><span>Punkte</span></div>
        <div className="gl-mag-rows">
          {top.map((e, i) => (
            <div key={e.p} className={`gl-mag-row ${e.c === mine ? 'mine' : ''}`}>
              <span className="r">{i + 1}.</span><span className="n"><PlayerLink id={e.p}>{e.n}</PlayerLink></span><span className="c">{e.cn}</span>
              <span className="v">{e.pos === 'TW' ? '–' : `${e.gl} T.`}</span><span className="v">{e.pos === 'TW' ? `${e.cs} z. n.` : `${e.as} V.`}</span><span className="p">{juryPoints(e)}</span>
            </div>
          ))}
          <div className="gl-mag-sheet" style={{ height: covered > 0 ? covered * ROW + 8 : 0, opacity: covered > 0 ? 1 : 0 }}>
            <span>Zeile für Zeile aufdecken …</span>
          </div>
        </div>
        <div className="gl-mag-note">{y.rule}.</div>
      </div>
      {own.length > 0 && clubName && (
        <div className="gl-telex">
          <div className="gl-telex-h">Telegramm</div>
          <div className="gl-telex-b">An {clubName}, Geschäftsstelle +++ Die Jury hat entschieden +++ {own.length === 1 ? 'Einer Ihrer Spieler' : `${own.length} Ihrer Spieler`} unter den besten {n} +++ Ergebnis im Sonderheft +++</div>
          <div className="gl-telex-d">{y.venue}, 20. {MONTH} {y.year}</div>
        </div>
      )}
      <div className="gl-desk-trophy"><GoldenBallTrophy size={220} /></div>
    </div>
  );
}
