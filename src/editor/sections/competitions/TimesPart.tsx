// =============================================================================
// EDITOR › WETTBEWERBE – Spieltage & Anstoßzeiten einer Periode (Wunsch Pascal
// 6.12.2026). Daten: data/matchTimes (Standard je Wettbewerb/Land/Saison), im
// Datensatz die Felder `kickoffs` / `midweek` / `final` / `central` der Periode.
// Die Tage steuern den Kalender (Liga: Verteilung auf Fr–Mo, englische Wochen;
// Landespokal: Rundentage + Endspiel; Europapokal: Spieltage + Endspiel), die
// Zeiten erscheinen in der Vorschau „Nächstes Spiel“.
// =============================================================================
import type { CompPeriod } from '../../../data/competitions/overrides';
import type { CompDef } from '../../../data/competitions/registry';
import { cleanTime, DAY_CODES, DAY_DE, DAY_SHORT_DE, type DayCode, type Kickoff, type MatchTimes } from '../../../data/matchTimes/types';
import Select from '../../../ui/Select';

type SetFn = <K extends keyof CompPeriod>(k: K, v: CompPeriod[K] | undefined) => void;
const DAYS: DayCode[] = [...DAY_CODES.slice(1), DAY_CODES[0], 'any'];
const copy = (l: Kickoff[]) => l.map((k) => ({ ...k }));

/** „Sa 15:30 ×5 · So 17:30“ */
export const slotsText = (l: Kickoff[] | undefined) =>
  (l ?? []).map((k) => `${DAY_SHORT_DE[k.day]} ${k.time}${k.weight && k.weight !== 1 ? ` ×${k.weight}` : ''}`).join(' · ') || '–';

function shares(l: Kickoff[]): string {
  const sum = new Map<DayCode, number>();
  let all = 0;
  for (const k of l) { const w = k.weight ?? 1; all += w; sum.set(k.day, (sum.get(k.day) ?? 0) + w); }
  return DAYS.filter((d) => sum.has(d)).map((d) => `${DAY_SHORT_DE[d]} ${Math.round(((sum.get(d) ?? 0) / all) * 100)} %`).join(' · ');
}

