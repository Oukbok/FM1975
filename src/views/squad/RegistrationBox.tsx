// =============================================================================
// KADER › KADER: Box „Registrierung“ (Wunsch Pascal; ersetzt die Box „Verfügbarkeit“)
// -----------------------------------------------------------------------------
// Je Wettbewerb eine Zeile mit Status (offen/gemeldet/Fehler), Frist und Knopf →
// Popup `RegistrationModal`. Unten knapp die Ausfälle und wenig Frische (früher eigene Box).
// Logik: game/registrationComps.ts.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { regRows, type CompKey } from '../../game/registrationComps';
import { homeRules } from '../../engine/registration';
import { DashBox } from '../../ui/DashPage';
import { RegistrationModal } from './RegistrationModal';

const fmtDate = (d: string | null) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : '–');

export function RegistrationBox({ g, onChange, onPick }: { g: Game; onChange?: () => void; onPick?: (id: string) => void }) {
  const [open, setOpen] = useState<CompKey | null>(null);
  const rows = regRows(g);
  const club = g.clubs[g.managedClubId];
  const all = club.playerIds.map((id) => g.players[id]).filter(Boolean) as Player[];
  const out = all.filter((x) => x.availability === 'injured' || x.suspensionMatches > 0);
  const tired = all.filter((x) => (x.frische ?? 100) < 80).sort((a, b) => (a.frische ?? 100) - (b.frische ?? 100));
  const openCount = rows.filter((r) => r.status !== 'gemeldet').length;
  const today = g.calendar.currentDate;
  return (
    <DashBox title="Registrierung" icon="dashKader" info="registrierung" right={openCount ? `${openCount} offen` : 'alles gemeldet'} className="rgb-box">
      <div className="rgb-rows">
        {rows.map((r) => {
          const soon = r.status === 'offen' && r.deadline && r.deadline >= today;
          return (
            <div key={r.key} className={`rgb-row ${r.status}`} data-comp={r.key}>
              <div className="rgb-main">
                <span className="rgb-name">{r.label}</span>
                <span className="rgb-sub">{r.sub}</span>
              </div>
              <span className={`rgb-st ${r.status}`}>{r.statusText}</span>
              <span className="rgb-dl" title="Meldefrist">{soon ? `Frist ${fmtDate(r.deadline)}` : r.max != null ? `${r.count}/${r.max}` : `${r.count} Sp.`}</span>
              <button className={`b3 ${r.status !== 'gemeldet' ? 'b3-primary' : ''}`} onClick={() => setOpen(r.key)}>{r.status === 'offen' ? 'Melden' : 'Ansehen'}</button>
            </div>
          );
        })}
      </div>
      <div className="rgb-rule"><b>Regel der Saison</b>{homeRules(Number(g.season.slice(0, 4))).text}</div>
      <div className="rgb-avail">
        <div className="rgb-av-line"><b>Ausfälle</b>
          {out.length ? out.slice(0, 4).map((x) => (
            <button key={x.id} className="rgb-pl red" onClick={() => onPick?.(x.id)} data-pid={x.id}>
              {x.lastName} ({x.availability === 'injured' ? `${x.injury?.daysRemaining} T.` : `${x.suspensionMatches} Sp.`})
            </button>
          )) : <span className="muted">keine</span>}
          {out.length > 4 && <span className="muted">+{out.length - 4}</span>}
        </div>
        <div className="rgb-av-line"><b>Wenig Frische</b>
          {tired.length ? tired.slice(0, 4).map((x) => (
            <button key={x.id} className="rgb-pl" onClick={() => onPick?.(x.id)} data-pid={x.id}>{x.lastName} ({Math.round(x.frische ?? 100)})</button>
          )) : <span className="muted">alle ausgeruht</span>}
          {tired.length > 4 && <span className="muted">+{tired.length - 4}</span>}
        </div>
      </div>
      {open && <RegistrationModal g={g} comp={open} onClose={() => setOpen(null)} onChange={onChange} />}
    </DashBox>
  );
}
