// =============================================================================
// <WeekPick> — Dauer eines Scouting-Auftrags wählen (Wunsch Pascal: „wählen können,
// wie lange“): Segmente je Dauer mit den Kosten darunter. Genutzt von der Jugend-
// Sichtung (Vereinsprofil › Jugend, Transfermarkt › Scouting) und den Scouts im Ausland.
// CSS `.wkp` in 28-scoutx.css.
// =============================================================================
import Seg from './Seg';

export default function WeekPick({ weeks, value, onChange, cost }: {
  weeks: readonly number[]; value: number; onChange: (w: number) => void; cost: (w: number) => string;
}) {
  return (
    <Seg<number> className="wkp" fill value={value} onChange={(v) => onChange(Number(v))} aria-label="Dauer"
      options={weeks.map((w) => ({ v: w, title: `${w} ${w === 1 ? 'Woche' : 'Wochen'} · ${cost(w)}`, label: <><span className="wkp-w">{w} Wo.</span><span className="wkp-c">{cost(w)}</span></> }))} />
  );
}
