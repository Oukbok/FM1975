// =============================================================================
// „Optionen“ des Textmodus: Co-Trainer-Wechsel, Anhalten bei …, Tempo und
// Spannungsmoment. Gespeichert in den Einstellungen (AppSettings).
// =============================================================================
import type { AppSettings } from '../../../engine/save';
import { RestTip, infoRest } from '../../../ui/RestTip';
import { SPEEDS, type TextSpeed } from '../useTicker';

export const SPEED_LABEL: Record<TextSpeed, string> = { langsam: 'Langsam', normal: 'Normal', schnell: 'Schnell', rasant: 'Rasant' };

type BoolKey = 'matchAutoSubs' | 'matchStopSubs' | 'matchHalftimeTalk' | 'matchStopLate' | 'matchStopBehind' | 'matchSuspense';
const OPTS: [BoolKey, string, boolean][] = [
  ['matchAutoSubs', 'Automatische Auswechslungen', false],
  ['matchHalftimeTalk', 'Zur Halbzeit anhalten', true],
  ['matchStopSubs', 'Bei Auswechslungen anhalten', true],
  ['matchStopLate', 'Zur Schlussphase anhalten (75.)', false],
  ['matchSuspense', 'Spannungsmomente', true],
  ['matchStopBehind', 'Bei Rückstand anhalten', false],
];

export const optOn = (s: AppSettings, k: BoolKey): boolean => {
  const d = OPTS.find((o) => o[0] === k)?.[2] ?? false;
  const v = s[k];
  return v == null ? d : v;
};

export function OptionsBox({ settings, onSettings, speed, onSpeed }: {
  settings: AppSettings; onSettings: (s: AppSettings) => void; speed: TextSpeed; onSpeed: (s: TextSpeed) => void;
}) {
  const idx = Math.max(0, SPEEDS.indexOf(speed));
  return (
    <div className="ms-panel tm-options">
      <div className="tm-box-head"><RestTip as="span" tip={infoRest('textmodusOptionen')}>Optionen</RestTip></div>
      <div className="tm-opt-grid">
        {OPTS.map(([k, label]) => (
          <label key={k} className="tm-check">
            <input type="checkbox" checked={optOn(settings, k)} onChange={(e) => onSettings({ ...settings, [k]: e.target.checked })} />
            <span className="tm-box" aria-hidden />
            {label}
          </label>
        ))}
      </div>
      <div className="tm-speed">
        <span>Schnelligkeit</span>
        <input type="range" min={0} max={SPEEDS.length - 1} step={1} value={idx}
          onChange={(e) => onSpeed(SPEEDS[Number(e.target.value)])} aria-label="Schnelligkeit des Tickers" />
        <b>{SPEED_LABEL[SPEEDS[idx]]}</b>
      </div>
    </div>
  );
}

/** Tempo-Knöpfe neben Pause/Vorspulen (Wunsch Pascal 12/2026): vier Stufen, je Stufe ein Dreieck mehr. */
export function SpeedButtons({ speed, onSpeed }: { speed: TextSpeed; onSpeed: (s: TextSpeed) => void }) {
  return (
    <div className="tm-speedseg" role="radiogroup" aria-label="Tempo des Tickers">
      {SPEEDS.map((s, i) => (
        <button key={s} type="button" role="radio" aria-checked={speed === s} className={speed === s ? 'on' : ''}
          title={`Tempo: ${SPEED_LABEL[s]}`} onClick={() => onSpeed(s)}>
          <svg viewBox={`0 0 ${8 * (i + 1) + 2} 12`} width={8 * (i + 1) + 2} height={12} aria-hidden>
            {Array.from({ length: i + 1 }, (_, k) => <polygon key={k} points={`${k * 8 + 1},1 ${k * 8 + 9},6 ${k * 8 + 1},11`} fill="currentColor" />)}
          </svg>
        </button>
      ))}
    </div>
  );
}
