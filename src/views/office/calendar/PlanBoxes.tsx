// Kalender › rechte Spalte (Wunsch Pascal 12/2026): vier Boxen zum Planen – Trainingslager, Teambuilding,
// Freundschaftsspiel, Hallenturnier. Keine fertigen Vorschläge: „Planen“ öffnet das Popup (PlanModal.tsx),
// dort werden Ziel, Termin, Dauer und Kosten festgelegt. Schon Geplantes steht in der Box, mit Storno.
import type { ReactNode } from 'react';
import Icon from '../../../components/Icon';
import type { IconName } from '../../../components/iconPaths';
import type { PlannedActivity } from '../../../data/activities';
import { campDestination } from '../../../data/campDestinations';
import type { IndoorTournament } from '../../../game/winterShared';
import { fmtCompactDM } from '../../../ui/format';
import { type CampWindowInfo, inDays, rangeLabel, shortDay } from './planInfo';

export type PlanKind = 'camp' | 'teambuilding' | 'friendly' | 'indoor';

function Box({ kind, photo, icon, kicker, title, desc, children, action, disabled, onOpen }: {
  kind: PlanKind; photo: string | null; icon: IconName; kicker: string; title: string; desc: string;
  children?: ReactNode; action: string; disabled?: boolean; onOpen: (k: PlanKind) => void;
}) {
  return (
    <div className={`calx-card calx-box-${kind}`}>
      {photo ? <div className="calx-ph" style={{ backgroundImage: `url('${photo}')` }} /> : <div className="calx-ph calx-ph-ic"><Icon name={icon} size={36} /></div>}
      <div className="calx-cb">
        <span className="calx-k">{kicker}</span>
        <b className="calx-ct">{title}</b>
        <span className="calx-why">{desc}</span>
        <div className="calx-state">{children}</div>
        <div className="calx-foot">
          <button className="b3 b3-primary" disabled={disabled} onClick={() => onOpen(kind)}>{action}</button>
        </div>
      </div>
    </div>
  );
}

const Row = ({ main, sub, act }: { main: string; sub?: string; act?: ReactNode }) => (
  <span className="calx-srow"><span><b>{main}</b>{sub && <i>{sub}</i>}</span>{act}</span>
);

export function PlanBoxes({ today, photos, camps, planned, indoor, indoorNote, msg, onOpen, onCancel, onCampPage }: {
  today: string; photos: Record<PlanKind, string | null>; camps: CampWindowInfo[]; planned: PlannedActivity[];
  indoor: IndoorTournament[]; indoorNote: string; msg: string | null;
  onOpen: (k: PlanKind) => void; onCancel: (id: string) => void; onCampPage: () => void;
}) {
  const actRows = (type: 'teambuilding' | 'friendly') => {
    const list = planned.filter((a) => a.type === type && a.endDate >= today).slice(0, 2);
    if (!list.length) return <span className="calx-none">Noch nichts geplant.</span>;
    return list.map((p) => {
      const running = p.startDate <= today;
      return <Row key={p.id} main={p.startDate === p.endDate ? shortDay(p.startDate) : `${shortDay(p.startDate)} – ${shortDay(p.endDate)}`}
        sub={`${running ? 'läuft' : inDays(today, p.startDate)}${p.cost > 0 ? ` · ${fmtCompactDM(p.cost)}` : ''}`}
        act={!running ? <button className="b3 b3-s" onClick={() => onCancel(p.id)}>Stornieren</button> : undefined} />;
    });
  };
  const openCamp = camps.find((c) => !c.booked);
  const ownIndoor = indoor.filter((t) => !t.done && t.date >= today);
  const openInv = ownIndoor.filter((t) => t.own === null).length;

  return (
    <div className="calx-side">
      <div className="calx-head"><span>Planen</span></div>
      {msg && <div className="calx-msg">{msg}</div>}
      <Box kind="camp" photo={photos.camp} icon="weather" kicker="Mehrere Tage · Winterpause und Sommer" title="Trainingslager"
        desc="Ziel, Termin, Dauer und Schwerpunkt wählen." action="Planen" disabled={!openCamp} onOpen={onOpen}>
        {camps.map((c) => c.booked
          ? <Row key={c.season} main={`${campDestination(c.booked.destId)?.name ?? c.booked.destId}`} sub={`${rangeLabel(c.booked.start, c.booked.end)} · gebucht`}
              act={<button className="b3 b3-s" onClick={onCampPage}>Ansehen</button>} />
          : <Row key={c.season} main={c.season === 'winter' ? 'Winterpause' : 'Sommervorbereitung'} sub={`${rangeLabel(c.from, c.to)} · frei`} />)}
        {!camps.length && <span className="calx-none">Gerade kein Fenster offen.</span>}
      </Box>
      <Box kind="teambuilding" photo={photos.teambuilding} icon="talk" kicker="Ein bis zwei Tage" title="Teambuilding"
        desc="Ein gemeinsamer Abend oder Ausflug für Moral und Form." action="Planen" onOpen={onOpen}>
        {actRows('teambuilding')}
      </Box>
      <Box kind="friendly" photo={photos.friendly} icon="matchball" kicker="Ein Tag · freier Termin" title="Freundschaftsspiel"
        desc="Spielpraxis für die Ersatzspieler und ein Erlös an der Kasse." action="Planen" onOpen={onOpen}>
        {actRows('friendly')}
      </Box>
      <Box kind="indoor" photo={photos.indoor} icon="trophy" kicker="Winterpause" title="Hallenturnier"
        desc="Einladungen der Veranstalter annehmen oder absagen." action={openInv ? `Einladungen (${openInv})` : 'Ansehen'} disabled={!ownIndoor.length} onOpen={onOpen}>
        {ownIndoor.slice(0, 2).map((t) => <Row key={t.id} main={t.kind === 'masters' || t.kind === 'abroad' ? t.name : t.city}
          sub={`${shortDay(t.date)} · ${t.own === null ? 'Einladung offen' : t.own === 'decline' ? 'abgesagt' : 'zugesagt'}`} />)}
        {!ownIndoor.length && <span className="calx-none">{indoorNote}</span>}
      </Box>
    </div>
  );
}
