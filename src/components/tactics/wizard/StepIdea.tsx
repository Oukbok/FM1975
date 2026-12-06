// =============================================================================
// Taktikerstellung, Schritt 1 „Spielidee“: die Vorlagen der Zeit als Karten (spätere
// ausgegraut), dazu „Eigene Idee“ = die jetzige Taktik. Rechts „Daraus wird“.
// =============================================================================
import { PRESETS } from '../instructions';
import { InstrList, OWN_IDEA, Panel, Sec, keysOf, optLabel, type WizCtx } from './wizardShared';

export function StepIdea({ c, onIdea }: { c: WizCtx; onIdea: (id: string) => void }) {
  const { year, d, orig } = c;
  const kv = (t: typeof d) => `${optLabel(t, year, 'style')} · Aufbau ${optLabel(t, year, 'buildup').toLowerCase()} · Tempo ${optLabel(t, year, 'tempo').toLowerCase()} · Pressing ${optLabel(t, year, 'pressing').toLowerCase()} · ${optLabel(t, year, 'marking')}`;
  const sel = PRESETS.find((p) => p.id === c.ideaId);
  return (
    <div className="twz-split twz-split-idea">
      <div className="twz-main">
        <p className="twz-lead">Womit soll deine Mannschaft auffallen? Die Spielidee füllt alle Anweisungen vor – in den nächsten Schritten passt du sie an.</p>
        <div className="twz-cards sb-keep">
          {PRESETS.map((p) => {
            const lock = p.from && year < p.from ? `Kennt die Zeit noch nicht (ab ${p.from}).` : null;
            const t = { ...orig, ...p.patch };
            return (
              <button key={p.id} type="button" className={`twz-card${c.ideaId === p.id ? ' on' : ''}`} data-idea={p.id} disabled={!!lock} title={lock ?? undefined} aria-pressed={c.ideaId === p.id} onClick={() => onIdea(p.id)}>
                <span className="nm">{p.name}</span>
                <span className="tx">{p.text}</span>
                <span className="kv">{lock ?? kv(t)}</span>
              </button>
            );
          })}
          <button type="button" className={`twz-card empty${c.ideaId === OWN_IDEA ? ' on' : ''}`} data-idea={OWN_IDEA} aria-pressed={c.ideaId === OWN_IDEA} onClick={() => onIdea(OWN_IDEA)}>
            <span className="nm">Eigene Idee</span>
            <span className="tx">Die jetzige Taktik als Vorlage nehmen und alles selbst einstellen.</span>
            <span className="kv">Vorlage: {kv(orig)}</span>
          </button>
        </div>
      </div>
      <Panel>
        <Sec t="Gewählt" />
        <div className="twz-big">{sel?.name ?? 'Eigene Idee'}</div>
        <p className="twz-txt">{sel?.text ?? 'Die jetzige Taktik ist der Ausgangspunkt.'} Ideen, die die Zeit noch nicht kennt, sind ausgegraut.</p>
        <Sec t="Daraus wird" />
        <InstrList t={d} year={year} keys={keysOf(d, year)} />
      </Panel>
    </div>
  );
}