function SlotRow({ k, onSet, onDel, weight = true }: { k: Kickoff; onSet: (k: Kickoff) => void; onDel?: () => void; weight?: boolean }) {
  return (
    <tr>
      <td><Select className="ed-sel" value={k.day} onChange={(v) => onSet({ ...k, day: v as DayCode })}>
        {DAYS.map((d) => <option key={d} value={d}>{DAY_DE[d]}</option>)}
      </Select></td>
      <td><input className="ed-in num" data-field="time" defaultValue={k.time} placeholder="hh:mm"
        onBlur={(e) => { const t = cleanTime(e.target.value); if (t) onSet({ ...k, time: t }); else e.target.value = k.time; }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></td>
      {weight && <td><input className="ed-in num" type="number" min={1} max={100} defaultValue={k.weight ?? 1}
        onBlur={(e) => { const w = Math.round(Number(e.target.value)); onSet({ ...k, weight: w > 1 ? Math.min(100, w) : undefined }); }} /></td>}
      <td>{onDel && <button className="ed-mini danger" title="Zeile entfernen" onClick={onDel}>×</button>}</td>
    </tr>
  );
}

/** Liste von Anstoßzeiten: Standard anzeigen oder eigene Liste bearbeiten. */
function SlotList({ title, hint, own, base, onSet, part }: { title: string; hint: string; own: Kickoff[] | undefined; base: Kickoff[]; onSet: (v: Kickoff[] | undefined) => void; part: string }) {
  const list = own ?? base;
  const put = (i: number, k: Kickoff) => onSet(list.map((x, j) => (j === i ? (({ weight, ...r }) => (weight ? { ...r, weight } : r))(k) : { ...x })));
  return (
    <div className="ed-comp-times" data-part={part}>
      <div className="ed-row">
        <b>{title}</b>
        {own ? <button className="ed-btn" onClick={() => onSet(undefined)}>Standard</button>
          : <button className="ed-btn" data-act={`${part}-edit`} onClick={() => onSet(copy(base.length ? base : [{ day: 'sat', time: '15:30' }]))}>Anpassen</button>}
      </div>
      <span className="ed-hint">{hint}</span>
      {!own && <div className="ed-comp-std">Standard: {slotsText(base)}</div>}
      {own && (
        <table className="ed-table ed-comp-slots">
          <thead><tr><th>Tag</th><th>Anstoß</th><th>Anteil</th><th /></tr></thead>
          <tbody>
            {list.map((k, i) => <SlotRow key={`${i}-${k.day}-${k.time}-${k.weight ?? 1}`} k={k} onSet={(x) => put(i, x)}
              onDel={list.length > 1 ? () => onSet(list.filter((_, j) => j !== i)) : undefined} />)}
          </tbody>
        </table>
      )}
      {own && <div className="ed-row">
        <button className="ed-btn" data-act={`${part}-add`} onClick={() => onSet([...copy(list), { ...list[list.length - 1] }])}>Zeit hinzufügen</button>
        <span className="ed-hint">Verteilung: {shares(list)}</span>
      </div>}
    </div>
  );
}

export function TimesPart({ def, p, base, onSet }: { def: CompDef; p: CompPeriod; base: MatchTimes; onSet: SetFn }) {
  const k = def.kind;
  const calendar = k === 'league' || k === 'cup' || k === 'euro';
  const preview = calendar || k === 'super' || k === 'uefasuper' || k === 'ic';
  const hasFinal = k === 'cup' || k === 'euro' || k === 'halle' || !!base.final;
  const central = p.central ?? base.central ?? false;
  const mainHint = k === 'league'
    ? 'Ein normaler Spieltag verteilt sich nach dem Anteil auf Freitag bis Montag (erster und die letzten zwei Spieltage zeitgleich am Hauptspieltag). Ortszeit des Landes.'
    : k === 'cup' ? 'Tage der Pokalrunden (der Kalender sucht den nächsten passenden Tag ohne Ligaspiel). Gilt für den Landespokal des Heimatlandes.'
      : k === 'euro' ? 'Spieltage der Runden; der Kalender legt jede Runde auf einen dieser Tage. Mehrere Zeiten am selben Tag = Früh- und Spätspiele.'
        : k === 'nat' ? '„jeder Tag“ = Turnierspielplan; Zeiten in Ortszeit des Gastgebers.'
          : 'Ortszeit des Spielorts.';
  return (
    <div className="ed-comp-box" data-part="times">
      <div className="ed-comp-box-head"><b>Spieltage & Anstoßzeiten</b>
        <span className={`ed-badge ${preview ? 'good' : ''}`}>{calendar ? 'Kalender & Vorschau' : preview ? 'Vorschau' : 'nur Anzeige'}</span></div>
      {base.hostTime && !p.kickoffs && <div className="ed-note">Vor den zentralen Anstoßzeiten spielte jeder Gastgeber zu seiner üblichen Abendzeit – im Spiel gilt die Wochen-Anstoßzeit der Liga des Gastgebers; hier zählen nur die Tage. Eigene Zeiten ersetzen das.</div>}
      <SlotList title={k === 'league' ? 'Wochenende' : 'Spieltage'} hint={mainHint} own={p.kickoffs} base={base.kickoffs} part="kickoffs" onSet={(v) => onSet('kickoffs', v)} />
      {k === 'league' && <SlotList title="Unter der Woche" hint="Englische Wochen und Nachholspiele (Montag bis Freitag zählen für den Kalender)." own={p.midweek} base={base.midweek ?? []} part="midweek" onSet={(v) => onSet('midweek', v)} />}
      {hasFinal && (
        <div className="ed-comp-times" data-part="final">
          <div className="ed-row"><b>Endspiel</b>
            {p.final ? <button className="ed-btn" onClick={() => onSet('final', undefined)}>Standard</button>
              : <button className="ed-btn" data-act="final-edit" onClick={() => onSet('final', { ...(base.final ?? { day: 'sat', time: '20:00' }) })}>Anpassen</button>}
          </div>
          {!p.final ? <div className="ed-comp-std">Standard: {base.final ? slotsText([base.final]) : 'wie die Spieltage'}</div> : (
            <table className="ed-table ed-comp-slots"><tbody>
              <SlotRow k={p.final} weight={false} onSet={(x) => onSet('final', { day: x.day, time: x.time })} />
            </tbody></table>
          )}
        </div>
      )}
      <div className="ed-row">
        <button type="button" className={`chk ${central ? 'on' : ''}`} data-act="central"
          onClick={() => onSet('central', !central === !!base.central ? undefined : !central)}>Zeiten in MEZ (zentrale Anstoßzeit)</button>
        <span className="ed-hint">An: Gastgeber in anderen Zeitzonen spielen umgerechnet (England 20.45 MEZ = 19.45 Ortszeit). Aus: Ortszeit des Spielorts.</span>
      </div>
    </div>
  );
}
