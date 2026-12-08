// =============================================================================
// Aufgaben: Routine an den Stab abgeben (game/delegation.ts). Je Aufgabe wer sie
// übernehmen würde, wie gut er dafür ist, und der Umschalter Selbst / Übertragen.
// =============================================================================
import { STAFF_BY_ID, staffAvailable } from '../../data/staff';
import { yearOf } from '../../engine/economy';
import { roleName } from '../../engine/staffSkills';
import { DELEG_TASKS, type DelegMode, delegMode, responsibleFor, setDelegMode, taskLevel } from '../../game/delegation';
import type { Game } from '../../game/state';
import Seg from '../../ui/Seg';
import { Level } from './staffUi';

export function StaffDutiesPanel({ g, onChange, onSearch }: { g: Game; onChange: () => void; onSearch: (roleId: string) => void }) {
  const year = yearOf(g.calendar.currentDate);
  return (
    <div className="sf-fx sf-duty-list">
      <p className="sf-duty-intro">Du bist Trainer und Sportlicher Leiter in einer Person. Diese Routine kann dein Stab für dich erledigen – er schickt dir danach einen Bericht.</p>
      {DELEG_TASKS.map((t) => {
        const m = responsibleFor(g, t.id);
        const mode = delegMode(g, t.id);
        const on = mode === 'staff' && !!m;
        // Stellen, die es im Jahr gibt (1975 noch kein Sportdirektor).
        const roles = t.roles.filter((r) => STAFF_BY_ID[r] && staffAvailable(STAFF_BY_ID[r], year));
        return (
          <div key={t.id} className={`sf-duty ${on ? 'on' : ''}`} data-task={t.id}>
            <div className="sf-duty-h">
              <b>{t.label}</b>
              <Seg<DelegMode> size="s" value={m ? mode : 'self'} onChange={(v) => { setDelegMode(g, t.id, v); onChange(); }}
                options={[{ v: 'self', label: 'Selbst' }, { v: 'staff', label: 'Übertragen', disabled: !m, title: m ? undefined : `Niemand im Stab: ${roles.map(roleName).join(' oder ')}` }]} />
            </div>
            <div className="sf-duty-who">
              {m
                ? <><span>{roleName(m.roleId)} · <b>{m.name}</b></span><i>Eignung</i><Level v={taskLevel(m, t.id)} /></>
                : <><span className="none">Niemand im Stab: {roles.slice(0, 2).map(roleName).join(' oder ')}</span><i />{roles[0] ? <button type="button" className="b3 b3-s" onClick={() => onSearch(roles[0])}>Suchen</button> : <Level v={null} />}</>}
            </div>
            <p className="sf-duty-txt">{t.text}</p>
            <p className="sf-duty-when">Wann: {t.when}</p>
          </div>
        );
      })}
    </div>
  );
}
