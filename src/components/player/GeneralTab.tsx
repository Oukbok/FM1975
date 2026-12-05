// Reiter „Allgemein“ (Vorbild EA Fussball Manager, Umbau Wunsch Pascal 12/2026): oben links eine halb
// breite Tabelle mit so vielen Zeilen, wie es Persönlichkeitswerte gibt (Gesprochene Sprachen mit
// Sprachkurs, Karrierephase, Merkmale, Mentor, Disziplin, Länderspiele, Halle; freie Plätze füllen
// Verletzungsanfälligkeit, Verletzungen und Höchste Stärke – Wunsch Pascal 12/2026, Mockup 4), rechts daneben die Persönlichkeit (acht Werte mit 5-Stufen-Skala, früher Reiter „Charakter“),
// darunter die Kacheln Alter/Größe/Gewicht/Erfahrung/(frei) und Status/Fitness/Frische/Moral/Form.
// Erklärungen erscheinen nach 1 s Stillstand über einer Zeile (ui/RestTip.tsx), Texte in data/profileTips.ts.
import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Player } from '../../types';
import { useClubProfile } from '../club/ClubLink';
import { hallRecOf, hallRuf, isHallSpecialist } from '../../game/indoorRecords';
import { careerPhase, PHASE_LABEL } from '../../engine/persona';
import { fmtPrice } from '../../ui/format';
import { RestTip, type RestTipContent } from '../../ui/RestTip';
import { PERSONALITY_TIP, PROFILE_TIP } from '../../data/profileTips';
import Icon from '../Icon';
import {
  FitnessIcon, FormIcon, FreshnessIcon, MoraleIcon, fitness100, form100, freshness100, playerMorale100,
  statusLevel, statusWord, type StatusKind,
} from '../status';
import { AVAIL_DE, Section, utcDate } from './shared';
import { disciplineText } from './profileData';
import { attrSpan, ovSpan, type Span } from '../../game/knowledge';
import { hiddenFor } from '../../game/hiddenTraits';
import { peakOf } from '../../engine/teamBoost';
import { EstValue } from '../EstValue';
import { characterViewOf, type CharacterEntry, type CharacterLevel, type CharacterView } from '../../game/characterView';
import { knowWord } from '../../game/playerPool';
import { LEVEL_WORDS, levelOf } from '../../data/characterWords';
import { CharacterScale } from './CharacterScale';
import { traitsOf } from '../../engine/playerTraits';
import TraitChips from './TraitChips';
import { MENTOR_MAX_AGE, MENTOR_MIN_YOUNG } from '../../engine/characterGrowth';
import { openMentorPicker } from './MentorModal';
import { isRetired } from '../../game/formerProfile';
import { agentFor, agentKindLabel, agentPower } from '../../game/agents';
import { agentRelationWord, agentTraitWords } from '../../data/agents';
import { yearOf } from '../../engine/economy';
import type { Game } from '../../game/state';
import { bookLanguageCourse, canBookCourse, languageStatus, LANG_COURSE_COST } from '../../game/languages';

/** Zeilen der linken Tabelle = Anzahl der Persönlichkeitswerte (Wunsch Pascal). */
const ROWS = 8;

function Tile({ label, tip, big, icon, sub, color }: { label: string; tip?: RestTipContent; big: ReactNode; icon?: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <RestTip className="pp2-tile" tip={tip}>
      <div className="pp2-tile-lbl">{label}</div>
      <div className="pp2-tile-mid">{icon}<b className="pp2-tile-big" style={color ? { color } : undefined}>{big}</b></div>
      <div className="pp2-tile-sub">{sub}</div>
    </RestTip>
  );
}

function StatusTile({ kind, v }: { kind: Exclude<StatusKind, 'kraft'>; v: number }) {
  const Ico = kind === 'frische' ? FreshnessIcon : kind === 'form' ? FormIcon : kind === 'fitness' ? FitnessIcon : MoraleIcon;
  const label = kind === 'frische' ? 'Frische' : kind === 'form' ? 'Form' : kind === 'fitness' ? 'Fitness' : 'Moral';
  return <Tile label={label} tip={PROFILE_TIP[kind]} icon={<Ico value={v} size={26} />} big={v} sub={statusWord(kind, statusLevel(kind, v))} />;
}

