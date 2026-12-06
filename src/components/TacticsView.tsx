// =============================================================================
// TAKTIK (Aufstellung › Taktik) – Aufbau nach der mit Pascal abgestimmten Vorlage
// -----------------------------------------------------------------------------
// Kopf: Formation (nur Anzeige – gewählt wird sie unter Aufstellung) und rechts
// „Taktik speichern“ / „Taktik laden“. Darunter drei Spalten:
//   links  Umschalter „Mit Ball“ / „Gegen den Ball“ mit den Anweisungen der Mannschaft
//          (gegen den Ball dazu der Gegenspieler im Fokus), darunter „Aufstellung in Zahlen“
//   Mitte  Spielfeld mit Spielerkarten und Einzeichnungen: Weiß = Mannschaft,
//          Orange = gewählter Spieler, Grün = Harmonie mit seinen Nachbarn
//   rechts der gewählte Spieler: Reiter „Anweisungen“ (Rolle, Einzelanweisungen) und „Harmonie“
// Liest/schreibt direkt g.clubs[managedClubId].tactics (wie LineupView). Harmonie,
// Kennzahlen und Gegner werden nur neu gerechnet, wenn sich Taktik, Elf oder Tag ändern.
// Teile in components/tactics/, CSS 28-tactics.css (`.tax-*`).
// =============================================================================
import { useMemo, useState } from 'react';
import type { Tactics } from '../types';
import type { Game } from '../game/state';
import { lineupFacts } from '../engine/lineupFacts';
import { seasonYearOf } from '../engine/match/era';
import { validOppFocus } from '../engine/playerInstr';
import { cohesionInfo } from '../game/cohesionGame';
import { lineupHarmony } from '../game/harmonyGame';
import { nextOpponent, oppName } from '../game/opponentView';
import { InfoTip } from '../ui/InfoTip';
import { useSubTab } from '../ui/SubTabs';
import { effectiveFormation } from './lineup/lineupOps';
import { FactsTiles } from './tactics/FactsTiles';
import { FocusPicker, type FocusCand } from './tactics/FocusPicker';
import { HarmonyTab, type Neighbour } from './tactics/HarmonyTab';
import { OPP_FOCUS } from './tactics/instructions';
import { opponentSpots } from './tactics/oppSpots';
import { focusLink } from './tactics/playerInstructions';
import { PlayerInstrTab } from './tactics/PlayerInstrTab';
import { PlayerPanel, type PlayerTab } from './tactics/PlayerPanel';
import { TacticPitch, type FocusView, type Phase } from './tactics/TacticPitch';
import { TacticSaveLoad } from './tactics/TacticSaveLoad';
import { TeamPanel } from './tactics/TeamPanel';
import { tacticBaseOf } from './tactics/tacticBase';
import { TacticWizard } from './tactics/wizard/TacticWizard';
import Icon from './Icon';

