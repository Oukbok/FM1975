import { LevelBoxes } from '../../ui/StepBoxes';
import Icon from '../../components/Icon';
import { effectLine, MGR_AREAS, MGR_BASE, MGR_LABEL, MGR_NEUTRAL, MGR_TEXT, RANK_CAP, type MgrSkill } from '../../game/managerSkills/skills';
import { sanitizeStart, spentOf, startPointsFor } from '../../game/managerSkills/state';
import { DIFF_DE, type NewGameDraft } from './draft';

// Schritt „Fähigkeiten“ (Wunsch Pascal 8.12.2026): Startpunkte selbst verteilen, Menge nach Schwierigkeitsgrad.
// Alle Fähigkeiten beginnen auf Stufe 2, beim Start höchstens bis Stufe 6. Übrige Punkte bleiben auf dem Konto
// (Privat › Fähigkeiten). Logik game/managerSkills/.

export function StepSkills({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  const total = startPointsFor(d.difficulty);
  const lv = sanitizeStart(d.skills, total);
  const left = total - spentOf(lv);
  const change = (k: MgrSkill, by: 1 | -1) => set({ skills: sanitizeStart({ ...lv, [k]: lv[k] + by }, total) });
  const diff = DIFF_DE.find(([k]) => k === d.difficulty)?.[1] ?? 'Normal';
  return (
    <div className="ng-skillstep">
      <section className="ng-panel ng-skill-head">
        <div className="ng-skill-left"><b>{left}</b><span>von {total} Startpunkten frei</span></div>
        <p className="ng-note">Schwierigkeit {diff}: {total} Punkte. Jede Fähigkeit beginnt auf Stufe {MGR_BASE}; Stufe {MGR_NEUTRAL} ist neutral, darunter schadet sie, darüber hilft sie. Zum Start reicht ein Punkt bis Stufe {RANK_CAP.start}. Höhere Stufen verdienst du dir im Spiel: mit Erfahrung aus Siegen und mit Meilensteinen, Stufe 10 nur mit großen internationalen Titeln.</p>
      </section>
      {MGR_AREAS.map((a) => (
        <section key={a.id} className="ng-panel ng-skill-area">
          <h3 className="ng-h">{a.label}</h3>
          {a.skills.map((k) => (
            <div key={k} className="ng-skill-row" data-skill={k}>
              <div className="ng-skill-name"><b>{MGR_LABEL[k]}</b><small>{MGR_TEXT[k]}</small></div>
              <div className="ng-skill-ctl">
                <button type="button" className="ng-skill-btn" aria-label={`${MGR_LABEL[k]} senken`} disabled={lv[k] <= MGR_BASE} onClick={() => change(k, -1)}><Icon name="minus" size={16} /></button>
                <LevelBoxes level={lv[k]} of={10} size="m" pending={Math.min(RANK_CAP.start, lv[k] + left)} label={`${MGR_LABEL[k]}: Stufe ${lv[k]} von 10`} />
                <button type="button" className="ng-skill-btn" aria-label={`${MGR_LABEL[k]} erhöhen`} disabled={left <= 0 || lv[k] >= RANK_CAP.start} onClick={() => change(k, 1)}><Icon name="plus" size={16} /></button>
                <span className="ng-skill-lv">{lv[k]}</span>
              </div>
              <small className="ng-skill-fx">{effectLine(k, lv[k])}</small>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
