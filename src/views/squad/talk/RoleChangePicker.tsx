// =============================================================================
// Spielergespräch › „Rolle verändern“ (Wunsch Pascal 11/2026): zwei Schritte im
// Themenbereich der rechten Buchseite – erst die neue Rolle, dann die Begründung.
// Logik: game/roleChange.ts (Optionen, Einschätzung des Trainerteams).
// =============================================================================
import type { RoleReasonKey } from '../../../engine/roleChange';
import { roleIdx, type RoleKey, ROLE_DEF } from '../../../engine/squadRoles';
import { chanceWord, roleChangeOptions, roleReasonOptions } from '../../../game/roleChange';
import type { Game } from '../../../game/state';

export interface RoleChoice { to?: RoleKey; reason?: RoleReasonKey }

const pct = (x: number) => `${Math.round(x * 100)} %`;

/** Zeilen für den Themenbereich (gleiche Optik wie die Gesprächsthemen). */
export function RoleChangePicker({ g, pid, choice, onChoice, onBack, disabled, lines }: {
  g: Game; pid: string; choice: RoleChoice; onChoice: (c: RoleChoice) => void; onBack: () => void; disabled?: boolean; lines: number;
}) {
  const p = g.players[pid];
  if (!p?.role) return null;
  if (!choice.to) {
    const opts = roleChangeOptions(g, pid);
    return (
      <div className="ptk-topics">
        <div className="ptk-topics-h"><span>Neuer Kaderstatus</span><span>Erwartete Minuten</span></div>
        {opts.map((o) => (
          <button key={o.r} className="ptk-topic" disabled={disabled || !!o.disabled} onClick={() => onChoice({ to: o.r })} title={o.disabled ?? ROLE_DEF[o.r].desc}>
            <span className="ptk-say">{o.label}{o.current ? ' – jetzt' : ''}{o.base && !o.current ? ' – Lage im Kader' : ''}</span>
            <span className={`ptk-hint${o.disabled ? ' dim' : ''}`}>{o.need > 0 ? pct(o.need) : 'nur bei Ausfall'}</span>
          </button>
        ))}
        <button className="ptk-topic ptk-back" onClick={onBack}><span className="ptk-say">Zurück zu den Gesprächsthemen</span><span className="ptk-hint dim" /></button>
        {Array.from({ length: Math.max(0, lines - opts.length - 1) }, (_, i) => <div key={i} className="ptk-ruled" />)}
      </div>
    );
  }
  const dir = roleIdx(choice.to) > roleIdx(p.role.r) ? 'up' : 'down';
  const opts = roleReasonOptions(g, pid, choice.to);
  return (
    <div className="ptk-topics">
      <div className="ptk-topics-h"><span>Begründung für {ROLE_DEF[choice.to].label}</span><span>Einschätzung</span></div>
      {opts.map((o) => (
        <button key={o.key} className={`ptk-topic${choice.reason === o.key ? ' on' : ''}`} disabled={disabled} aria-pressed={choice.reason === o.key}
          onClick={() => onChoice({ to: choice.to, reason: o.key })}>
          <span className="ptk-say">{o.label}</span>
          <span className="ptk-hint">{o.key === 'vertrauen' ? '' : `${o.judge.word} · `}{chanceWord(o.chance, dir)}</span>
        </button>
      ))}
      <button className="ptk-topic ptk-back" onClick={() => onChoice({})}><span className="ptk-say">Anderen Kaderstatus wählen</span><span className="ptk-hint dim" /></button>
      {Array.from({ length: Math.max(0, lines - opts.length - 1) }, (_, i) => <div key={i} className="ptk-ruled" />)}
    </div>
  );
}

/** Hinweistext unter der Auswahl. */
export function roleChoiceNote(g: Game, pid: string, choice: RoleChoice): string {
  const p = g.players[pid];
  if (!p?.role) return '';
  if (!choice.to) return `Jetzt ${ROLE_DEF[p.role.r].label}. Ein höherer Kaderstatus ist eine Zusage (wird am Saisonende geprüft), einen niedrigeren legst du fest – wie er sie aufnimmt, hängt von Charakter, Glaubwürdigkeit und deiner Begründung ab.`;
  const o = roleReasonOptions(g, pid, choice.to).find((x) => x.key === choice.reason);
  if (!o) return `${ROLE_DEF[choice.to].desc} Wähle die Begründung – er prüft, ob sie stimmt.`;
  return `„${o.say}“ ${o.judge.fact}`;
}

/** Satz, den der Trainer sagt. */
export function roleChoiceSay(g: Game, pid: string, choice: RoleChoice): string {
  if (!choice.to || !choice.reason) return '';
  const o = roleReasonOptions(g, pid, choice.to).find((x) => x.key === choice.reason);
  return `Ab sofort bist du ${ROLE_DEF[choice.to].label}. ${o?.say ?? ''}`.trim();
}
