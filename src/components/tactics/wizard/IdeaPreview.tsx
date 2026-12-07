// =============================================================================
// Vorschaubild je Grundidee (Wahl Pascal 7.12.2026, Mockup vorschau-ideen/4): Spielzug-Skizze auf
// einem kleinen Querfeld (eigenes Tor links): wo die Elf steht (Fläche), Spieler (Punkte), Pässe
// (durchgezogen), Läufe (gestrichelt), Ballgewinn (Kreis) bzw. Ballverlust (Kreuz) in Vereinsfarbe.
// =============================================================================
type P = [number, number];
interface Sketch { block?: [number, number]; us?: P[]; them?: P[]; pass?: P[][]; run?: P[][]; win?: P; lose?: P; line?: number; flag?: boolean; ring?: P }

// Feld 105 × 68, Angriff nach rechts.
const S: Record<string, Sketch> = {
  neutral: { block: [34, 66], us: [[38, 18], [38, 50], [52, 34], [64, 22], [64, 46]], pass: [[[52, 34], [64, 22]], [[64, 22], [86, 30]]] },
  riegel: { block: [8, 36], us: [[14, 14], [14, 28], [14, 40], [14, 54], [28, 20], [28, 48], [30, 34]], pass: [[[30, 34], [62, 12], [92, 30]]], ring: [92, 30] },
  konter: { block: [12, 42], us: [[18, 20], [18, 48], [34, 34], [70, 40]], win: [36, 30], pass: [[[36, 30], [58, 26]], [[58, 26], [90, 36]]], run: [[[70, 40], [90, 36]]] },
  fluegel: { block: [34, 68], us: [[50, 34], [66, 6], [66, 62], [90, 30], [86, 42]], pass: [[[50, 34], [66, 6]], [[66, 6], [92, 6]], [[92, 6], [94, 34]]], run: [[[66, 62], [92, 62]]] },
  rush: { block: [30, 62], us: [[36, 34], [84, 26], [84, 42], [78, 34]], pass: [[[36, 34], [66, 8], [88, 32]]], ring: [86, 32], run: [[[76, 46], [84, 36]], [[76, 20], [84, 28]]] },
  offensiv: { block: [52, 88], us: [[56, 18], [56, 50], [66, 34], [76, 14], [76, 54], [86, 26], [86, 42]], pass: [[[66, 34], [76, 14]], [[76, 14], [86, 26]], [[86, 26], [86, 42]]] },
  falle: { block: [54, 82], us: [[58, 12], [58, 26], [58, 42], [58, 56], [72, 34]], them: [[48, 30]], line: 58, flag: true, pass: [[[72, 34], [84, 34]]] },
  pressing: { block: [62, 98], us: [[82, 14], [82, 54], [90, 26], [90, 42], [74, 34]], them: [[96, 34]], run: [[[82, 14], [94, 30]], [[82, 54], [94, 38]], [[90, 26], [95, 32]], [[90, 42], [95, 36]]] },
  ballbesitz: { block: [30, 70], us: [[24, 22], [24, 46], [40, 34], [54, 20], [54, 48], [68, 34]], pass: [[[24, 22], [40, 34]], [[40, 34], [24, 46]], [[24, 46], [54, 48]], [[54, 48], [54, 20]], [[54, 20], [68, 34]]] },
  gegenpress: { block: [56, 92], us: [[70, 18], [70, 50], [80, 34], [62, 34]], lose: [84, 30], run: [[[70, 18], [82, 28]], [[70, 50], [82, 32]], [[62, 34], [80, 30]]], pass: [[[84, 30], [96, 34]]] },
};

const pts = (a: P[]) => a.map(([x, y]) => `${x},${y}`).join(' ');
function curve(a: P[]): string {
  if (a.length < 3) return `M${a[0][0]},${a[0][1]} L${a[1][0]},${a[1][1]}`;
  return `M${a[0][0]},${a[0][1]} Q${a[1][0]},${a[1][1]} ${a[2][0]},${a[2][1]}`;
}

export function IdeaSketch({ id, w = 150 }: { id: string; w?: number }) {
  const s = S[id];
  if (!s) return null;
  const h = (w * 68) / 105;
  return (
    <svg className="ips" width={w} height={h} viewBox="-2 -2 109 72" aria-hidden>
      <defs>
        <marker id={`ah-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor" /></marker>
      </defs>
      <g fill="none" stroke="var(--border)" strokeWidth=".8">
        <rect x="0" y="0" width="105" height="68" rx="1" />
        <line x1="52.5" y1="0" x2="52.5" y2="68" />
        <circle cx="52.5" cy="34" r="8" />
        <rect x="0" y="16" width="15" height="36" />
        <rect x="90" y="16" width="15" height="36" />
      </g>
      {s.block && <rect x={s.block[0]} y="2" width={s.block[1] - s.block[0]} height="64" fill="currentColor" opacity=".09" rx="2" />}
      {s.line !== undefined && <line x1={s.line} y1="2" x2={s.line} y2="66" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2.5" />}
      {s.flag && s.line !== undefined && <path d={`M${s.line},2 l0,-1 l7,2.5 l-7,2.5`} fill="currentColor" />}
      {s.pass?.map((p, i) => <path key={`p${i}`} d={curve(p)} fill="none" stroke="currentColor" strokeWidth="1.6" markerEnd={`url(#ah-${id})`} />)}
      {s.run?.map((p, i) => <polyline key={`r${i}`} points={pts(p)} fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2.5 2" markerEnd={`url(#ah-${id})`} />)}
      {s.them?.map(([x, y], i) => <circle key={`t${i}`} cx={x} cy={y} r="2.8" fill="var(--panel)" stroke="var(--text-3)" strokeWidth="1.2" />)}
      {s.us?.map(([x, y], i) => <circle key={`u${i}`} cx={x} cy={y} r="2.8" fill="currentColor" />)}
      {s.win && <circle cx={s.win[0]} cy={s.win[1]} r="4.5" fill="none" stroke="var(--accent)" strokeWidth="1.6" />}
      {s.ring && <circle cx={s.ring[0]} cy={s.ring[1]} r="6" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 1.6" />}
      {s.lose && <path d={`M${s.lose[0] - 3},${s.lose[1] - 3} l6,6 M${s.lose[0] + 3},${s.lose[1] - 3} l-6,6`} stroke="var(--accent)" strokeWidth="1.8" />}
    </svg>
  );
}
