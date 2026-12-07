// =============================================================================
// Wechsel-/Taktik-Bildschirm des Textmodus (Vorbild EA, Halbzeit-Bildschirm):
// öffnet sich zur Halbzeit, über „Wechsel / Taktik“ oder wenn eine Option das
// Spiel anhält. Reiter Aufstellung | Halbzeitansprache | Spielergespräche.
// Alle Änderungen sind ein Entwurf und gelten erst mit „Bestätigen“.
// =============================================================================
import { useState } from 'react';
import ClubCrest from '../../../components/ClubCrest';
import Icon from '../../../components/Icon';
import type { MatchSim } from '../../../engine/match/sim';
import type { Side } from '../../../engine/match/types';
import { MENTALITY_LABEL, type Mentality } from '../../../engine/match/types';
import { InfoTip } from '../../../ui/InfoTip';
import { applyDraft, changeFormation, draftDiff, draftTeamStrength, initialDraft, moveSlot, positionAt, swap, type Draft } from './draft';
import { PlayerTable } from './PlayerTable';
import { FormationPick, SystemPitch } from './SystemPitch';
import { DashBox, DashPage } from '../../../ui/DashPage';
import { getFormation } from '../../../data/formations';
import { HalftimeTalk, PlayerTalks } from './TalkTabs';
import { TacticPane } from './MatchTactics';
import Select from '../../../ui/Select';
import PlayerAvatar from '../../../components/PlayerAvatar';
import { DndGhost, useDnd } from '../useDnd';
import { StopNotice } from './StopNotice';
import type { StopReason } from '../board/stops';

export type ChangesTab = 'aufstellung' | 'ansprache' | 'gespraeche';

