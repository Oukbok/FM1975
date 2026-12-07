// =============================================================================
// Taktikerstellung, Schritt 1 „Grundidee“ (Wahl Pascal: Mockup runde4/01): Liste der Ideen in
// zwei Spalten (Kreis, Name, zwei Stichpunkte, drei prägende Symbole, „Empfohlen“), rechts die
// gewählte Idee mit Intensität/Anspruch, Co-Trainer (+/−), allen Anweisungen, den passenden
// Formationen und dem Feld mit Ball / gegen den Ball.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Tactics } from '../../../types';
import { getFormation } from '../../../data/formations';
import { recommendFormations } from '../../../data/formationAdvice';
import Seg from '../../../ui/Seg';
import { LevelBoxes } from '../../../ui/StepBoxes';
import Icon from '../../Icon';
import { INSTR_BY_KEY, PRESETS, instrPatchOf, type InstrPatch } from '../instructions';
import { tacticLimits } from '../../../engine/tacticEra';
import { ShapePitch, againstSpots, type Dot } from '../ShapePitch';
import { IDEA_POINTS, OWN_POINTS, ideaAdvice, ideaLevels, ideaSymbols } from '../tacticInfo';
import { TacticSymbol } from '../TacticSymbol';
import { IdeaSketch, IdeaSliders, IdeaWords, symbolWord } from './IdeaPreview';
import { OWN_IDEA, PlusMinus, Sec, famOf, optLabel, type WizCtx } from './wizardShared';

type Filter = 'alle' | 'empf';
const BALL = ['style', 'buildup', 'tempo', 'width', 'cross'] as const;
const AGAINST = ['dstyle', 'pressing', 'line', 'hard', 'marking', 'trap', 'cpress'] as const;

/** Feld mit beiden Formen (Punkte mit Ball, gestrichelt gegen den Ball). */
export function bothDots(t: Tactics, year: number): Dot[] {
  const f = getFormation(t.formation);
  const ag = againstSpots(t, year, f.slots);
  return [
    ...ag.map((s) => { const o = f.slots.find((x) => x.id === s.id)!; return { id: s.id, x: s.x, y: s.y, kind: 'against' as const, from: { x: o.x, y: o.y } }; }),
    ...f.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with' as const })),
  ];
}

