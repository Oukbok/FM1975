import { REALISM_IMAGE_FILES, newGameImage } from '../../data/newgameImages';
import { REALISM_LEVELS, type Realism, type RealismScope } from '../../game/realism';
import { InfoTip } from '../../ui/InfoTip';
import type { NewGameDraft } from './draft';

// Schritt 2: Realismus — drei große Karten (Historisch · Lebendige Geschichte · Frei) und darunter,
// was der Geschichte folgt: nur die Ligen oder Ligen und Vereine. Matrix rechts zeigt das Ergebnis.
// Mechanik: game/realism.ts → engine/leagueRep.ts (Ligen) + game/historicSteer.ts (Vereine).

/** Gezeichnete Kurve je Grad (Platzhalter für das Bild): echte Geschichte gestrichelt, Spielwelt durchgezogen. */
function Curve({ id }: { id: Realism }) {
  const hist = 'M0,70 C40,60 70,30 110,34 S180,70 220,52 S290,20 320,28';
  const world = id === 'historic' ? 'M0,70 C40,62 70,32 110,36 S180,68 220,54 S290,24 320,30'
    : id === 'standard' ? 'M0,70 C40,58 70,40 110,28 S180,58 220,66 S290,40 320,18'
      : 'M0,70 C40,74 70,62 110,64 S180,40 220,24 S290,52 320,70';
  return (
    <svg className="ng-curve" viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden>
      <path d={hist} className="hist" />
      <path d={world} className="world" />
    </svg>
  );
}

const SCOPES: { id: RealismScope; label: string; text: string }[] = [
  { id: 'both', label: 'Ligen und Vereine', text: 'Auch die Großklubs folgen ihrer Geschichte (Ruf, Geld aus dem Umfeld).' },
  { id: 'leagues', label: 'Nur die Ligen', text: 'Die Stärke der Länder folgt der Geschichte, jeder Verein ist frei.' },
];

export function StepRealism({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  const sel = REALISM_LEVELS.find((r) => r.id === d.realism) ?? REALISM_LEVELS[1];
  const free = d.realism === 'free';
  const clubsOn = !free && d.realismScope === 'both';
  return (
    <div className="ng-realism">
      <div className="ng-rcards">
        {REALISM_LEVELS.map((r) => {
          const img = newGameImage(REALISM_IMAGE_FILES[r.id]);
          return (
            <button key={r.id} type="button" data-realism={r.id} className={`ng-rcard ${d.realism === r.id ? 'on' : ''}`} onClick={() => set({ realism: r.id })}>
              <span className="ng-rcard-art" style={img ? { backgroundImage: `url(${img})` } : undefined}>
                {!img && <Curve id={r.id} />}
                {r.id === 'standard' && <span className="ng-tag">Empfohlen</span>}
              </span>
              <span className="ng-rcard-body">
                <b>{r.label}</b>
                <em>{r.short}</em>
                <small>{r.desc}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="ng-rbottom">
        <section className="ng-panel">
          <h3 className="ng-h">Was folgt der Geschichte? <InfoTip k="entwicklung" /></h3>
          <div className="ng-scope">
            {SCOPES.map((s) => (
              <button key={s.id} type="button" data-scope={s.id} disabled={free} className={`ng-scopebtn ${!free && d.realismScope === s.id ? 'on' : ''}`} onClick={() => set({ realismScope: s.id })}>
                <b>{s.label}</b><small>{s.text}</small>
              </button>
            ))}
          </div>
          {free && <p className="ng-note">Bei „Frei“ greift niemand ein – weder bei Ligen noch bei Vereinen.</p>}
        </section>
        <section className="ng-panel ng-rmatrix" aria-label="Ergebnis">
          <h3 className="ng-h">So entwickelt sich deine Welt <InfoTip k="ligaruf" /></h3>
          <div className="ng-mrow"><span>Ligen</span><b>{sel.leagues}</b></div>
          <div className="ng-mrow"><span>Vereine</span><b className={clubsOn ? '' : 'off'}>{clubsOn ? sel.clubs : 'Nur Erfolg, Geld und Glück zählen'}</b></div>
          <div className="ng-mrow"><span>Dein Verein</span><b>Nie gelenkt – du allein bestimmst seinen Weg</b></div>
          <p className="ng-note ng-push">Gilt für das ganze Spiel. Nach 2025 gibt es keine echte Geschichte mehr – dann läuft die Lenkung langsam aus.</p>
        </section>
      </div>
    </div>
  );
}
