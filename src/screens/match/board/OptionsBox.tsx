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

/** Tempo-Kacheln links unten (Wunsch Pascal 12/2026, Mockup 4 „Kacheln mit Wort“): ganz links Pause,
 *  dann drei Stufen, je Stufe ein Dreieck mehr. Eine Stufe wählen setzt das Spiel fort. */
export function SpeedButtons({ speed, paused, onSpeed, onPause }: {
  speed: TextSpeed; paused: boolean; onSpeed: (s: TextSpeed) => void; onPause: () => void;
}) {
  return (
    <div className="tm-spd" role="radiogroup" aria-label="Tempo des Tickers">
      <button type="button" role="radio" aria-checked={paused} className={`tm-spd-pause ${paused ? 'on' : ''}`}
        aria-label={paused ? 'Weiter' : 'Pause'} onClick={onPause}>
        <svg viewBox="0 0 14 14" width={28} height={28} aria-hidden>
          <rect x="2" y="1" width="3.6" height="12" rx="1" fill="currentColor" /><rect x="8.4" y="1" width="3.6" height="12" rx="1" fill="currentColor" />
        </svg>
        <span>Pause</span>
      </button>
      {SPEEDS.map((s, i) => {
        const w = 11 * (i + 1) + 2;
        return (
          <button key={s} type="button" role="radio" aria-checked={!paused && speed === s} className={!paused && speed === s ? 'on' : ''}
            aria-label={`Tempo: ${SPEED_LABEL[s]}`} onClick={() => onSpeed(s)}>
            <svg viewBox={`0 0 ${w} 14`} width={w * 2} height={28} aria-hidden>
              {Array.from({ length: i + 1 }, (_, k) => <polygon key={k} points={`${k * 11 + 1},1 ${k * 11 + 12},7 ${k * 11 + 1},13`} fill="currentColor" />)}
            </svg>
            <span>{SPEED_LABEL[s]}</span>
          </button>
        );
      })}
    </div>
  );
}