function availability(p: Player): { big: string; sub: string; bad: boolean } {
  if (p.availability === 'injured') return { big: `${p.injury?.daysRemaining ?? '?'}`, sub: `Tage verletzt`, bad: true };
  if (p.availability === 'suspended') return { big: `${p.suspensionMatches || '?'}`, sub: `Spiel${p.suspensionMatches === 1 ? '' : 'e'} gesperrt`, bad: true };
  if (p.availability === 'ill') return { big: `${p.injury?.daysRemaining ?? '–'}`, sub: 'krank', bad: true };
  return { big: '', sub: AVAIL_DE[p.availability], bad: false };
}

function sourceNote(v: CharacterView): string {
  if (v.source === 'Trainerteam') return 'Trainerteam · genau';
  const k = knowWord(v.knowledge);
  if (v.accuracy === 'genau') return `Scouts · genau (${k})`;
  if (v.accuracy === 'grob') return `Scouts · grobe Einschätzung (${k})`;
  return `Scouts · ${k}`;
}

/** Führung, Lauffreudigkeit, Aggressivität (Attribute, Spanne aus game/knowledge.ts) als Stufen-Eintrag. */
function attrEntry(label: string, s: Span, unknown: boolean): Pick<CharacterEntry, 'label' | 'level' | 'levelHi' | 'word'> {
  if (unknown) return { label, level: null, word: 'unbekannt' };
  const lo = levelOf(s.lo) as CharacterLevel, hi = levelOf(s.hi) as CharacterLevel;
  if (lo === hi) return { label, level: lo, word: LEVEL_WORDS[lo - 1] };
  return { label, level: lo, levelHi: hi, word: `${LEVEL_WORDS[lo - 1]} bis ${LEVEL_WORDS[hi - 1]}` };
}

