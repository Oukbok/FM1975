// Aktionsleiste unten im Spielerprofil (Wunsch Pascal 12/2026, Mockup 10): zweizeilige Knöpfe mit
// Symbol, Titel und kurzer Erklärung, im Raster der Kacheln darüber (5 Spalten, gleiche Breite).
// Nur Aktionen, die für diesen Spieler passen – Spielergespräch (views/squad/talk/, öffnet
// über talkOpen.ts und schließt das Profil – Wunsch Pascal: Aktion wechselt zur neuen Ansicht),
// Vertrag verlängern, Transferliste (eigener Kader), Transferverhandlung (fremde Spieler),
// Leihe (eigene Spieler zur Leihe anbieten bzw. fremde ausleihen, game/loanMarket.ts/loanTalks.ts),
// Vereinsprofil. Nicht passende Knöpfe bleiben sichtbar, aber gesperrt (Tooltip sagt warum).
import { useState } from 'react';
import { openPlayerTalk } from '../../views/squad/talk/talkOpen';
import type { Player } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { startTalk } from '../../game/transferTalks';
import { toggleLoanListed } from '../../game/loanMarket';
import { startLoanTalk } from '../../game/loanTalks';
import { materializeWorldPlayer } from '../../game/worldPool';
import Icon from '../Icon';
import { utcDate } from './shared';
import { openContractScreen } from '../../screens/contract/contractOpen';
import type { IconName } from '../iconPaths';

interface Act { key: string; icon: IconName; label: string; sub: string; tip?: string; run?: () => void; on?: boolean }

export default function ActionBar({ p, onChange }: { p: Player; onChange: () => void }) {
  const api = useClubProfile();
  const g = api?.game;
  const [note, setNote] = useState<string | null>(null);
  if (!g) return null;
  const mine = p.clubId === g.managedClubId;
  const own = mine && !p.isYouth && !!g.players[p.id];
  const foreign = !mine && !p.isYouth && !!g.players[p.id];
  const changed = () => { api?.onChange?.(); onChange(); };
  const club = g.clubs[p.clubId];

  const acts: Act[] = [];
  if (own) {
    acts.push({ key: 'talk', icon: 'talk', label: 'Spielergespräch', sub: 'Moral, Rolle, Versprechen', run: () => openPlayerTalk(p.id) });
    acts.push({ key: 'contract', icon: 'contracts', label: 'Vertrag verlängern', sub: `läuft bis ${utcDate(p.contract?.expiryDate)}`,
      run: () => openContractScreen({ kind: 'renew', pid: p.id }) });
    acts.push({
      key: 'list', icon: 'transfers', on: p.transferListed,
      label: p.transferListed ? 'Von der Transferliste' : 'Auf die Transferliste',
      sub: p.transferListed ? 'steht zum Verkauf' : 'für Angebote freigeben',
      run: () => { p.transferListed = !p.transferListed; changed(); },
    });
    acts.push({
      key: 'loan', icon: 'swap', on: !!p.loanListed,
      label: p.loanListed ? 'Nicht mehr verleihen' : 'Zur Leihe anbieten',
      sub: p.loan ? 'ist selbst nur ausgeliehen' : p.loanListed ? 'wird zur Leihe angeboten' : 'Spielpraxis woanders',
      run: p.loan ? undefined : () => { const e = toggleLoanListed(g, p.id); setNote(e); changed(); },
    });
  }
  if (foreign) {
    acts.push({
      key: 'deal', icon: 'negotiations', label: 'Transferverhandlung', sub: `mit ${club?.name ?? 'dem Verein'} verhandeln`,
      run: () => {
        if (!g.players[p.id]) materializeWorldPlayer(g, p.id);
        const r = startTalk(g, p.id);
        if (typeof r === 'string') { setNote(r); return; }
        setNote(null); changed(); openContractScreen({ kind: 'transfer', talkId: r.id });
      },
    });
    acts.push({
      key: 'loan', icon: 'swap', label: 'Leihe anfragen', sub: p.loan ? 'ist selbst nur ausgeliehen' : 'am Verhandlungstisch',
      run: p.loan ? undefined : () => {
        const r = startLoanTalk(g, p.id);
        if (typeof r === 'string') { setNote(r); return; }
        setNote(null); changed(); openContractScreen({ kind: 'loan', talkId: r.id });
      },
    });
  }
  acts.push({ key: 'club', icon: 'shield', label: 'Vereinsprofil', sub: club?.name ?? '—', run: api?.canOpen(p.clubId) ? () => api.open(p.clubId) : undefined });

  return (
    <div className="pp3-actbar">
      {note && <span className="pp3-actnote" role="status">{note}</span>}
      {acts.map((a) => (
        <button key={a.key} type="button" className={`pp3-act2${a.on ? ' on' : ''}`} disabled={!a.run} onClick={a.run} title={a.tip}>
          <Icon name={a.icon} size={18} />
          <b>{a.label}</b>
          <small>{a.sub}</small>
        </button>
      ))}
    </div>
  );
}
