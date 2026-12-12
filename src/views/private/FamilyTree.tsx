// =============================================================================
// Privat › Familie › Stammbaum mit Porträtkarten (Wahl Pascal 12.12.2026, Mockup foto/09 Variante 1):
// jede Person als Fotokarte (Gesicht, bei Frauen und Kindern ein Bild aus dem Privatleben),
// nach Generationen untereinander, Partner nebeneinander. Kinder tragen ihre Einschätzung
// (Lust auf Fußball, Talent, Führung, Bindung) und die Knöpfe „In die Jugend“ und „Geschenk“.
// =============================================================================
import type { Game } from '../../game/state';
import { ageOf, ensurePrivate, fullName, type Person } from '../../game/private/privateState';
import { gift, joinYouth } from '../../game/private/privateGame';
import { faceImageFor } from '../../components/faces/faceLookup';
import { managerFaceImage } from '../../components/faces/managerFaces';
import { yearOf } from '../../engine/economy';
import { personOf } from '../../game/person';
import { PhotoBar, PhotoCard, photoFor } from '../../ui/photo/PhotoKit';
import { personLine, ROLE_DE, talentWord } from './parts';

const PATH_DE: Record<NonNullable<Person['path']>, string> = { offen: 'Weg noch offen', spieler: 'Fußballer', manager: 'Sportmanagement', eigen: 'eigener Weg' };
const KID_DE = (p: Person) => (p.sex === 'm' ? 'Sohn' : 'Tochter');

/** Bild einer Person: du = dein Profilbild, Männer ab 16 ein Gesicht, sonst ein Bild aus dem Privatleben. */
function photoOf(g: Game, p: Person, self: string): string | null {
  const year = yearOf(g.calendar.currentDate);
  const age = ageOf(g, p);
  if (p.id === self) { const m = personOf(g)?.manager; if (m) return managerFaceImage(m, age, year)?.src ?? null; }
  if (p.sex === 'm' && age >= 16) {
    const pl = p.playerId ? (g.players[p.playerId] ?? g.youthPlayers[p.playerId]) : undefined;
    return faceImageFor(pl ? { id: pl.id, face: pl.face, birthYear: Number(p.birth.slice(0, 4)), age } : { id: `fam-${p.id}`, staff: age >= 30, year, age, birthYear: Number(p.birth.slice(0, 4)) })?.src ?? null;
  }
  return photoFor(year, { news: ['private'] }, `fam|${p.id}`);
}

function roleOf(p: Person, self: string, partnerId?: string): string {
  if (p.id === self) return 'du';
  if (p.id === partnerId) return p.sex === 'm' ? 'Partner' : 'Partnerin';
  if (p.role === 'kind') return KID_DE(p);
  return ROLE_DE[p.role];
}

function Card({ g, p, self, partnerId, act }: { g: Game; p: Person; self: string; partnerId?: string; act: (t: string) => void }) {
  const st = ensurePrivate(g);
  const age = ageOf(g, p);
  const isFace = p.id === self || (p.sex === 'm' && age >= 16);
  const lines = [`${personLine(g, p)} · ${roleOf(p, self, partnerId)}`];
  if (p.managed) lines.push(`Manager ${p.managed.from.slice(0, 4)}–${p.managed.to?.slice(0, 4) ?? 'heute'}`);
  const kid = p.role === 'kind' && p.alive && p.id !== self;
  if (kid) lines.push(`${PATH_DE[p.path ?? 'offen']}${age >= 6 ? ` · Talent ${talentWord(p.talent ?? 0)}` : ''}`);
  const canYouth = kid && p.sex === 'm' && !p.playerId && age >= 7 && age <= 17;
  return (
    <PhotoCard src={photoOf(g, p, self)} title={fullName(p)} lines={lines} on={p.id === self} dim={!p.alive}
      className={`pv2-card ${isFace ? 'face' : ''}`}>
      {kid && (
        <span className="pv2-kid">
          <span className="pv2-m">Fußball</span><PhotoBar v={(p.fussball ?? 0) / 100} />
          <span className="pv2-m">Führung</span><PhotoBar v={(p.fuehrung ?? 0) / 100} />
          <span className="pv2-m">Bindung</span><PhotoBar v={(p.bond ?? 0) / 100} />
        </span>
      )}
      {kid && (
        <span className="pk-btns">
          {canYouth && <button type="button" className="pk-btn" onClick={() => act(joinYouth(g, st, p))}>In die Jugend</button>}
          <button type="button" className="pk-btn" onClick={() => act(gift(g, p.id))}>Geschenk</button>
        </span>
      )}
    </PhotoCard>
  );
}

export function FamilyTree({ g, act }: { g: Game; act: (t: string) => void }) {
  const st = ensurePrivate(g);
  const people = Object.values(st.persons).filter((p) => p.role !== 'ex' || p.id === st.partnerId || p.parents?.length);
  const gens = [...new Set(people.map((p) => p.gen))].sort((a, b) => a - b);
  return (
    <div className="pv2-tree">
      {gens.map((gen, i) => (
        <div key={gen} className="pv2-gen">
          {i > 0 && <span className="pv2-v" />}
          <span className="pv2-cap">{gen === 0 ? 'Eltern' : `Generation ${gen}`}</span>
          <div className="pv2-row">
            {people.filter((p) => p.gen === gen).sort((a, b) => a.birth.localeCompare(b.birth)).map((p) => (
              <Card key={p.id} g={g} p={p} self={st.selfId} partnerId={st.partnerId} act={act} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
