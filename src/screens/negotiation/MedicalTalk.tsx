// =============================================================================
// VERHANDLUNGSTISCH — Schritt „Medizincheck“ zwischen Verein und Spieler (Wunsch Pascal 12/2026).
// Links der Spieler, in der Mitte der Befund deines Stabs (Methode der Epoche, Zeilen mit
// Ampel-Signal nur für echte Befunde, Gesamturteil als Stempel), rechts Gespräch und Ablöse.
// Entscheidung im Fuß: abbrechen, Ablöse nachverhandeln (einmal, bei bedenklichem Befund)
// oder weiter zum Spielergespräch. Logik: game/medicalCheck.ts.
// =============================================================================
import { useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import PlayerAvatar from '../../components/PlayerAvatar';
import PosBadge from '../../components/PosBadge';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import { utcDate } from '../../components/player/shared';
import {
  acceptMedical, canRenegotiate, ensureMedical, MED_TIER_LABEL, renegotiateAfterMedical, RISK_WORD, type MedicalReport,
} from '../../game/medicalCheck';
import type { Game } from '../../game/state';
import { cancelTalk, sellerOf, type TransferTalk } from '../../game/transferTalks';
import { fmtPrice } from '../../ui/format';
import { NegCard, NegFrame, type NegStep } from './NegFrame';
import { Row, TalkLog } from './NegParts';

const STAMP: Record<MedicalReport['risk'], string> = { 0: 'Tauglich', 1: 'Tauglich', 2: 'Bedenken', 3: 'Abgeraten' };

export function MedicalTalk({ g, talk: t, onClose, onChange, onNext, steps }: {
  g: Game; talk: TransferTalk; onClose: () => void; onChange: () => void; onNext: () => void; steps: NegStep[];
}) {
  const [, force] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const r = ensureMedical(g, t);
  const p = g.players[t.playerId];
  const seller = sellerOf(g, t.sellerId);
  if (!r || !p) return null;
  const refresh = () => { force((x) => x + 1); onChange(); };
  const go = () => { acceptMedical(t); onChange(); onNext(); };
  const renego = () => { setNote(renegotiateAfterMedical(g, t)); refresh(); };
  const cancel = () => { cancelTalk(g, t.id); refresh(); onClose(); };
  const renegoDone = r.ack === 'renego';
  const fee = t.pkg?.fee ?? 0;
  return (
    <NegFrame kind="medical" info="medizincheck" onClose={onClose} steps={steps}
      context={<>Transfer · {p.fullName}{seller ? ` · ${seller.name}` : ''}</>}
      foot={<>
        <div className={`vt-notice${r.risk >= 2 && !renegoDone ? ' bad' : ''}`} aria-live="polite">
          {note ?? (r.risk >= 2 ? 'Der Befund ist bedenklich. Du kannst trotzdem weitermachen, die Ablöse nachverhandeln oder abbrechen.' : 'Der Arzt hat nichts Ernstes gefunden. Weiter zum Gespräch mit dem Spieler.')}
        </div>
        <div className="vt-actions">
          <button type="button" className="b3 b3-l vt-cancel" onClick={cancel}>Transfer abbrechen</button>
          {canRenegotiate(t) && <button type="button" className="b3 b3-l vt-renego" onClick={renego}>Ablöse nachverhandeln</button>}
          <button type="button" className="b3 b3-l b3-primary vt-send" onClick={go}><span>Weiter zum Spielergespräch</span><Icon name="navNext" size={18} /></button>
        </div>
      </>}>
      <aside className="vt-left">
        <NegCard title="Der Spieler" className="vt-who">
          <div className="vt-subject vt-med-subject">
            <PlayerAvatar player={p} club={seller} size={104} priority />
            <div>
              <div className="vt-subject-n"><PlayerLink id={p.id} mark={false}>{p.fullName}</PlayerLink></div>
              <div className="vt-who-sub"><PosBadge p={p} single /><span>{p.age} Jahre</span></div>
              {seller && <div className="vt-who-sub vt-med-club"><ClubCrest club={seller} size={26} /><span>{seller.name}</span></div>}
            </div>
          </div>
          <h4 className="vt-h">Untersuchung</h4>
          <Row k="Am">{utcDate(r.d)}</Row>
          <Row k="Durch">{r.by}</Row>
          <Row k="Verfahren">{MED_TIER_LABEL[r.tier]}</Row>
          <p className="vt-med-method">{r.method}</p>
          {r.blind && <p className="vt-med-blind">{r.blind}</p>}
          <div className={`vt-med-stamp risk-${r.risk}`}><span>{STAMP[r.risk]}</span></div>
        </NegCard>
      </aside>
      <div className="vt-mid vt-med-mid">
        <NegCard title="Befund" className="vt-med-card" right={RISK_WORD[r.risk]}>
          <div className="vt-med sb-keep">
            <ol className="vt-med-lines">
              {r.lines.map((l, i) => (
                <li key={i} className={`vt-med-line ${l.flag}`}>
                  <span className="vt-med-k">{l.k}</span>
                  <span className="vt-med-v">{l.v}</span>
                  <span className="vt-med-f" aria-label={l.flag === 'ok' ? 'unauffällig' : l.flag === 'warn' ? 'auffällig' : 'bedenklich'}>
                    <Icon name={l.flag === 'ok' ? 'check' : l.flag === 'warn' ? 'info' : 'warn'} size={20} />
                  </span>
                </li>
              ))}
            </ol>
            <h4 className="vt-h vt-med-fileh">Krankenakte {r.tier >= 2 ? '(fünf Jahre)' : '(was bekannt ist)'}</h4>
            {r.file && r.file.length > 0 ? (
              <ol className="vt-med-file">
                {r.file.map(([d, name, days, re], i) => (
                  <li key={i}><span>{utcDate(d)}</span><span>{name}{re ? ' (Rückfall)' : ''}</span><b>{days} Tage</b></li>
                ))}
              </ol>
            ) : <p className="vt-med-empty">{r.tier >= 2 ? 'Keine Ausfälle über eine Woche in den letzten fünf Jahren.' : 'Nichts bekannt.'}</p>}
          </div>
        </NegCard>
      </div>
      <div className="vt-side vt-med-side">
        <NegCard title="Gespräch" className="vt-logcard">
          <TalkLog lines={t.log.map((l) => ({ who: l.who, text: l.text }))} names={{ du: 'Du', verein: seller?.shortName ?? seller?.name ?? 'Verein', spieler: p.lastName, berater: 'Berater' }} />
        </NegCard>
        <NegCard title="Auswirkung" className="vt-impact">
          {t.freeAgent ? <Row k="Ablöse">ablösefrei</Row> : <Row k="Vereinbarte Ablöse" strong>{fmtPrice(fee)}</Row>}
          <Row k="Nachverhandlung">{renegoDone ? (r.renego ? 'Ablöse gesenkt' : 'abgelehnt') : canRenegotiate(t) ? 'möglich (ein Versuch)' : 'nicht nötig'}</Row>
          <Row k="Vertrag bis">{utcDate(p.contract.expiryDate)}</Row>
        </NegCard>
      </div>
    </NegFrame>
  );
}
