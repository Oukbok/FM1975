// =============================================================================
// PRIVAT › FÄHIGKEITEN (Wunsch Pascal 8.12.2026): Manager-Fähigkeiten 1–10 als
// Kästchen (dunkelrot → dunkelgrün), Punktekonto mit Rängen, Erfahrungsbalken,
// Meilensteine wie Erfolge. Logik game/managerSkills/.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import { CalendarEngine } from '../../engine/calendar';
import { DashBox, DashPage, Empty } from '../../ui/DashPage';
import { LevelBoxes } from '../../ui/StepBoxes';
import Icon from '../../components/Icon';
import { xpNeed } from '../../game/managerSkills/apply';
import { MILESTONES } from '../../game/managerSkills/milestones';
import {
  effectLine, MGR_AREAS, MGR_LABEL, MGR_MAX, MGR_TEXT, RANK_CAP, RANK_LABEL, type MgrArea, type MgrSkill, type PointRank,
} from '../../game/managerSkills/skills';
import { ensureMgrSkills, fittingPoints, spendPoint, type MgrSkillState } from '../../game/managerSkills/state';

export const AREA_DE: Record<MgrArea, string> = { training: 'Training', team: 'Mannschaft', business: 'Geschäft' };
const RANKS: PointRank[] = ['platinum', 'gold', 'silver', 'bronze', 'xp', 'start'];

/** Höchste Stufe, die mit den vorhandenen Punkten erreichbar wäre (gestrichelte Kästchen). */
function reach(st: MgrSkillState, k: MgrSkill): number {
  return Math.min(MGR_MAX, st.lv[k] + fittingPoints(st, k));
}

export function SkillRow({ st, k, onSpend }: { st: MgrSkillState; k: MgrSkill; onSpend: (k: MgrSkill) => void }) {
  const lv = st.lv[k];
  const can = fittingPoints(st, k) > 0;
  return (
    <div className="msk-row" data-skill={k}>
      <div className="msk-name"><b>{MGR_LABEL[k]}</b><small>{MGR_TEXT[k]}</small></div>
      <div className="msk-ctl">
        <LevelBoxes level={lv} of={10} size="m" pending={reach(st, k)} label={`${MGR_LABEL[k]}: Stufe ${lv} von 10`} />
        <span className="msk-lv">{lv}</span>
        <button type="button" className="msk-plus" disabled={!can} onClick={() => onSpend(k)} aria-label={`Punkt auf ${MGR_LABEL[k]} setzen`}
          title={can ? `Einen Punkt auf ${MGR_LABEL[k]} setzen (Stufe ${lv + 1})` : 'Kein passender Punkt auf dem Konto'}>
          <Icon name="plus" size={16} />
        </button>
      </div>
      <small className="msk-fx">{effectLine(k, lv)}</small>
    </div>
  );
}

export function SkillsView({ g, onChange }: { g: Game; onChange: () => void }) {
  const st = ensureMgrSkills(g);
  const [, bump] = useState(0);
  const spend = (k: MgrSkill) => { if (spendPoint(g, k)) { bump((n) => n + 1); onChange(); } };
  const need = xpNeed(st);
  // Konto nach Rang und Bereich zusammenfassen.
  const groups = new Map<string, { rank: PointRank; area?: MgrArea; n: number }>();
  for (const p of st.bank) {
    const key = `${p.rank}|${p.area ?? ''}`;
    const e = groups.get(key) ?? { rank: p.rank, area: p.area, n: 0 };
    e.n++;
    groups.set(key, e);
  }
  const bank = [...groups.values()].sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));
  const done = MILESTONES.filter((m) => st.ms[m.id]).sort((a, b) => st.ms[b.id].localeCompare(st.ms[a.id]));
  const open = MILESTONES.filter((m) => !st.ms[m.id]);

  return (
    <DashPage className="msk-page">
      <DashBox title="Fähigkeiten" span={2} rows={2} info="mgrSkills" right={`${st.bank.length} ${st.bank.length === 1 ? 'Punkt' : 'Punkte'} frei`}>
        <div className="msk-areas">
          {MGR_AREAS.map((a) => (
            <section key={a.id} className="msk-area">
              <h4 className="msk-h">{a.label}</h4>
              {a.skills.map((k) => <SkillRow key={k} st={st} k={k} onSpend={spend} />)}
            </section>
          ))}
        </div>
      </DashBox>
      <DashBox title="Punkte & Erfahrung" info="mgrPoints">
        <div className="msk-xp">
          <div className="msk-xp-bar" role="img" aria-label={`Erfahrung ${st.xp} von ${need}`}><i style={{ width: `${Math.min(100, (st.xp / need) * 100)}%` }} /></div>
          <span>{st.xp} / {need} Erfahrung bis zum nächsten Punkt</span>
        </div>
        {bank.length ? (
          <div className="msk-bank">
            {bank.map((b) => (
              <div key={`${b.rank}|${b.area ?? ''}`} className="msk-bank-row" data-rank={b.rank}>
                <b>{b.n} × {RANK_LABEL[b.rank]}</b>
                <span>{b.area ? `nur ${AREA_DE[b.area]}` : 'frei'}, bis Stufe {RANK_CAP[b.rank]}</span>
              </div>
            ))}
          </div>
        ) : <Empty compact>Gerade keine Punkte frei. Neue gibt es für Siege und Meilensteine.</Empty>}
        <p className="msk-note">Vergebene Punkte bleiben, umverteilen geht nicht. Platin-Punkte gibt es nur für große internationale Titel.</p>
      </DashBox>
      <DashBox title="Meilensteine" flush info="mgrMilestones" right={`${done.length} von ${MILESTONES.length}`}>
        <div className="msk-ms">
          {done.map((m) => (
            <div key={m.id} className="msk-ms-row on" data-rank={m.rank}>
              <span className="msk-ms-rank">{RANK_LABEL[m.rank]}</span>
              <span className="msk-ms-txt"><b>{m.label}</b><small>{m.text}</small></span>
              <span className="msk-ms-date">{CalendarEngine.formatDate(st.ms[m.id])}</span>
            </div>
          ))}
          {open.map((m) => (
            <div key={m.id} className="msk-ms-row" data-rank={m.rank}>
              <span className="msk-ms-rank">{RANK_LABEL[m.rank]}</span>
              <span className="msk-ms-txt"><b>{m.hidden ? 'Verborgen' : m.label}</b><small>{m.hidden ? 'Erst sichtbar, wenn du ihn erreichst.' : m.text}</small></span>
              <span className="msk-ms-date">{m.area ? AREA_DE[m.area] : 'frei'}</span>
            </div>
          ))}
        </div>
      </DashBox>
    </DashPage>
  );
}
