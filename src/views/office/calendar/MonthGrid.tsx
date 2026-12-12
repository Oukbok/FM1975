// Kalender › Monat als Raster auf dem Ringblock (Wunsch Pascal 12/2026, CSS 28-calpage.css):
// eigene Spiele als dunkelblaue Kacheln (Wettbewerb, Wappen, Gegner, Heim/Auswärts, Ergebnis aus
// eigener Sicht mit Sieg/Remis/Niederlage, sonst „in N Tagen“), vergangene Tage ausgegraut, Heute
// mit gefülltem Datumsfeld; übrige Termine als Wortzeilen („2 Jugendspiele“ statt „+2“).
import { clubView } from '../../../game/clubProfile';
import ClubCrest from '../../../components/ClubCrest';
import Icon from '../../../components/Icon';
import type { Game } from '../../../game/state';
import type { StripEvent } from '../../../shell/CalendarStrip';
import { fmtDay } from '../../../ui/format';
import { WD_LABELS } from './calendarShared';
import { TrophyMini } from './TrophyMini';
import { tr, trLine } from '../../../i18n';

export interface DayState { blockedReason?: string; free: boolean; preview?: 'ok' | 'bad'; selectable: boolean }

/** Farbkante (Klasse `cal-k-*`) + Kürzel eines Termins (Listenansicht). */
export function eventKind(ev: StripEvent): { k: string; code: string } {
  switch (ev.kind) {
    case 'Liga': return { k: ev.isMatch ? 'liga' : 'info', code: 'Liga' };
    case 'Pokal': return { k: 'cup', code: 'Pokal' };
    case 'Europapokal': return { k: 'euro', code: 'EC' };
    case 'Testspiel': return { k: 'other', code: 'Test' };
    case 'Halle': return { k: 'winter', code: 'Halle' };
    case 'Training': return { k: 'winter', code: 'TL' };
    default: return { k: 'info', code: ev.kind ?? '' };
  }
}

/** Ergebnis aus eigener Sicht („2:1“ = wir 2) und Ausgang; `result` ist „Heim:Gast“, ggf. mit
 *  „ n. V.“ oder „ i. E. h:a“. Nach Elfmeterschießen zählt der Ausgang des Schießens (Sieg/Niederlage i. E.). */
export function ownScore(ev: StripEvent): { score: string; out: 'S' | 'U' | 'N'; note: '' | 'n. V.' | 'i. E.'; pens?: string } | null {
  const m = ev.result?.match(/^(\d+):(\d+)(?: (n\. V\.)| i\. E\. (\d+):(\d+))?/);
  if (!m) return null;
  const flip = ev.home === false;
  const own = (h: number, a: number) => (flip ? [a, h] : [h, a]);
  const [us, them] = own(Number(m[1]), Number(m[2]));
  if (m[4] != null) {
    const [pu, pt] = own(Number(m[4]), Number(m[5]));
    return { score: `${us}:${them}`, out: pu > pt ? 'S' : 'N', note: 'i. E.', pens: `${pu}:${pt}` };
  }
  return { score: `${us}:${them}`, out: us > them ? 'S' : us === them ? 'U' : 'N', note: m[3] ? 'n. V.' : '' };
}
/** Eigenes Ergebnis mit Zusatz: „1:1 n. V.“, „1:1 i. E. 4:3“. */
export const ownScoreText = (s: NonNullable<ReturnType<typeof ownScore>>) => `${s.score}${s.note ? ` ${s.note}` : ''}${s.pens ? ` ${s.pens}` : ''}`;
const OUT_WORD = { S: 'Sieg', U: 'Remis', N: 'Niederlage' } as const;
const isYouthMatch = (e: StripEvent) => e.kind === 'Jugend' && /\([HA]\)$/.test(e.line);
const daysUntil = (from: string, to: string) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86_400_000);

/** Wettbewerb und Runde eines Spiels: „1. Liga“ + „13. Spieltag“. */
function compParts(ev: StripEvent, ligaLabel: string): [string, string] {
  const [c, ...rest] = (ev.comp ?? ev.kind ?? '').split(' · ');
  return [c === 'Liga' ? ligaLabel : c, rest.join(' · ')];
}

