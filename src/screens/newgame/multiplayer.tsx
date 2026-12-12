// =============================================================================
// Neues Spiel › Multiplayer (Hot Seat, game/hotseat.ts): Mitspieler-Schritt, Reiter je Manager,
// persönliche Felder je Manager (alles andere – Startjahr, Land, Liga, Optionen – teilen alle).
// =============================================================================
import Icon from '../../components/Icon';
import { fullName, type NewGameDraft } from './draft';

/** Felder, die jeder Manager selbst wählt. */
export const PERSONAL_KEYS = [
  'firstName', 'lastName', 'birthDay', 'birthMonth', 'birthYear', 'nationality', 'nationality2', 'avatarSeed', 'faceKey', 'faceUpload', 'sex',
  'favoriteClubId', 'avoidClubId', 'style', 'background', 'skills', 'story', 'privateLife', 'clubId',
] as const satisfies readonly (keyof NewGameDraft)[];
const PERSONAL = new Set<string>(PERSONAL_KEYS);

/** Änderung aufteilen: [persönlich, gemeinsam]. */
export function splitPersonal(p: Partial<NewGameDraft>): [Partial<NewGameDraft>, Partial<NewGameDraft>] {
  const own: Record<string, unknown> = {}, shared: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) (PERSONAL.has(k) ? own : shared)[k] = v;
  return [own as Partial<NewGameDraft>, shared as Partial<NewGameDraft>];
}

/** Startwerte eines weiteren Managers: leerer Name, eigenes Gesicht, Verein wird im Schritt Vereine vergeben. */
export function personDefaults(d: NewGameDraft): Partial<NewGameDraft> {
  return {
    firstName: '', lastName: '', birthDay: 1, birthMonth: 1, birthYear: d.birthYear, nationality: d.nationality, nationality2: '',
    avatarSeed: Math.random().toString(36).slice(2, 8), faceKey: undefined, faceUpload: undefined, sex: undefined,
    favoriteClubId: '', avoidClubId: '', style: 'balanced', background: 'ex_pro', story: d.story, privateLife: d.privateLife, clubId: '',
  };
}

/** Reiter „Manager 1 … 4“ über Charakter, Fähigkeiten und Vereine. */
export function PersonTabs({ persons, active, onPick }: { persons: NewGameDraft[]; active: number; onPick: (i: number) => void }) {
  return (
    <div className="ng-persons" role="tablist" aria-label="Manager">
      {persons.map((p, i) => (
        <button key={i} type="button" role="tab" aria-selected={i === active} className={i === active ? 'on' : ''} onClick={() => onPick(i)}>
          <Icon name="person" size={18} /> <span>Manager {i + 1}</span>{fullName(p) ? <small translate="no">{fullName(p)}</small> : null}
        </button>
      ))}
    </div>
  );
}

/** Schritt „Mitspieler“: Anzahl der Manager (2–4). */
export function StepPlayers({ count, setCount }: { count: number; setCount: (n: number) => void }) {
  return (
    <section className="ng-panel ng-players">
      <h3 className="ng-h">Wie viele Manager?</h3>
      <div className="ng-modes">
        {[2, 3, 4].map((n) => (
          <button key={n} type="button" className={`ng-mode ${count === n ? 'on' : ''}`} onClick={() => setCount(n)}>
            <b>{n} Manager</b><small>{n} Personen an einem Rechner, jede mit eigenem Verein.</small>
          </button>
        ))}
      </div>
      <ul className="ng-players-rules">
        <li>Ihr spielt abwechselnd an diesem Rechner. Oben in der Kopfleiste steht, wer am Zug ist; dort gebt ihr den Zug auch weiter.</li>
        <li>Die Zeit läuft für alle. Muss ein Manager handeln (eigenes Spiel, offene Entscheidung), hält sie an und der Übergabe-Bildschirm ruft ihn.</li>
        <li>Startjahr, Land und Optionen gelten für alle. Namen, Fähigkeiten und Vereine wählt jeder selbst.</li>
        <li>Vorerst spielen alle Manager in derselben Liga.</li>
      </ul>
    </section>
  );
}