export default function TacticsView({ g, onChange }: { g: Game; onChange: () => void }) {
  const clubId = g.managedClubId;
  const myClub = g.clubs[clubId];
  const t: Tactics = myClub.tactics;
  const [, force] = useState(0);
  const [phase, setPhase] = useSubTab<Phase>('taktik-phase', 'ball');
  const [tab, setTab] = useSubTab<PlayerTab>('taktik-reiter', 'anweisungen');
  const [picked, setPicked] = useSubTab<string>('taktik-slot', '');
  const today = g.calendar.currentDate;
  const year = seasonYearOf(today);
  const set = (patch: Partial<Tactics>) => { Object.assign(t, patch); force((n) => n + 1); onChange(); };
  const [wizard, setWizard] = useState(false);
  const [wizNote, setWizNote] = useState<string | null>(null);
  const base = tacticBaseOf(g);

  const tJson = JSON.stringify(t);
  const formation = useMemo(() => effectiveFormation(t), [t.formation, JSON.stringify(t.slotLayout ?? null)]); // eslint-disable-line react-hooks/exhaustive-deps
  const map = t.lineupMap ?? {};
  // Gewählter Slot: gemerkte Wahl, sonst der besetzte Feldspieler nächst der Feldmitte
  const sel = useMemo(() => {
    if (formation.slots.some((s) => s.id === picked)) return picked;
    const field = formation.slots.filter((s) => s.position !== 'TW' && map[s.id]);
    const pool = field.length ? field : formation.slots;
    return [...pool].sort((a, b) => Math.hypot(a.x - 50, a.y - 50) - Math.hypot(b.x - 50, b.y - 50))[0]?.id ?? null;
  }, [formation, picked, tJson]); // eslint-disable-line react-hooks/exhaustive-deps
  const selSlot = formation.slots.find((s) => s.id === sel);
  const selP = selSlot ? g.players[map[selSlot.id] ?? ''] : undefined;

  // Kommender Gegner und seine voraussichtliche Elf (für den Gegenspieler im Fokus)
  const nx = useMemo(() => nextOpponent(g), [today, g.fixtures.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const opp = nx ? g.clubs[nx.opp] ?? null : null;
  const spots = useMemo(() => opponentSpots(opp, g.players, year), [opp?.id, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const cands: FocusCand[] = useMemo(() => {
    const name = opp ? oppName(g, opp.id) : '';
    return spots.map((s) => ({ p: s.p, pos: s.pos, group: s.xi ? `Voraussichtliche Elf – ${name}` : 'Weitere Spieler' }));
  }, [spots]); // eslint-disable-line react-hooks/exhaustive-deps
  const focusOk = validOppFocus(t.oppFocus, opp?.playerIds, g.players) ? t.oppFocus : undefined;
  const focusKey = focusOk ? `${focusOk.playerId}:${focusOk.mode}` : '';
  const link = useMemo(() => (focusOk ? focusLink(t, opp ?? undefined, g.players) : null), [focusKey, tJson]); // eslint-disable-line react-hooks/exhaustive-deps
  const focusView: FocusView | null = useMemo(() => {
    if (!focusOk) return null;
    const sp = spots.find((s) => s.p.id === focusOk.playerId);
    const p = g.players[focusOk.playerId];
    if (!sp || !p) return null;
    const mode = OPP_FOCUS.modes.find((m) => m.mode === focusOk.mode)?.label.toLowerCase() ?? '';
    return { name: p.lastName, mode, x: sp.x, y: sp.y, markerSlot: link?.markerSlot ?? null };
  }, [focusKey, spots, link?.markerSlot]); // eslint-disable-line react-hooks/exhaustive-deps

  // Harmonie der Nachbarn: hängt nur an Formation, Lagen und Elf
  const xiKey = JSON.stringify([t.formation, t.slotLayout ?? null, map]);
  const harmony = useMemo(() => lineupHarmony(g, clubId, t), [xiKey, today, clubId]); // eslint-disable-line react-hooks/exhaustive-deps
  const neighbours: Neighbour[] = useMemo(() => {
    if (!sel) return [];
    const out: Neighbour[] = [];
    for (const l of harmony.pairs) {
      const other = l.slotA === sel ? l.slotB : l.slotB === sel ? l.slotA : null;
      const s = other ? formation.slots.find((x) => x.id === other) : undefined;
      const p = s ? g.players[map[s.id] ?? ''] : undefined;
      if (s && p) out.push({ link: l, p, pos: s.position });
    }
    return out.sort((a, b) => b.link.value - a.link.value);
  }, [harmony, sel, formation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kennzahlen der Elf und Eingespieltheit
  const facts = useMemo(() => lineupFacts(t, g.players, year, link?.targetPos), [tJson, today, link?.targetPos]); // eslint-disable-line react-hooks/exhaustive-deps
  const cohesion = useMemo(() => cohesionInfo(g, myClub)?.total ?? null, [tJson, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const tired = facts.firstTired ? g.players[facts.firstTired.playerId] : undefined;

  return (
    <div className="tax-page" data-formation={formation.id}>
      <div className="tax-head">
        <div className="tax-head-l">
          <span className="tax-head-k">Formation</span>
          <span className="tax-head-v">{formation.label}</span>
          <InfoTip k="taktikFormation" />
          <span className="tax-head-s">Zeichen auf dem Feld</span>
          <InfoTip k="taktiktafel" />
          {base && <span className="tax-head-s tax-head-base">Grundidee: <b>{base.name}</b></span>}
          {base && <InfoTip k="taktikSpielraum" />}
        </div>
        <div className="tax-sl tax-wiz">
          {wizNote && <span className="tax-sl-note" role="status">{wizNote}</span>}
          <button type="button" className="b3 b3-primary tax-sl-btn" data-act="tactic-wizard" onClick={() => setWizard(true)}>
            <Icon name="tactics" size={20} /> Neue Taktik erstellen
          </button>
        </div>
        <TacticSaveLoad g={g} t={t} year={year} set={set} />
      </div>
      <div className="tax-cols">
        <div className="tax-left">
          <TeamPanel t={t} year={year} phase={phase} onPhase={setPhase} set={set} base={base}
            focus={<FocusPicker focus={focusOk} cands={cands} onChange={(f) => set({ oppFocus: f })}
              empty={nx ? 'Vom kommenden Gegner liegen keine Kaderdaten vor.' : 'Kein Spiel angesetzt.'} />} />
          <FactsTiles facts={facts} cohesion={cohesion} tiredName={tired ? tired.lastName : null} />
        </div>
        <section className="card tax-box tax-mid" aria-label="Spielfeld">
          <TacticPitch t={t} year={year} formation={formation} players={g.players} phase={phase} sel={sel} onSelect={setPicked} pairs={harmony.pairs} focus={focusView} />
        </section>
        <PlayerPanel p={selP} pos={selSlot?.position} tab={tab} onTab={setTab}>
          {tab === 'anweisungen'
            ? (selSlot ? <PlayerInstrTab t={t} slotId={selSlot.id} pos={selSlot.position} year={year} set={set} /> : null)
            : <HarmonyTab me={selP} list={neighbours} boost={selP ? harmony.boosts[selP.id] : undefined} />}
        </PlayerPanel>
      </div>
      {wizard && <TacticWizard g={g} t={t} year={year} onClose={() => setWizard(false)} onApplied={(n) => { setWizNote(n); force((x) => x + 1); onChange(); }} />}
    </div>
  );
}
