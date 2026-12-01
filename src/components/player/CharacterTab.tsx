// Reiter „Charakter“ (Wunsch Pascal: die früher verdeckten Werte sichtbar): Abschnitt
// „Charakter und Einstellung“ mit Professionalität, Ehrgeiz, Anpassungsfähigkeit, Konstanz
// und Nervenstärke in Worten + 5-Stufen-Skala (game/characterView.ts – eigene Spieler genau,
// fremde nach Kenntnisstand des Scoutings), darunter Disziplin und Führung in Worten (früher
// Abschnitt „Auftreten“ im Reiter Allgemein). Passt ohne Scrollen auch bei 1366×768. Die mentalen Attribute bleiben in den Fähigkeiten links.
import type { Player } from '../../types';
import { attrSpan, spanText } from '../../game/knowledge';
import { useClubProfile } from '../club/ClubLink';
import { characterViewOf, type CharacterView } from '../../game/characterView';
import { knowWord } from '../../game/playerPool';
import { InfoTip } from '../../ui/InfoTip';
import type { InfoKey } from '../../data/infoTexts';
import { LEVEL_WORDS, levelOf, type CharacterKey } from '../../data/characterWords';
import { CharacterScale } from './CharacterScale';
import { Section } from './shared';
import { disciplineText, leadershipText } from './profileData';
import { traitsOf } from '../../engine/playerTraits';
import TraitChips from './TraitChips';
import { MENTOR_MAX_AGE, MENTOR_MIN_YOUNG } from '../../engine/characterGrowth';
import { openMentorPicker } from './MentorModal';

/** i-Hilfe je Wert (Text = CHARACTER_INFO, siehe data/infoTexts.ts). */
const TIP: Record<CharacterKey, InfoKey> = {
  professionalism: 'trainingsfleiss', ambition: 'ehrgeiz', adaptability: 'anpassung', consistency: 'konstanz', bigMatchTemperament: 'nervenstaerke',
};

function sourceNote(v: CharacterView): string {
  if (v.source === 'Trainerteam') return 'Trainerteam · genau';
  const k = knowWord(v.knowledge);
  if (v.accuracy === 'genau') return `Scouts · genau (${k})`;
  if (v.accuracy === 'grob') return `Scouts · grobe Einschätzung (${k})`;
  return `Scouts · ${k}`;
}

const levelWord = (v: number) => LEVEL_WORDS[levelOf(v) - 1];

export default function CharacterTab({ p }: { p: Player }) {
  const g = useClubProfile()?.game;
  const v = characterViewOf(g, p);
  const leadS = attrSpan(p, 'leadership'); // fremde Spieler: Spanne (game/knowledge.ts)
  const lead = leadS.mid;
  const own = !!g && p.clubId === g.managedClubId;
  const mentor = p.mentorId ? g?.players[p.mentorId] : undefined;
  return (
    <div className="pp2-char">
      <Section title={<>Charakter und Einstellung<InfoTip k="charakterwerte" /></>} right={sourceNote(v)}>
        <div className="chs-list">
          {v.entries.map((e) => (
            <div key={e.key} className="chs-row">
              <span className="chs-lbl">{e.label}<InfoTip k={TIP[e.key]} /></span>
              <CharacterScale e={e} />
              <span className={`chs-word${e.level == null ? ' none' : ''}`}>{e.word}</span>
            </div>
          ))}
        </div>
        {v.accuracy === 'unbekannt' && <p className="chs-hint">Scouting, Berichte und Verhandlungen machen ihn bekannter.</p>}
        <div className="pp-list chs-more">
          {/* Merkmale (engine/playerTraits.ts): fremde Spieler erst, wenn das Scouting ihn etwas kennt. */}
          <div className="pp-line pp2-row"><span className="pp-line-lbl">Merkmale</span>
            {v.accuracy === 'unbekannt' ? <span className="dim">unbekannt</span> : <TraitChips list={traitsOf(p)} />}</div>
          {own && p.age <= MENTOR_MAX_AGE && p.age >= MENTOR_MIN_YOUNG && (
            <div className="pp-line pp2-row"><span className="pp-line-lbl">Mentor<InfoTip k="mentor" /></span>
              <span>{mentor ? mentor.fullName : <span className="dim">keiner</span>}{' '}
                <button type="button" className="b3 b3-s mentor-open" onClick={() => openMentorPicker(p.id)}>{mentor ? 'Ändern' : 'Zuweisen'}</button></span></div>
          )}
          <div className="pp-line pp2-row"><span className="pp-line-lbl">Disziplin</span><span>{disciplineText(p)}</span></div>
          <div className="pp-line pp2-row"><span className="pp-line-lbl">Führungsqualitäten</span><span>{leadershipText(lead)} <span className="dim">({spanText(leadS)})</span></span></div>
          {/* Spielerwerte 2.0 (12/2026): Lauffreudigkeit und Aggressivität stehen als Persönlichkeit hier statt unter den Fähigkeiten. */}
          <div className="pp-line pp2-row"><span className="pp-line-lbl">Lauffreudigkeit</span><span>{levelWord(attrSpan(p, 'workRate').mid)} <span className="dim">({spanText(attrSpan(p, 'workRate'))})</span></span></div>
          <div className="pp-line pp2-row"><span className="pp-line-lbl">Aggressivität</span><span>{levelWord(attrSpan(p, 'aggression').mid)} <span className="dim">({spanText(attrSpan(p, 'aggression'))})</span></span></div>
        </div>
      </Section>
    </div>
  );
}