const MONTH = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
/** „Nov. 1985“ aus einem ISO-Datum (UTC). */
const monthYear = (iso: string) => { const d = new Date(iso); return `${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

/**
 * Freie Zeilen „Gesundheit & Höchststand“ (Wunsch Pascal 12/2026, Mockup 4): Verletzungsanfälligkeit nur als
 * Einschätzung (verdeckter Wert, game/hiddenTraits.ts), Verletzungen der Karriere (engine/history.ts, höchstens
 * 30 gemerkt) und die höchste je erreichte Stärke (engine/teamBoost.ts `peakOf`; fremde Spieler als Spanne).
 */
function healthRows(g: Parameters<typeof hiddenFor>[0], p: Player): ReactNode[] {
  const hid = hiddenFor(g, p, 'verletzung');
  const inj = p.history?.injuries ?? [];
  const last = inj[inj.length - 1];
  const peak = peakOf(p);
  const own = !!g && p.clubId === g.managedClubId;
  const ov = own ? { lo: p.overall, hi: p.overall, mid: p.overall, exact: true } as Span : ovSpan(p, g);
  const up = peak - p.overall;
  const peakS: Span = { lo: Math.min(99, ov.lo + up), hi: Math.min(99, ov.hi + up), mid: Math.min(99, ov.mid + up), exact: ov.exact };
  const at = (p.development.abilityHistory ?? []).find((h) => h.ability >= peak);
  return [
    <Row key="injp" label="Verletzungsanfälligkeit" tip={PROFILE_TIP.anfaelligkeit}>
      {hid.word ?? <span className="dim">noch kein Urteil</span>}
      <span className="dim">&nbsp;· {hid.source === 'Trainerteam' ? 'Einschätzung Ärzte' : 'Scouts'}{hid.word && hid.certainty !== 'gesichert' ? `, ${hid.certainty}` : ''}</span>
    </Row>,
    <Row key="inj" label="Verletzungen" tip={PROFILE_TIP.verletzungen}>
      {inj.length ? <>{inj.length}{inj.length >= 30 ? '+' : ''} in der Karriere<span className="dim">&nbsp;· zuletzt {monthYear(last.date)}</span></> : <span className="dim">noch keine</span>}
    </Row>,
    <Row key="peak" label="Höchste Stärke" tip={PROFILE_TIP.hoechststaerke}>
      <EstValue s={peakS} color={false} />
      <span className="dim">&nbsp;· {up > 0 ? `${at ? `erreicht ${new Date(at.date).getUTCFullYear()}, ` : ''}seitdem −${up}` : 'aktuell'}</span>
    </Row>,
  ];
}

/** Fortschritt in der Landessprache in Worten (ohne Prozent). */
const learnWord = (x: number) => (x < 0.35 ? 'erste Brocken' : x < 0.7 ? 'Grundkenntnisse' : 'fast fließend');

export default function GeneralTab({ p }: { p: Player }) {
  const api = useClubProfile();
  const g = api?.game;
  const [, bump] = useState(0);
  // Hallenruf (game/indoorRecords.ts): nur wer in der Halle getroffen oder gewonnen hat.
  const hr = g ? hallRecOf(g, p.id) : undefined;
  const hall = g && hr && (hr.g > 0 || hr.w > 0) ? { r: hr, ruf: hallRuf(hr) } : null;
  const expS = attrSpan(p, 'experience'); // fremde Spieler: Spanne (game/knowledge.ts)
  const exp = expS.mid;
  const av = availability(p);
  // Persönlichkeit: fünf Charakterwerte + Führung, Lauffreudigkeit, Aggressivität.
  const v = characterViewOf(g, p);
  const unknown = v.accuracy === 'unbekannt';
  const pers: { key: keyof typeof PERSONALITY_TIP; e: Pick<CharacterEntry, 'label' | 'level' | 'levelHi' | 'word'> }[] = [
    ...v.entries.map((e) => ({ key: e.key, e })),
    { key: 'leadership' as const, e: attrEntry('Führungsqualitäten', attrSpan(p, 'leadership'), unknown) },
    { key: 'workRate' as const, e: attrEntry('Lauffreudigkeit', attrSpan(p, 'workRate'), unknown) },
    { key: 'aggression' as const, e: attrEntry('Aggressivität', attrSpan(p, 'aggression'), unknown) },
  ];
  // Nach dem Karriereende keine Kurse/Mentoren mehr (game/formerPlayers.ts)
  const retired = isRetired(p);
  const own = !!g && p.clubId === g.managedClubId && !retired;
  const mentor = p.mentorId ? g?.players[p.mentorId] : undefined;
  const lang = languageStatus(g, p);
  const book = () => { if (g && bookLanguageCourse(g, p)) { bump((n) => n + 1); api?.onChange?.(); } };

  const rows: ReactNode[] = [
    <Row key="lang" label="Gesprochene Sprachen" tip={lang.learning
      ? { title: PROFILE_TIP.sprachen.title, text: `${lang.learning}: ${learnWord(lang.progress)}${lang.course ? `, im Sprachkurs seit ${utcDate(lang.course)}` : ''}. ${PROFILE_TIP.sprachen.text}` }
      : PROFILE_TIP.sprachen}>
      <span className="pp2-ellip">{[lang.mother, ...lang.learned].join(', ')}
        {lang.learning && <span className="dim">&nbsp;· lernt {lang.learning}{lang.course ? ' im Kurs' : ''}</span>}</span>
      {own && canBookCourse(g, p) && (
        <button type="button" className="b3 b3-s pp2-rowbtn" onClick={book} title={`Kostet einmalig ${fmtPrice(LANG_COURSE_COST)}`}>Sprachkurs</button>
      )}
    </Row>,
    <Row key="phase" label="Karrierephase" tip={PROFILE_TIP.karrierephase}>{PHASE_LABEL[careerPhase(p)]}</Row>,
    // Berater als Person (game/agents.ts): Name, Agentur, Verhältnis zu dir.
    ...(g && !retired ? [<AgentRow key="agent" g={g} p={p} />] : []),
    // Merkmale (engine/playerTraits.ts): fremde Spieler erst, wenn das Scouting ihn etwas kennt; Erklärung je Merkmal nach 1 s.
    <Row key="traits" label="Merkmale">{unknown ? <span className="dim">unbekannt</span> : <TraitChips list={traitsOf(p)} />}</Row>,
  ];
  if (own && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG) rows.push(
    <Row key="mentor" label="Mentor" tip={PROFILE_TIP.mentor}>
      <span className="pp2-ellip">{mentor ? mentor.fullName : <span className="dim">keiner</span>}</span>
      <button type="button" className="b3 b3-s pp2-rowbtn" onClick={() => openMentorPicker(p.id)}>{mentor ? 'Ändern' : 'Zuweisen'}</button>
    </Row>,
  );
  rows.push(<Row key="disc" label="Disziplin" tip={PROFILE_TIP.disziplin}>{disciplineText(p)}</Row>);
  if (p.intl?.caps) rows.push(<Row key="intl" label="Länderspiele" tip={PROFILE_TIP.laenderspiele}>{p.intl.caps} · {p.intl.goals} Tore{p.intl.tourn?.length ? <span className="dim"> · {p.intl.tourn.map((x) => `${x.t} (${x.res})`).join(', ')}</span> : null}</Row>);
  if (hall) rows.push(<Row key="hall" label="Halle" tip={PROFILE_TIP.halle}>{isHallSpecialist(g!, p.id) ? <b>Hallenspezialist · </b> : null}{hall.r.g} Tore in {hall.r.t} Turnieren<span className="dim">&nbsp;· Hallenruf {hall.ruf}</span></Row>);
  for (const r of healthRows(g, p)) if (rows.length < ROWS) rows.push(r);
  while (rows.length < ROWS) rows.push(<div key={`leer${rows.length}`} className="pp-line pp2-row pp2-row-empty"><span className="pp-line-lbl">&nbsp;</span><span /></div>);

  return (
    <div className="pp2-general">
      <div className="pp2-gen-top">
        <Section title="Persönlichkeit" right={sourceNote(v)}>
          <div className="chs-list">
            {pers.map(({ key, e }) => (
              <RestTip key={key} className="chs-row" tip={{ title: e.label, text: PERSONALITY_TIP[key] }}>
                <span className="chs-lbl">{e.label}</span>
                <CharacterScale e={e} />
                <span className={`chs-word${e.level == null ? ' none' : ''}`}>{e.word}</span>
              </RestTip>
            ))}
          </div>
        </Section>
        <Section title="Spielerdaten">
          <div className="pp-list pp2-gen-list">{rows.slice(0, Math.max(ROWS, rows.length))}</div>
        </Section>
      </div>

      <div className="pp2-tiles">
        {/* Reihenfolge Wunsch Pascal 12/2026: oben Körper und Laufbahn (Spiele = alle Profispiele der Karriere), unten Zustand.
            Zufriedenheit mit dem Vertrag steht im Reiter Vertrag. */}
        <Tile label="Alter" big={p.age} sub={utcDate(p.dateOfBirth)} />
        <Tile label="Größe" big={p.height} sub="cm" />
        <Tile label="Gewicht" big={p.weight} sub="kg" />
        <Tile label="Erfahrung" tip={PROFILE_TIP.erfahrung} big={<EstValue s={expS} color={false} />} sub={<span className="pp2-mini"><span style={{ width: `${exp}%` }} /></span>} />
        <Tile label="Spiele" tip={PROFILE_TIP.spiele} big={p.careerStats?.appearances ?? 0} sub={`${p.careerStats?.goals ?? 0} Tore`} />
        {retired ? <Tile label="Status" big={p.leftAbroad ? 'Ausland' : 'Karriereende'} sub={utcDate(p.retiredOn)} />
          : <Tile label="Status" icon={<span className={`pp2-avail${av.bad ? ' bad' : ''}`}><Icon name="medCross" size={26} /></span>}
            big={av.big} sub={av.sub} color={av.bad ? 'var(--neg)' : undefined} />}
        <StatusTile kind="fitness" v={fitness100(p)} />
        <StatusTile kind="frische" v={freshness100(p)} />
        <StatusTile kind="moral" v={playerMorale100(p)} />
        <StatusTile kind="form" v={form100(p)} />
      </div>
    </div>
  );
}

function AgentRow({ g, p }: { g: Game; p: Player }) {
  const a = agentFor(g, p);
  const year = yearOf(g.calendar.currentDate);
  if (!a) return <Row label="Berater" tip={PROFILE_TIP.berater}><span className="dim">verhandelt selbst</span></Row>;
  const tip = { title: `${agentKindLabel(a)} ${a.name}`, text: `${a.agency ? `${a.agency}. ` : ''}${agentTraitWords(a).join(', ')[0].toUpperCase()}${agentTraitWords(a).join(', ').slice(1)}, Einfluss ${powerWord(agentPower(a, year))}. Euer Verhältnis: ${agentRelationWord(a.rel)}. ${PROFILE_TIP.berater.text}` };
  return (
    <Row label="Berater" tip={tip}>
      <span className="pp2-ellip">{a.name}{a.agency && <span className="dim">&nbsp;· {a.agency}</span>}<span className="dim">&nbsp;· Verhältnis {agentRelationWord(a.rel)}</span></span>
    </Row>
  );
}
const powerWord = (x: number) => (x >= 0.8 ? 'sehr groß' : x >= 0.55 ? 'groß' : x >= 0.3 ? 'mittel' : 'gering');

function Row({ label, tip, children }: { label: string; tip?: RestTipContent; children: ReactNode }) {
  return <RestTip className="pp-line pp2-row" tip={tip}><span className="pp-line-lbl">{label}</span><span>{children}</span></RestTip>;
}
