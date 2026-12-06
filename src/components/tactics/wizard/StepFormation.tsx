// =============================================================================
// Taktikerstellung, Schritt 2 „Formation“ (Wahl Pascal: Mockup runde2/07): oben bis zu
// vier Empfehlungen zur Spielidee (data/formationAdvice.ts) mit Vertrautheit, darunter
// alle übrigen Formationen der Zeit als Raster (Filter Kette, „Auch ältere“), rechts die
// gewählte groß mit Positionsetiketten.
// =============================================================================
import { useMemo, useState } from 'react';
import { getFormation, type Formation } from '../../../data/formations';
import { FORMATION_SHORT, formationFit, formationTraits, formationsOfTime, recommendFormations } from '../../../data/formationAdvice';
import { formationFam, validCohesion } from '../../../engine/cohesion';
import Seg from '../../../ui/Seg';
import { PRESETS } from '../instructions';
import { FormationDiagram } from './FormationDiagram';
import { OWN_IDEA, Panel, Sec, type WizCtx } from './wizardShared';

type Back = 'alle' | '4' | '3' | '5' | 'lib';
const backOf = (f: Formation): Back => {
  const t = formationTraits(f);
  return t.libero ? 'lib' : t.back >= 5 ? '5' : t.back <= 3 ? '3' : '4';
};

export function StepFormation({ c, onFormation }: { c: WizCtx; onFormation: (id: string) => void }) {
  const { g, year, d } = c;
  const co = g.clubs[g.managedClubId]?.cohesion;
  const fam = (id: string) => (validCohesion(co) ? Math.round(formationFam(co, id)) : 0);
  const [older, setOlder] = useState(false);
  const [back, setBack] = useState<Back>('alle');
  const idea = c.ideaId === OWN_IDEA ? 'neutral' : c.ideaId;
  const ideaName = PRESETS.find((p) => p.id === c.ideaId)?.name ?? 'deiner Idee';
  const recs = useMemo(() => recommendFormations(idea, year, fam), [idea, year]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => formationsOfTime(year, older), [year, older]);
  const rest = all.filter((f) => !recs.some((r) => r.f.id === f.id) && (back === 'alle' || backOf(f) === back));
  const hasLib = all.some((f) => f.libero);
  const sel = getFormation(d.formation);
  const top = recs[0]?.score ?? 0;
  const fit = formationFit(sel, idea).score;
  const fitTxt = fit >= top ? 'passt gut' : fit >= top - 1 ? 'passt' : 'passt weniger';
  const famTxt = (id: string) => (fam(id) ? `vertraut ${fam(id)} %` : 'noch nie gespielt');
  return (
    <div className="twz-split twz-split-form">
      <div className="twz-main">
        <Sec t={`Passt gut zu ${ideaName}`} />
        <div className="twz-recs" style={{ gridTemplateColumns: `repeat(${Math.max(1, recs.length)}, minmax(0, 1fr))` }}>
          {recs.map(({ f, why }) => (
            <button key={f.id} type="button" className={`twz-rec${f.id === sel.id ? ' on' : ''}`} data-formation={f.id} aria-pressed={f.id === sel.id} onClick={() => onFormation(f.id)}>
              <FormationDiagram f={f} w={92} h={118} />
              <span className="twz-rec-t">
                <span className="fn">{f.label}</span>
                <span className="tx">{why}</span>
                <span className="fv"><span className="twz-bar"><i style={{ width: `${fam(f.id)}%` }} /></span><span>{fam(f.id)} %</span></span>
                <span className="tag">vertraut</span>
              </span>
            </button>
          ))}
        </div>
        <Sec t="Weitere Formationen der Zeit" sub={`${rest.length} Formationen`} />
        <div className="twz-filter">
          <button type="button" className={`chk${older ? ' on' : ''}`} aria-pressed={older} onClick={() => setOlder(!older)}>Auch ältere Formationen</button>
          <Seg<Back> size="s" value={back} onChange={setBack} aria-label="Abwehr"
            options={[{ v: 'alle', label: 'Alle' }, { v: '4', label: 'Viererkette' }, { v: '3', label: 'Dreierkette' }, { v: '5', label: 'Fünferkette' }, ...(hasLib ? [{ v: 'lib' as Back, label: 'Mit Libero' }] : [])]} />
        </div>
        <div className="twz-fgrid sb-keep">
          {rest.map((f) => (
            <button key={f.id} type="button" className={`twz-fc${f.id === sel.id ? ' on' : ''}`} data-formation={f.id} aria-pressed={f.id === sel.id} onClick={() => onFormation(f.id)} title={f.desc}>
              <FormationDiagram f={f} w={50} h={64} />
              <span className="twz-fc-t">
                <span className="fn">{f.label}</span>
                <span className="fs">{FORMATION_SHORT[f.id] ?? ''}</span>
                <span className="fam">{famTxt(f.id)}</span>
              </span>
            </button>
          ))}
          {!rest.length && <div className="twz-empty">Keine weitere Formation mit dieser Abwehr.</div>}
        </div>
      </div>
      <Panel className="twz-panel-form">
        <Sec t="Gewählt" />
        <div className="twz-big">{sel.label}</div>
        <FormationDiagram f={sel} w={300} h={380} big />
        <p className="twz-txt">{sel.desc}</p>
        <div className="twz-list"><span>Vertraut</span><b>{fam(sel.id)} %</b><span>Zu {ideaName}</span><b>{fitTxt}</b></div>
      </Panel>
    </div>
  );
}
