// =============================================================================
// Reiter „Rolle“ im Spielerprofil (Wunsch Pascal: „Zeige die Zufriedenheit im
// Spielerprofil“): vereinbarte Rolle mit Herkunft und Erwartung, Lage im Kader
// (Konkurrenz), Zufriedenheit mit Gründen, Spielzeit gegen Erwartung, Verlauf
// je Woche und je Saison. Fremde Spieler: was er bei dir fordern würde.
// Daten: game/squadRolesGame.ts, Rechnung engine/squadRoles.ts.
// =============================================================================
import { useClubProfile } from '../club/ClubLink';
import {
  ROLE_DEF, ROLE_MIN_GAMES, roleNeed, ROLE_ORDER, ROLE_TOLERANCE, roleLabel, satTone, satWord, shareRange, squadSpot,
} from '../../engine/squadRoles';
import { baseRoleOf, roleDemandFor, roleSatOf, roleYear, startersOf } from '../../game/squadRolesGame';
import { scoutKnowledge } from '../../game/transferTalks';
import { KNOW } from '../../game/knowledge';
import type { Player } from '../../types';
import { InfoTip } from '../../ui/InfoTip';
import Icon from '../Icon';
import { Line, Section } from './shared';

// Keine festen Zahlen, nur Bereiche (Wunsch Pascal 12/2026): Anteile als Spanne um den Wert,
// Zufriedenheit und Gründe in Worten.
const pct = shareRange;
const pctN = (n: number) => pct(n / 100);
const effect = (v: number) => (v >= 10 ? 'stark positiv' : v > 0 ? 'positiv' : v <= -10 ? 'stark negativ' : v < 0 ? 'negativ' : 'neutral');
const dmy = (d: string) => d.split('-').reverse().join('.');
const SRC: Record<string, string> = { neg: 'Zusage aus der Vertragsverhandlung', talk: 'Zusage im Spielergespräch', set: 'Im Spielergespräch festgelegt – keine Zusage', auto: 'Vom Trainer zugeteilt – keine Zusage' };
const RESULT = ['entschuldigt', 'erfüllt', 'Zusage verfehlt', 'verfehlt'];