/** Übrige Termine eines Tages als Wortzeilen: Jugendspiele zusammengefasst, „N. Spieltag“ ohne Verein weg. */
type Line = { icon: StripEvent['icon']; text: string; trophy?: StripEvent['trophy'] };
function otherLines(list: StripEvent[], hasMatch: boolean): Line[] {
  const out: Line[] = [];
  const youth = list.filter(isYouthMatch).length;
  const fest = list.some((e) => e.kind === 'Jugend' && /Spielfest$/.test(e.line));
  for (const e of list) {
    if (e.kind === 'Jugend' && (isYouthMatch(e) || /Spielfest$/.test(e.line))) continue;
    if (hasMatch && e.kind === 'Liga' && !e.clubId && /^\d+\. Spieltag$/.test(e.line)) continue;
    out.push({ icon: e.icon, text: e.line, trophy: e.trophy });
  }
  if (youth || fest) {
    const t = youth ? `${youth} Jugendspiel${youth > 1 ? 'e' : ''}${fest ? ' + Spielfest' : ''}` : 'Spielfest der Jugend';
    out.push({ icon: 'youth', text: t });
  }
  return out;
}

export function MonthGrid({ g, cells, today, dayEvents, planMode, stateOf, onDay, ligaLabel }: {
  g: Game; cells: (string | null)[]; today: string; dayEvents: Map<string, StripEvent[]>; planMode: boolean;
  stateOf: (iso: string) => DayState; onDay: (iso: string) => void; ligaLabel: string;
}) {
  const rows = Math.ceil(cells.length / 7);
  return (
    <>
      <div className="calx-wd">{WD_LABELS.map((w) => <span key={w}>{w}</span>)}</div>
      <div className={`calx-grid calx-r${rows}`}>
        {cells.map((iso, i) => {
          if (!iso) return <div key={`b${i}`} className="calx-c calx-out" />;
          const list = dayEvents.get(iso) ?? [];
          const match = list.find((e) => e.isMatch);
          const st = stateOf(iso);
          const isToday = iso === today;
          const past = iso < today;
          const jumpable = !planMode && !!list.find((e) => e.screen);
          const cls = ['calx-c'];
          if (match) cls.push('calx-tile');
          if (isToday) cls.push('calx-today');
          if (past) cls.push('calx-past');
          if (st.preview) cls.push(st.preview === 'ok' ? 'calx-prev' : 'calx-prev-bad');
          if (jumpable) cls.push('calx-jump');
          if (planMode && st.selectable) cls.push('calx-sel');
          const title = [fmtDay(iso), ...list.map((e) => (e.comp ? `${tr(e.comp)}: ` : '') + trLine(e.line) + (e.result ? ` ${e.result}` : '')),
            !list.length && st.blockedReason ? tr(st.blockedReason) : '',
            planMode ? (st.selectable ? tr('Als Starttag wählen') : '') : jumpable ? tr('Klicken zum Öffnen') : '']
            .filter(Boolean).join('\n');
          const top = (
            <span className="calx-top">
              <span className="calx-dn">{Number(iso.slice(8, 10))}</span>
              {isToday && <span className="calx-todaytag">Heute</span>}
              {match && <span className="calx-comp">{compParts(match, ligaLabel)[0]}</span>}
            </span>
          );
          if (match) {
            const opp = match.clubId ? (g.clubs[match.clubId] ?? clubView(g, match.clubId) as never) : undefined;
            const [, round] = compParts(match, ligaLabel);
            const sc = ownScore(match);
            const n = daysUntil(today, iso);
            const sub = [match.home == null ? '' : match.home ? 'Heimspiel' : 'Auswärts', round].filter(Boolean).join(' · ');
            return (
              <div key={iso} className={cls.join(' ')} data-nolink onClick={() => onDay(iso)} title={title}>
                {top}
                <span className="calx-mid">
                  {opp && <span className="calx-crest"><ClubCrest club={opp} size={40} /></span>}
                  <span className="calx-txt"><b>{match.line.replace(/\s*\([HA]\)$/, '')}</b>{sub && <span>{sub}</span>}</span>
                  {match.trophy && <TrophyMini trophy={match.trophy} />}
                </span>
                <span className="calx-bot">
                  {sc ? <><span className="calx-score">{sc.score}</span><span className="calx-out-w">{sc.note ? `${sc.note}${sc.pens ? ` ${sc.pens}` : ''}` : OUT_WORD[sc.out]}</span></>
                    : !past ? <span className="calx-out-w">{n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`}</span> : null}
                </span>
              </div>
            );
          }
          const lines = otherLines(list, false);
          // Geplante Termine (Teambuilding, Fanclubbesuche …) kommen als Ereignis aus shell/CalendarStrip.tsx (Quelle B).
          return (
            <div key={iso} className={cls.join(' ')} data-nolink onClick={() => onDay(iso)} title={title}>
              {top}
              <span className="calx-lines">
                {lines.slice(0, 3).map((l, k) => l.trophy
                  ? <span key={k} className="calx-line calx-line-tro"><TrophyMini trophy={l.trophy} className="calx-tro-day" /><span>{l.text}</span></span>
                  : <span key={k} className="calx-line"><Icon name={l.icon} size={14} /><span>{l.text}</span></span>)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
