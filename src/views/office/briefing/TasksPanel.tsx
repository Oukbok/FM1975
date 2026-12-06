// =============================================================================
// Saison-Briefing — „Deine Aufgaben“ (game/seasonTasks.ts) und „Typisch für
// diese Spielzeit“ (data/briefings/eraTips.ts) mit Direktsprung zur Seite.
// Ziel einer Aufgabe ist ein Pfad „Kategorie › Unterpunkt“ aus MENU_STRUCTURE.
// =============================================================================
import { topicMeta } from '../../../data/briefings';
import type { EraTip, EraTipSet } from '../../../data/briefings/eraTips';
import { SeasonTask, TASK_LEVEL_LABEL, TaskLevel } from '../../../game/seasonTasks';
import Icon from '../../../components/Icon';
import { MENU_STRUCTURE, Screen } from '../../../shell/navigation';

/** „Kader › Verträge“ → Screen (null, wenn es die Seite nicht gibt). */
/** Frühere Beschriftungen (Menü-Umbau, Wunsch Pascal) – ältere Spielstände speichern Briefing-Pfade. */
const OLD_CAT: Record<string, string> = { Transfers: 'Transfermarkt', Statistiken: 'Wettbewerbe' };
const OLD_SUB: Record<string, string> = { 'Kader › Übersicht': 'Kader', 'Jugend › Mannschaften': 'Jugend', 'Wettbewerbe › Statistiken': 'Liga', 'Privat › Privat': 'Karriere', 'Transfermarkt › Transfers': 'Transfermarkt' };

export function screenOfWhere(where?: string): Screen | null {
  if (!where) return null;
  const parts = where.split('›').map((s) => s.trim());
  const cat = OLD_CAT[parts[0]] ?? parts[0];
  const sub = parts[1] == null ? undefined : OLD_SUB[`${cat} › ${parts[1]}`] ?? parts[1];
  const c = MENU_STRUCTURE.find((x) => x.label === cat);
  if (c && !sub) return c.dash;
  // Unterpunkt auch in anderer Kategorie suchen (ältere Pfade nach Menü-Umbau, z. B. „Kader › Akademie“).
  return c?.subs.find((s) => s.label === sub)?.screen
    ?? MENU_STRUCTURE.flatMap((x) => x.subs).find((s) => s.label === sub)?.screen ?? null;
}

export type Navigate = (where: string) => void;

/** Beschriftung eines Sprungziels: nur der Unterpunkt („Kader › Verträge“ → „Verträge“), Wunsch Pascal 12/2026. */
export function whereLabel(where: string): string {
  return where.split('›').map((x) => x.trim()).filter(Boolean).pop() ?? where;
}

function JumpButton({ where, onNavigate }: { where?: string; onNavigate?: Navigate }) {
  if (!where) return null;
  const ok = !!onNavigate && !!screenOfWhere(where);
  return ok
    ? <button className="si-jump" onClick={() => onNavigate!(where)} title={`Zu ${where}`}>{whereLabel(where)}<Icon name="navNext" size={13} /></button>
    : <span className="si-where">{whereLabel(where)}</span>;
}

export function TaskList({ tasks, onNavigate, limit, empty }: { tasks: SeasonTask[] | null; onNavigate?: Navigate; limit?: number; empty?: string }) {
  if (!tasks) return <p className="bf-empty">Aufgaben gibt es nur für die laufende Saison – für frühere Briefings bleiben die Epochen-Tipps.</p>;
  if (!tasks.length) return <p className="bf-empty">{empty ?? 'Alles im Griff – keine offenen Aufgaben zum Saisonstart.'}</p>;
  const list = limit ? tasks.slice(0, limit) : tasks;
  return (
    <ul className="si-tasks">
      {list.map((t) => (
        <li key={t.id} className={`si-task lv-${t.level}`}>
          <span className={`si-level lv-${t.level}`}>{TASK_LEVEL_LABEL[t.level]}</span>
          <b className="si-task-title">{t.title}</b>
          <span className="si-task-text">{t.text}</span>
          <JumpButton where={t.where} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );
}

/** Zählung je Stufe für Kopfzeilen („2 dringend · 3 wichtig“). */
export function taskSummary(tasks: SeasonTask[]): string {
  const n = (l: TaskLevel) => tasks.filter((t) => t.level === l).length;
  return (['dringend', 'wichtig', 'tipp'] as TaskLevel[]).filter((l) => n(l)).map((l) => `${n(l)} ${TASK_LEVEL_LABEL[l].toLowerCase()}`).join(' · ');
}

/** „Typisch für diese Spielzeit“ als Zeilen unter den Aufgaben (Überblick). */
export function EraRows({ era, tips, onNavigate }: { era: EraTipSet; tips: EraTip[]; onNavigate?: Navigate }) {
  return (
    <ul className="si-tasks si-era-rows">
      {tips.slice(0, 4).map((t, i) => (
        <li key={i} className="si-task lv-era">
          <span className="si-level">Typisch {era.from}–{era.to < 2099 ? era.to : 'heute'}</span>
          <b className="si-task-title">{t.title}</b>
          <span className="si-task-text">{t.inGame}</span>
          <JumpButton where={t.where} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );
}

/** Reiter „Aufgaben & Tipps“: links alle Aufgaben, rechts alle Epochen-Tipps ausführlich. */
export function TasksTab({ tasks, era, tips, onNavigate }: { tasks: SeasonTask[] | null; era: EraTipSet; tips: EraTip[]; onNavigate?: Navigate }) {
  return (
    <div className="si-tasks-tab">
      <section className="bfw-box">
        <h4 className="bfw-boxh">Deine Aufgaben{tasks?.length ? <span className="r">{taskSummary(tasks)}</span> : null}</h4>
        <div className="bfw-boxb sb-keep"><TaskList tasks={tasks} onNavigate={onNavigate} /></div>
      </section>
      <section className="bfw-box">
        <h4 className="bfw-boxh">Typisch für diese Spielzeit<span className="r">{era.label} · {era.from}{era.to < 2099 ? `–${era.to}` : ' und später'}</span></h4>
        <div className="bfw-boxb sb-keep">
          <div className="si-tips">
            {tips.map((t, i) => (
              <article key={i} className="si-tip">
                <span className="bfw-k">{topicMeta(t.topic).label}</span>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
                <p className="si-tip-you"><b>Für dich:</b> {t.inGame}</p>
                <JumpButton where={t.where} onNavigate={onNavigate} />
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