export default function RoleTab({ p }: { p: Player }) {
  const g = useClubProfile()?.game;
  if (!g) return <div className="pp-grid"><Section title="Kaderstatus" icon={<Icon name="squad" size={15} />}><div className="dnote">Nur im laufenden Spiel verfügbar.</div></Section></div>;
  const own = g.clubs[g.managedClubId];
  const mine = p.clubId === own.id && !p.isYouth;
  if (!mine) return <ForeignRole p={p} />;
  const r = p.role;
  if (!r) return <div className="pp-grid"><Section title="Kaderstatus" icon={<Icon name="squad" size={15} />}><div className="dnote">Der Kaderstatus wird mit dem nächsten Spieltag festgelegt.</div></Section></div>;
  const def = ROLE_DEF[r.r];
  const sat = roleSatOf(g, p, own)!;
  const s = sat.share;
  const squad = own.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth);
  const spot = squadSpot(p, squad, startersOf(own));
  const year = roleYear(g);
  const need = roleNeed(r.r, year, p.naturalPosition === 'TW');
  const base = baseRoleOf(g, p, own);
  const tone = satTone(r.sat);
  const ok = s.minShare >= need * ROLE_TOLERANCE;
  const toneColor = tone === 'good' ? 'var(--green)' : tone === 'ok' ? 'var(--yellow)' : tone === 'warn' ? 'var(--orange)' : 'var(--red)';
    return (
    <div className="pp-grid pp-grid-role">
      <Section title={<>Kaderstatus<InfoTip k="rollen" /></>} icon={<Icon name="squad" size={15} />} right={r.src === 'auto' ? 'zugeteilt' : r.src === 'set' ? 'festgelegt' : 'Zusage'}>
        <div className="rl-role-name">{def.label}</div>
        <div className="dnote">{def.desc}</div>
        <div className="pp-list mt8">
          <Line label={<>Herkunft<InfoTip k="rollenZusage" /></>} value={SRC[r.src]} />
          <Line label="Seit" value={dmy(r.on)} />
          <Line label="Erwartet" value={`etwa ${pct(need)} der möglichen Minuten`} strong />
          <Line label="Gilt als erfüllt ab" value={`etwa ${pct(need * ROLE_TOLERANCE)}`} />
          <Line label="Lage im Kader" value={roleLabel(base)} color={base === r.r ? undefined : 'var(--orange)'} />
        </div>
        <div className="pp-section-title mt14">Konkurrenz auf seiner Position</div>
        <div className="dnote">
          {spot.better.length ? <>Stärker: {spot.better.slice(0, 4).map((x) => x.name).join(', ')}.</> : <>Niemand auf seiner Position ist stärker.</>}
          {spot.close.length ? <> Gleichwertig: {spot.close.slice(0, 3).map((x) => x.name).join(', ')}.</> : null}
          {' '}{spot.n === 1 ? 'Ein Stammplatz' : `${spot.n} Stammplätze`} in der Gruppe.
        </div>
      </Section>

      <Section title="Zufriedenheit mit dem Kaderstatus" icon={<Icon name="contracts" size={15} />} right={satWord(r.sat)}>
        <div className="rl-meter" aria-label={`Zufriedenheit: ${satWord(r.sat)}`}>
          <span style={{ width: `${r.sat}%`, background: toneColor }} />
        </div>
        <div className="rl-meter-cap"><b style={{ color: toneColor }}>{satWord(r.sat)}</b> · {sat.value > r.sat + 3 ? 'Tendenz steigend' : sat.value < r.sat - 3 ? 'Tendenz fallend' : 'Tendenz gleichbleibend'}</div>
        <div className="pp-section-title mt14">Spielzeit gegen Erwartung</div>
        <div className="rl-play" aria-label={`Spielzeit etwa ${pct(s.minShare)}, erwartet etwa ${pct(need)}`}>
          <span className="rl-play-bar" style={{ width: `${Math.min(100, s.minShare * 100)}%` }} />
          <i className="rl-play-need" style={{ left: `${need * 100}%` }} title={`Erwartet: etwa ${pct(need)}`} />
          <i className="rl-play-tol" style={{ left: `${need * ROLE_TOLERANCE * 100}%` }} title={`Erfüllt ab etwa ${pct(need * ROLE_TOLERANCE)}`} />
        </div>
        <div className="pp-list mt8">
          <Line label="Minuten" value={s.avail ? `etwa ${pct(s.minShare)} der möglichen` : 'noch keine Spiele'} color={s.avail >= ROLE_MIN_GAMES ? (ok ? 'var(--green)' : 'var(--red)') : undefined} strong />
          <Line label="Startelf" value={s.avail ? `etwa ${pct(s.startShare)} (erwartet etwa ${pct(def.starts)})` : '—'} />
          <Line label="Einsätze" value={s.games ? (s.apps >= s.games * 0.9 ? 'fast immer dabei' : s.apps >= s.games * 0.6 ? 'meistens dabei' : s.apps >= s.games * 0.3 ? 'gelegentlich' : s.apps > 0 ? 'selten' : 'noch keine') : '—'} />
          {s.games - s.avail > 0 && <Line label="Ausfälle" value="verletzt/gesperrte Spiele zählen nicht" />}
        </div>
        <div className="pp-section-title mt14">Gründe</div>
        <ul className="rl-why">
          {sat.why.slice(0, 5).map((f) => <li key={f.label}><span>{f.label}</span><b className={f.value > 0 ? 'up' : f.value < 0 ? 'down' : ''}>{effect(f.value)}</b></li>)}
        </ul>
        {r.out === g.season && <div className="wish-block mt8">Will wegen seines Kaderstatus wechseln – Gespräch suchen oder mehr Einsätze geben.</div>}
      </Section>

      <Section title="Verlauf" icon={<Icon name="stats" size={15} />}>
        <Spark values={r.w ?? []} />
        <div className="dnote">Zufriedenheit je Woche (letzte {Math.max(1, (r.w ?? []).length)}).</div>
        <div className="pp-section-title mt14">Frühere Saisons</div>
        {r.h?.length ? (
          <table className="dtable rl-hist">
            <thead><tr><th>Saison</th><th>Kaderstatus</th><th className="num">Minuten</th><th className="num">Startelf</th><th>Zufriedenheit</th><th>Bilanz</th></tr></thead>
            <tbody>{[...r.h].reverse().map((h) => (
              <tr key={h[0]}><td>{h[0]}/{String((h[0] + 1) % 100).padStart(2, '0')}</td><td>{ROLE_DEF[ROLE_ORDER[h[1]]].label}</td><td className="num">{pctN(h[2])}</td><td className="num">{pctN(h[3])}</td><td>{satWord(h[4])}</td>
                <td className={h[5] === 1 ? 'pos' : h[5] >= 2 ? 'neg' : 'muted'}>{RESULT[h[5]]}</td></tr>
            ))}</tbody>
          </table>
        ) : <div className="dnote">Noch keine abgeschlossene Saison mit dieser Messung.</div>}
      </Section>
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  const w = 420, h = 70;
  if (values.length < 2) return <div className="rl-spark-empty">Der Verlauf füllt sich ab dem nächsten Montag.</div>;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / 100) * h}`).join(' ');
  return (
    <svg className="rl-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Verlauf der Zufriedenheit">
      <line x1="0" x2={w} y1={h - 0.6 * h} y2={h - 0.6 * h} className="rl-spark-mid" />
      <polyline points={pts} className="rl-spark-line" />
    </svg>
  );
}

/** Fremder Spieler: Was er bei dir als Rolle fordern würde. */
function ForeignRole({ p }: { p: Player }) {
  const g = useClubProfile()!.game!;
  const own = g.clubs[g.managedClubId];
  const k = scoutKnowledge(g, p);
  const known = k >= KNOW.wishes;
  const d = roleDemandFor(g, p, own);
  return (
    <div className="pp-grid pp-grid-role">
      <Section title={<>Kaderstatus bei {own.shortName ?? own.name}<InfoTip k="rolleVerhandlung" /></>} icon={<Icon name="squad" size={15} />} right={known ? 'Einschätzung des Stabs' : 'kaum bekannt'}>
        <div className="pp-list">
          <Line label="Lage in deinem Kader" value={roleLabel(d.base)} strong />
          <Line label="Er würde fordern" value={known ? roleLabel(d.want) : 'unbekannt'} />
          <Line label="Nimmt mindestens hin" value={known ? roleLabel(d.min) : 'unbekannt'} />
        </div>
        <div className="dnote mt8">Der Kaderstatus ist Teil der Vertragsverhandlung: Ein höherer Status spart Gehalt, ein niedrigerer kostet Aufschlag.</div>
      </Section>
      <Section title="Warum" icon={<Icon name="watchlist" size={15} />}>
        {known ? <ul className="pp-bullets">{d.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
          : <div className="dnote">Seine Vorstellungen kennt dein Stab noch nicht – Scouting oder ein Gespräch schaffen Klarheit.</div>}
      </Section>
    </div>
  );
}
