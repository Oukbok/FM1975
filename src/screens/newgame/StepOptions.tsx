import { InfoTip } from '../../ui/InfoTip';
import { DIFF_DE, type NewGameDraft } from './draft';
import { sanitizeStart, spentOf, startBonusFor, startPointsFor } from '../../game/managerSkills/state';
import { Toggle } from './parts';
import { INDOOR_MODES } from '../../game/indoorMode';
import { STAR_AMOUNTS } from '../../game/starAmount';

// Schritt „Feinschliff“: Schwierigkeit + Spielsysteme (bisherige Einstellungen des Assistenten).
// Spieltempo ist bewusst nicht wählbar (Wunsch Pascal: 800 ms, im Spiel unter Einstellungen).
// Wirkung: nur game/newGame.ts `applyDifficultyStart` – Startguthaben und Vertrauen des Vorstands beim Spielbeginn.
// Danach wirkt der Grad nirgends mehr (vorher hatte er gar keine Wirkung, die Texte versprachen mehr).
const DIFF_NOTE: Record<string, string> = {
  easy: '25 % mehr Startguthaben, der Vorstand startet mit mehr Vertrauen.',
  normal: 'Die Ausgangslage, wie sie der Verein im Startjahr hat.',
  hard: '20 % weniger Startguthaben, der Vorstand startet skeptischer.',
};

export function StepOptions({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  // Fähigkeiten-Startpunkte hängen an der Schwierigkeit (Schritt Fähigkeiten liegt seit 11.12.2026 davor).
  const spent = spentOf(sanitizeStart(d.skills, 99));
  const bonus = startBonusFor(d.background).n;
  const pts = startPointsFor(d.difficulty);
  return (
    <div className="ng-options">
      <section className="ng-panel">
        <h3 className="ng-h">Schwierigkeit</h3>
        <div className="ng-diffs">
          {DIFF_DE.map(([k, l, sub]) => (
            <button key={k} type="button" data-diff={k} className={`ng-diff ${d.difficulty === k ? 'on' : ''}`} onClick={() => set({ difficulty: k })}>
              <b>{l}</b><em>{sub}</em><small>{DIFF_NOTE[k]}</small>
            </button>
          ))}
        </div>
        <p className="ng-note ng-diffnote">Der Schwierigkeitsgrad gilt nur für die Startbedingungen deines Vereins und deine Startpunkte für Fähigkeiten ({pts}). Auf den weiteren Spielverlauf – Spiele, Finanzen, Entwicklung, Vorstand – hat er keinen Einfluss.{!d.nationalOnly && spent > pts + bonus ? ` Du hast ${spent} Punkte verteilt – die Verteilung wird auf ${pts + bonus} gekürzt (mit Werdegang).` : ''}</p>
        {d.nationalOnly ? <p className="ng-note ng-push">Ohne Verein hat der Schwierigkeitsgrad für dich keine Wirkung – als Nationaltrainer zählt allein das Vertrauen des Verbands. <InfoTip k="ntEntlassung" /></p>
          : <p className="ng-note ng-push">Es gibt keine Entlassung als Vereinsmanager: Sinkt das Vertrauen des Vorstands stark, kürzt er dein Budget und legt dir einen Trainerwechsel nahe. Einzige Ausnahme ist der Abstieg aus der untersten Liga – {d.mode === 'career' ? 'dann wählst du unter neuen Angeboten.' : 'dann ist das Spiel zu Ende.'} <InfoTip k="abstiegAmtszeit" /></p>}
      </section>
      <section className="ng-panel">
        <h3 className="ng-h">Spielwelt</h3>
        <div className="ng-toggles">
          <Toggle on={d.injuries} onChange={(v) => set({ injuries: v })} label="Verletzungen" text="Spieler können sich in Spielen und im Training verletzen." />
          <Toggle on={d.privateLife} onChange={(v) => set({ privateLife: v })} tip="privatleben" label="Privatleben" text="Energie, Familie, Kontakte und Vermögen. Wer erschöpft ist, trainiert und redet schlechter." />
          <Toggle id="futureRules" on={d.futureRules} onChange={(v) => set({ futureRules: v })} tip="zukunftsregeln" label="Zukünftige Regeländerungen"
            text="Ab 2027/28 erfundene, aber plausible Regeln wie Zeitstrafe oder Einkick statt Einwurf. Aus: Es bleibt bei den Regeln von heute." />
        </div>
        <h3 className="ng-h ng-h-gap">Hallenturniere <InfoTip k="hallenModus" /></h3>
        <p className="ng-note ng-indoor-lead">Einladungsturniere in der Winterpause – wie lange es sie gibt:</p>
        <div className="ng-indoor" role="radiogroup" aria-label="Hallenturniere">
          {INDOOR_MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={d.indoorMode === m.id} data-indoor={m.id}
              className={`rad ng-indoor-opt ${d.indoorMode === m.id ? 'on' : ''}`} onClick={() => set({ indoorMode: m.id })}>
              <span className="ng-indoor-txt"><b>{m.label}</b><small>{m.text}</small></span>
            </button>
          ))}
        </div>
        {d.country !== 'ger' && <p className="ng-note">Gilt für die Hallenturniere in Deutschland. Turniere in anderen Ländern folgen ihrer Geschichte.</p>}
      </section>
      <section className="ng-panel">
        <h3 className="ng-h">Starspieler <InfoTip k="ngStarspieler" /></h3>
        <div className="ng-stars" role="radiogroup" aria-label="Starspieler">
          {STAR_AMOUNTS.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={d.starAmount === a.id} data-stars={a.id}
              className={`ng-diff ng-diff-s ${d.starAmount === a.id ? 'on' : ''}`} onClick={() => set({ starAmount: a.id })}>
              <b>{a.label}</b>
            </button>
          ))}
        </div>
        <p className="ng-note ng-starnote">{STAR_AMOUNTS.find((a) => a.id === d.starAmount)?.text} Die Welt bleibt gleich stark – alle wachsen unerkannt heran wie andere Talente.</p>
        <h3 className="ng-h ng-h-gap">Einstieg</h3>
        {d.nationalOnly ? <p className="ng-note">Das Saison-Briefing und die Auftakt-Animation erzählen vom eigenen Verein – ohne Verein entfallen sie.</p> : <div className="ng-toggles">
          <Toggle on={d.briefingAuto} onChange={(v) => set({ briefingAuto: v, ...(v ? {} : { briefingIntro: false }) })} label="Saison-Briefing & Tipps" text="Zu jedem Saisonstart: was neu ist, deine Aufgaben und Tipps zur Epoche." />
          <Toggle on={d.briefingIntro && d.briefingAuto} onChange={(v) => set({ briefingIntro: v && d.briefingAuto })} label="Auftakt-Animation" text="Kurze Einstimmung vor dem Briefing." />
          <Toggle id="coachGuide" on={d.coachGuide} onChange={(v) => set({ coachGuide: v })} label="Begleitete erste Saison" text="Dein Co-Trainer sagt dir in der ersten Saison kurz, was gerade wichtig ist. Jederzeit abschaltbar." />
        </div>}
        <p className="ng-note ng-push">Spieltempo, Anzeigen und Shows stellst du jederzeit im Spiel unter Einstellungen ein.</p>
      </section>
    </div>
  );
}