export function StepIdea({ c, onIdea, onFormation }: { c: WizCtx; onIdea: (id: string) => void; onFormation: (id: string) => void }) {
  const { g, year, orig, d, profile } = c;
  const [filter, setFilter] = useState<Filter>('alle');
  const ideas = useMemo(() => {
    const open = PRESETS.filter((p) => !p.from || year >= p.from);
    const score = (patch: InstrPatch) => { const a = ideaAdvice(patch, orig, year, profile); return a.pro.length - a.con.length; };
    const rated = open.map((p) => ({ p, s: score(p.patch) })).sort((a, b) => b.s - a.s);
    const rec = new Set(rated.filter((x) => x.s > 0).slice(0, 2).map((x) => x.p.id));
    if (!rec.size && rated[0]) rec.add(rated[0].p.id);
    return { open, locked: PRESETS.filter((p) => p.from && year < p.from), rec };
  }, [year]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = filter === 'empf' ? ideas.open.filter((p) => ideas.rec.has(p.id)) : ideas.open;
  const sel = PRESETS.find((p) => p.id === c.ideaId);
  const patch = sel?.patch ?? instrPatchOf(orig, year);
  const lv = ideaLevels(patch, orig, year);
  const adv = ideaAdvice(patch, orig, year, profile);
  const recF = recommendFormations(sel?.id ?? 'neutral', year, (id) => famOf(g, id));
  return (
    <>
      <section className="twz-box twz-mid">
        <Sec t="Grundidee wählen">
          <Seg<Filter> size="s" value={filter} onChange={setFilter} aria-label="Filter"
            options={[{ v: 'alle', label: `Alle (${ideas.open.length + 1})` }, { v: 'empf', label: `Empfohlen (${ideas.rec.size})` }]} />
        </Sec>
        <div className="twz-ideas sb-keep">
          {list.map((p) => {
            const on = c.ideaId === p.id;
            return (
              <button key={p.id} type="button" className={`twz-idea${on ? ' on' : ''}`} data-idea={p.id} aria-pressed={on} onClick={() => onIdea(p.id)}>
                <span className="hd"><span className={`twz-rad${on ? ' on' : ''}`} /><span className="nm">{p.name}</span>{ideas.rec.has(p.id) && <span className="twz-tag acc"><Icon name="check" size={12} />Empfohlen</span>}</span>
                <IdeaBody v={(typeof localStorage !== 'undefined' && localStorage.getItem('ideaVariant')) || 'sym'} id={p.id} patch={p.patch} orig={orig} year={year} />
              </button>
            );
          })}
          {filter === 'alle' && (
            <button type="button" className={`twz-idea own${c.ideaId === OWN_IDEA ? ' on' : ''}`} data-idea={OWN_IDEA} aria-pressed={c.ideaId === OWN_IDEA} onClick={() => onIdea(OWN_IDEA)}>
              <span className="hd"><span className={`twz-rad${c.ideaId === OWN_IDEA ? ' on' : ''}`} /><span className="nm">Eigene Idee</span></span>
              <span className="bd"><ul className="twz-ul">{OWN_POINTS.map((x) => <li key={x}>{x}</li>)}</ul></span>
            </button>
          )}
          {filter === 'alle' && ideas.locked.map((p) => (
            <button key={p.id} type="button" className="twz-idea" data-idea={p.id} disabled title={`Kennt die Zeit noch nicht (ab ${p.from}).`}>
              <span className="hd"><span className="twz-rad" /><span className="nm">{p.name}</span><span className="twz-tag soft">ab {p.from}</span></span>
              <span className="bd"><ul className="twz-ul">{IDEA_POINTS[p.id]?.map((x) => <li key={x}>{x}</li>)}</ul></span>
            </button>
          ))}
        </div>
      </section>
      <section className="twz-box twz-detail twz-detail-idea">
        <div className="twz-dtext sb-keep">
          <div className="twz-dh"><h3>{sel?.name ?? 'Eigene Idee'}</h3>{sel && ideas.rec.has(sel.id) && <span className="twz-tag acc"><Icon name="check" size={12} />Empfohlen</span>}</div>
          <div className="twz-lv">
            <span>Intensität</span><LevelBoxes level={lv.intensity} of={5} tone="plain" size="s" />
            <span>Anspruch</span><LevelBoxes level={lv.demand} of={5} tone="plain" size="s" />
            {sel?.from && <span className="twz-tag soft">seit {sel.from}</span>}
          </div>
          <p className="twz-txt twz-txt-fix">{sel?.text ?? 'Deine jetzige Taktik ist der Ausgangspunkt. Alles lässt sich danach auf der Taktik-Seite einstellen.'}</p>
          <Sec t="Co-Trainer" />
          <div className="twz-pmfix sb-keep"><PlusMinus pro={adv.pro} con={adv.con} /></div>
          <div className="twz-two">
            <div><Sec t="Mit Ball" /><div className="twz-kv">{BALL.map((k) => [<span key={`${k}l`}>{INSTR_BY_KEY[k].label}</span>, <b key={`${k}v`}>{optLabel(d, year, k)}</b>])}</div></div>
            <div><Sec t="Gegen den Ball" /><div className="twz-kv">{AGAINST.filter((k) => k !== 'cpress' || tacticLimits(d, year).counterPress).map((k) => [<span key={`${k}l`}>{INSTR_BY_KEY[k].label}</span>, <b key={`${k}v`}>{optLabel(d, year, k)}</b>])}</div></div>
          </div>
          <div className="twz-fbottom">
          <Sec t="Passende Formationen" />
          <div className="twz-fmini">
            {recF.map(({ f }) => (
              <button key={f.id} type="button" className={`twz-fm${getFormation(d.formation).id === f.id ? ' on' : ''}`} data-formation={f.id} title={`${f.label}: ${f.desc}`} onClick={() => onFormation(f.id)}>
                <ShapePitch dots={f.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with' }))} />
                <span>{f.label.split(' (')[0]}</span><small>{f.label.includes(' (') ? f.label.slice(f.label.indexOf(' (') + 2, -1) : '\u00a0'}</small>
              </button>
            ))}
          </div>
          </div>
        </div>
        <div className="twz-dpitch">
          <ShapePitch big dots={bothDots(d, year)} />
          <Legend />
        </div>
      </section>
    </>
  );
}

export const Legend = () => (
  <div className="twz-legend"><span><i className="w" />mit Ball</span><span><i className="a" />gegen den Ball</span></div>
);



function IdeaBody({ v, id, patch, orig, year }: { v: string; id: string; patch: InstrPatch; orig: Tactics; year: number }) {
  const ul = <ul className="twz-ul">{IDEA_POINTS[id]?.map((x) => <li key={x}>{x}</li>)}</ul>;
  const sy = ideaSymbols(patch, orig, year);
  if (v === 'symlabel') return <span className={`bd iv-${v}`}>{ul}<span className="sy">{sy.map((s) => <span key={s.k} className="iv-sl"><TacticSymbol k={s.k} lv={s.lv} size={36} /><small>{symbolWord(s.k, s.lv)}</small></span>)}</span></span>;
  if (v === 'sketch') return <span className={`bd iv-${v}`}>{ul}<IdeaSketch id={id} w={128} /></span>;
  if (v === 'sketchbig') return <span className={`bd iv-${v}`}><IdeaSketch id={id} w={170} />{ul}</span>;
  if (v === 'sliders') return <span className={`bd iv-${v}`}>{ul}<IdeaSliders patch={patch} base={orig} year={year} /></span>;
  if (v === 'words') return <span className={`bd iv-${v}`}><span className="iv-col">{ul}<IdeaWords patch={patch} base={orig} year={year} /></span></span>;
  if (v === 'sketchwords') return <span className={`bd iv-${v}`}><span className="iv-col">{ul}<IdeaWords patch={patch} base={orig} year={year} /></span><IdeaSketch id={id} w={128} /></span>;
  if (v === 'none') return <span className={`bd iv-${v}`}>{ul}</span>;
  return <span className="bd">{ul}<span className="sy">{sy.map((s) => <TacticSymbol key={s.k} k={s.k} lv={s.lv} size={36} />)}</span></span>;
}
