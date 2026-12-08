// =============================================================================
// Kalender › Planungs-Popup (Wunsch Pascal 12/2026): öffnet sich aus einer der acht Kacheln rechts
// (PlanBoxes.tsx). Feste Größe (`modal modal-xl` + `mx-head`/`mx-body`/`mx-foot`, CSS 28-calplan.css),
// Inhalt je Art in plans/*.tsx: Freundschaftsspiel, Trainingslager (geführter Planer), Teambuilding,
// Benefizspiel, Abschiedsspiel, Jugendsichtungstag, Sponsorentermin, Fanclubbesuche, Sommertournee, Weihnachtsfeier.
// =============================================================================
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { modalHost } from '../../../ui/modalHost';
import type { PlanKind } from './PlanBoxes';
import type { CampWindowInfo } from './planInfo';
import { BenefitPane } from './plans/BenefitPane';
import { CampWizard } from './plans/CampWizard';
import { FanVisitPane } from './plans/FanVisitPane';
import { FarewellPane } from './plans/FarewellPane';
import { FriendlyPane } from './plans/FriendlyPane';
import type { PaneProps } from './plans/planParts';
import { SponsorPane } from './plans/SponsorPane';
import { TeamPane } from './plans/TeamPane';
import { TourPane } from './plans/TourPane';
import { XmasPane } from './plans/XmasPane';
import { YouthDayPane } from './plans/YouthDayPane';

const TITLE: Record<PlanKind, [string, string]> = {
  friendly: ['Kalender · Planen', 'Freundschaftsspiel planen'],
  camp: ['Kalender · Planen', 'Trainingslager planen'],
  teambuilding: ['Kalender · Planen', 'Teambuilding planen'],
  benefit: ['Kalender · Planen', 'Benefizspiel planen'],
  farewell: ['Kalender · Planen', 'Abschiedsspiel planen'],
  youthday: ['Kalender · Planen · 1× im Jahr', 'Jugendsichtungstag'],
  sponsorday: ['Kalender · Planen · 1× pro Saison', 'Sponsorentermin'],
  fanvisit: ['Kalender · Planen', 'Fanclubbesuche'],
  tour: ['Kalender · Planen · 1× pro Saison', 'Sommertournee'],
  xmas: ['Kalender · Planen · 1× pro Saison', 'Weihnachtsfeier'],
};

type Props = PaneProps & { kind: PlanKind; windows: CampWindowInfo[]; onBooked: (text: string) => void; onCampPage: () => void };

export function PlanModal(p: Props) {
  const { kind, onClose } = p;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const [sub, title] = TITLE[kind];
  return createPortal(
    <div className="modal-overlay cpl-overlay" onClick={onClose}>
      <div className={`modal modal-xl cpl-modal cpl-${kind}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head cpl-head">
          <div><div className="mx-sub">{sub}</div><h2>{title}</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        {kind === 'camp' ? <CampWizard {...p} />
          : kind === 'friendly' ? <FriendlyPane {...p} />
            : kind === 'teambuilding' ? <TeamPane {...p} />
              : kind === 'benefit' ? <BenefitPane {...p} />
                : kind === 'farewell' ? <FarewellPane {...p} />
                  : kind === 'youthday' ? <YouthDayPane {...p} />
                    : kind === 'sponsorday' ? <SponsorPane {...p} />
                      : kind === 'tour' ? <TourPane {...p} />
                        : kind === 'xmas' ? <XmasPane {...p} />
                      : <FanVisitPane {...p} />}
      </div>
    </div>,
    modalHost(),
  );
}