export function ChangesScreen({ sim, side, reason, halftime, initialTab, initialPane, autoSubs, onAutoSubs, onConfirm, onCancel, onPlayer }: {
  sim: MatchSim; side: Side; reason: StopReason | null; halftime: boolean;
  initialTab?: ChangesTab; initialPane?: 'system' | 'taktik';
  autoSubs: boolean; onAutoSubs: (v: boolean) => void;
  /** Entwurf anwenden (läuft über act → wird erzählt) und weiter. */
  onConfirm: (apply: () => void) => void;
  onCancel: () => void;
  onPlayer: (id: string) => void;
}) {
  const [d, setD] = useState<Draft>(() => initialDraft(sim, side));
  const [tab, setTab] = useState<ChangesTab>(initialTab ?? 'aufstellung');
  const [pane, setPane] = useState<'system' | 'taktik'>(initialPane ?? 'system');
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const t = sim.team(side);
  const H = sim.home.club, A = sim.away.club;
  const [hs, as] = sim.score();
  const upd = (f: (x: Draft) => void) => setD((x) => { const n = { ...x, tactics: { ...x.tactics }, talks: { ...x.talks } }; f(n); return n; });
  const doSwap = (a: string, b: string) => {
    const n = { ...d, map: { ...d.map } };
    const err = swap(sim, side, n, a, b);
    setMsg(err);
    if (!err) setD(n);
    setSel(null);
  };
  const pick = (key: string) => {
    if (!sel) { setSel(key); setMsg(null); return; }
    if (sel === key) { setSel(null); return; }
    doSwap(sel, key);
  };
  // Ziehen & Ablegen über Liste, Spielfeld und Bank hinweg.
  const fieldKeys = new Set(d.slots.map((x) => d.map[x.id] ?? `slot:${x.id}`));
  /** Zeigerlage → % des Spielfelds im Spielsystem. */
  const fieldPct = (cx: number, cy: number) => {
    const r = document.querySelector('.tm-sys-board .lu-field')?.getBoundingClientRect();
    return r && r.width ? { x: ((cx - r.left) / r.width) * 100, y: ((cy - r.top) / r.height) * 100 } : null;
  };
  const { drag, down } = useDnd((a, b, cx, cy) => {
    if (b === 'pitch') {
      const at = fieldPct(cx, cy);
      if (!at) return;
      const n = { ...d, slots: d.slots };
      const err = moveSlot(n, a, at.x, at.y);
      setMsg(err); if (!err) setD(n);
      setSel(null);
      return;
    }
    if (b === 'bench') { if (fieldKeys.has(a)) setMsg('Auf die Bank nur per Wechsel: zieh den Spieler direkt auf den Bankspieler, der für ihn kommt.'); return; }
    doSwap(a, b);
  });
  const ghost = drag ? sim.players[drag.key] : undefined;
  const { ins } = draftDiff(sim, side, d);
  const left = sim.subsLeft(t) - ins.length;
  const minute = sim.phase === 'halftime' ? 'Halbzeit' : `${sim.minute}${sim.stoppage ? `+${sim.stoppage}` : ''}. Spielminute`;
  const gk = d.slots.find((s) => s.position === 'TW');
  const gkWarn = gk && d.map[gk.id] && sim.players[d.map[gk.id]]?.naturalPosition !== 'TW';

  return (
    <div className="tm-cs" role="dialog" aria-label="Wechsel und Taktik">
      <div className="tm-cs-top">
        <ClubCrest club={t.club} size={44} />
        <span className="tm-cs-title">{t.club.name}, {sim.phase === 'halftime' ? 'Halbzeit' : 'Spielunterbrechung'}</span>
        <div className="tm-cs-score">
          <ClubCrest club={H} size={64} />
          <span className="tm-cs-tn">{H.name}</span>
          {/* Spielminute zentral unter dem Ergebnis (Wunsch Pascal) */}
          <div className="tm-cs-sc">
            <b>{hs}:{as}</b>
            <span className="tm-cs-min"><Icon name="hourglass" size={24} /> {minute}</span>
          </div>
          <span className="tm-cs-tn">{A.name}</span>
          <ClubCrest club={A} size={64} />
        </div>
        <button type="button" className="tm-cs-x" aria-label="Schließen ohne Änderungen" onClick={onCancel}><span aria-hidden>×</span></button>
      </div>

      <div className="tm-cs-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'aufstellung'} className={tab === 'aufstellung' ? 'on' : ''} onClick={() => setTab('aufstellung')}>Aufstellung</button>
        {halftime && <button role="tab" aria-selected={tab === 'ansprache'} className={tab === 'ansprache' ? 'on' : ''} onClick={() => setTab('ansprache')}>Halbzeitansprache</button>}
        <button role="tab" aria-selected={tab === 'gespraeche'} className={tab === 'gespraeche' ? 'on' : ''} onClick={() => setTab('gespraeche')}>Spielergespräche</button>
        {reason ? <StopNotice reason={reason} /> : halftime && <StopNotice reason={{ kind: 'halftime', text: 'Zeit für die Kabinenansprache' }} />}
      </div>

      <div className="tm-cs-body">
        {/* Wunsch Pascal: bis auf die Farben genau wie Aufstellung › Aufstellung – Kader | Aufstellung |
            rechte Spalte (System & Aufstellung, Taktik, Wechsel & Hinweise). */}
        {tab === 'aufstellung' && (
          <DashPage className="lu-page tm-lu">
            <DashBox title="Kader" rows={2} flush right={`${t.players.length} Spieler`}>
              <PlayerTable sim={sim} side={side} d={d} sel={sel} drag={drag} down={down} onPick={pick} onPlayer={onPlayer} />
            </DashBox>
            <DashBox title={pane === 'taktik' ? 'Taktik' : 'Aufstellung'} rows={2} className="lu-box" right={getFormation(d.formation).label}>
              {pane === 'system'
                ? <SystemPitch sim={sim} side={side} d={d} sel={sel} drag={drag} down={down} onPick={pick} />
                : <TacticPane sim={sim} side={side} d={d} onMentality={(m) => upd((x) => { x.mentality = m; })}
                    onTactic={(p) => upd((x) => { x.tactics = { ...x.tactics, ...p }; })} />}
            </DashBox>
            <div className="lu-right">
              <DashBox title="System & Aufstellung" info="formation" className="lu-opt-box">
                <div className="lu-opts">
                  <FormationPick sim={sim} d={d} onFormation={(id) => upd((x) => { changeFormation(sim, side, x, id); })} />
                  <div className="lu-opt-row">
                    <button type="button" className={`dchip ${pane === 'taktik' ? 'on' : ''}`} onClick={() => setPane(pane === 'taktik' ? 'system' : 'taktik')}>
                      {pane === 'taktik' ? 'Spielsystem zeigen' : 'Taktik öffnen'}
                    </button>
                    <button type="button" className="dchip" onClick={() => { setD(initialDraft(sim, side)); setSel(null); setMsg(null); }}>Zurücksetzen</button>
                  </div>
                </div>
              </DashBox>
              <DashBox title="Taktik" right={MENTALITY_LABEL[d.mentality]}>
                <div className="tm-lu-kv"><span>Mannschaftsstärke <InfoTip k="mannschaftsstaerke" /></span><b>{draftTeamStrength(sim, side, d)}</b></div>
                <label className="tm-lu-kv tm-cs-ment"><span>Ausrichtung</span><Select value={d.mentality} onChange={(v) => upd((x) => { x.mentality = Number(v) as Mentality; })} aria-label="Ausrichtung">
                  {([-2, -1, 0, 1, 2] as Mentality[]).map((m) => <option key={m} value={m}>{MENTALITY_LABEL[m]}</option>)}
                </Select></label>
                <div className="tm-lu-note">Anweisungen, Rollen und Einzelanweisungen änderst du über „Taktik öffnen“ – sie gelten nur in diesem Spiel.</div>
              </DashBox>
              <DashBox title="Wechsel & Hinweise" right={<span>Verbleibende Wechsel: <b className="tm-cs-left-n">{Math.max(0, left)}</b></span>}>
                <div className="tm-lu-kv"><span>Auswechslungen</span>
                  <span className="tm-cs-auto">
                    <label className="tm-radio"><input type="radio" checked={!autoSubs} onChange={() => onAutoSubs(false)} /> Manuell</label>
                    <label className="tm-radio"><input type="radio" checked={autoSubs} onChange={() => onAutoSubs(true)} /> Co-Trainer</label>
                  </span>
                </div>
                <div className="dsec">Hinweise</div>
                <div className={`tm-cs-msg ${msg || gkWarn ? 'warn' : ''}`}>
                  {msg ?? (gkWarn ? 'Im Tor steht kein Torwart.' : sel ? 'Jetzt den Spieler wählen, mit dem getauscht wird – oder einfach ziehen.' : ins.length ? `${ins.length} Wechsel geplant.` : 'Klick wählt einen Spieler, ein zweiter Klick tauscht. Ziehen geht in der Liste, auf dem Feld und auf der Bank.')}
                </div>
              </DashBox>
            </div>
          </DashPage>
        )}
        {tab === 'ansprache' && <HalftimeTalk sim={sim} side={side} d={d} onChange={(v) => upd((x) => { x.talk = v; })} />}
        {tab === 'gespraeche' && <PlayerTalks sim={sim} side={side} d={d} onChange={(id, k) => upd((x) => { if (k) x.talks[id] = k; else delete x.talks[id]; })} />}
      </div>

      <DndGhost drag={drag}>{ghost && <><PlayerAvatar player={ghost} club={t.club} size={54} /><span>{ghost.lastName}</span>
        {drag?.over === 'pitch' && (() => { const at = fieldPct(drag.x, drag.y); return at ? <span className="lu-live-pos">{positionAt(at.x, at.y)}</span> : null; })()}</>}</DndGhost>
      <div className="tm-cs-foot">
        <span className="tm-dim">{ins.length ? `${ins.length} Wechsel geplant. ` : ''}Änderungen gelten erst mit „Bestätigen“.</span>
        <button type="button" className="ms-btn ghost" onClick={onCancel}>Abbrechen</button>
        <button type="button" className="b3 b3-primary tm-cs-ok" onClick={() => onConfirm(() => applyDraft(sim, side, d))}>
          <Icon name="play" size={22} /> Bestätigen
        </button>
      </div>
    </div>
  );
}
