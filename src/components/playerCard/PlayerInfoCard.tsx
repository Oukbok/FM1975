// =============================================================================
// Spieler-Infokarte (Wunsch Pascal, Vorbild EA Fussball Manager): schwebendes Fenster
// fester Größe (CARD_W × CARD_H UI-Pixel) mit allem Wichtigen auf einen Blick.
//   Kopf    großes Gesicht + Wappen, Nummer + Name, Position(en), Alter/Geburtstag,
//           Nation mit Flagge, Verein mit Wappen, Kaderrolle; rechts Stärke, Marktwert,
//           Gehalt, Vertragsende
//   Mitte   alle Attribute gruppiert wie im Spielerprofil (player/shared.ts, Schlüsselstriche
//           aus `attrTiers`), rechts Info-Spalte und Positionseignung (Vertrautheit je Position)
//   Fuß     Potenzial als Sterne, Moral, Zufriedenheit, Form, Ansehen (Fähigkeit nur als Stärke-Zahl, Wunsch Pascal)
// Zeigt nie mehr als das Profil: Potenzial als Spanne aus dem Wissenssystem (game/knowledge.ts,
// dieselbe wie im Transfermarkt), Charakter erst ab derselben Kenntnis wie im Profil, verdeckte Werte gar nicht.
// Reine Anzeige – geöffnet über PlayerCardFloat.tsx; CSS `styles/28-playercard.css`.
// =============================================================================
import { LeaderName } from '../player/LeaderMark';
import type { Club, Player, Position } from '../../types';
import type { Game } from '../../game/state';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import PosBadge from '../PosBadge';
import { NatFlag } from '../competition/CountryFlag';
import { ScoutStarBar, squadOf } from '../../views/shared';
import { fmtPrice, fmtWage, condColor, vColor } from '../../ui/format';
import { personaKnown } from '../../game/knowledge';
import { worldClubInfo } from '../../game/worldPool';
import { personaOf, personaTitle } from '../../engine/persona';
import { expectedRole, ROLE_DE } from '../../engine/loanDeal';
import { FormIcon, MoraleIcon, form100, playerMorale100, statusLevel, statusWord } from '../status';
import { footText } from '../player/ProfileHead';
import { bestPositions, nationName } from '../player/profileData';
import { PLAYER_TYPE, POS_DE, utcDate } from '../player/shared';
import { CardAttributes, CardPositions } from './PlayerCardParts';

// Größe: so groß wie der Inhalt (Wunsch Pascal), Schrift in derselben Größe wie die Seite
// dahinter – die Karte wächst nur mit der UI-Skalierung (kein eigener Zoom mehr).

/** Ansehen in Worten – reine Anzeige aus Stärke und Länderspielen (kein verdeckter Wert). */
function standing(p: Player): string {
  const words = ['Unbekannt', 'Regional bekannt', 'Solider Profi', 'Etablierter Profi', 'Nationaler Star', 'Internationaler Star'];
  let i = p.overall >= 86 ? 5 : p.overall >= 80 ? 4 : p.overall >= 72 ? 3 : p.overall >= 64 ? 2 : p.overall >= 55 ? 1 : 0;
  if ((p.intl?.caps ?? 0) >= 25) i = Math.min(5, i + 1);
  return words[i];
}

/** Rolle im eigenen Kader (nach Stärke in der Positionsgruppe), Jugend/Leihe gesondert. */
function roleOf(g: Game | undefined, p: Player): string {
  if (p.isYouth) return 'Jugendspieler';
  if (!g) return '—';
  const squad = squadOf(g, p.clubId);
  if (!squad.some((x) => x.id === p.id)) return '—';
  return ROLE_DE[expectedRole(p, squad)];
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="pc-fact"><span>{label}</span><b>{children}</b></div>;
}

export default function PlayerInfoCard({ p, g }: { p: Player; g?: Game }) {
  const club: Club | undefined = g?.clubs[p.clubId];
  const world = !club && g && p.clubId ? worldClubInfo(g, p.clubId) : undefined;
  const clubName = club?.name ?? world?.name ?? 'Vereinslos';
  const mine = !!g && p.clubId === g.managedClubId;
  const known = mine || personaKnown(g, p); // eine Kenntnis wie überall (game/knowledge.ts)
  const best = bestPositions(p);
  const pos: Position = best[0]?.pos ?? p.naturalPosition;
  const foot = footText(p);
  const c = p.contract;
  const mor = playerMorale100(p);
  const frm = form100(p);
  const sat = Math.round(c.satisfaction ?? 60);
  const caps = p.intl?.caps ?? 0;

  return (
    <div className="pc-card" style={{ ['--club' as string]: club?.colors.primary ?? 'var(--border)' }}>
      <header className="pc-head">
        <div className="pc-portrait">
          {club && <span className="pc-crest"><ClubCrest club={club} size={50} /></span>}
          <span className="pc-face"><PlayerAvatar key={p.id} player={p} club={club} size={130} priority /></span>
        </div>
        <div className="pc-id">
          <h2 className="pc-name">{p.shirtNumber ? <span className="pc-no">{p.shirtNumber}</span> : null}<LeaderName p={p}>{p.fullName}</LeaderName></h2>
          <div className="pc-posline">
            <PosBadge p={p} />
            <span>{POS_DE[p.naturalPosition] ?? p.naturalPosition}</span>
            <span className="pc-dim">· {PLAYER_TYPE[p.naturalPosition] ?? '—'}</span>
          </div>
          <div className="pc-meta">
            <span><b>{p.age}</b> Jahre <span className="pc-dim">· geb. {utcDate(p.dateOfBirth)}</span></span>
            <span className="pc-nat"><NatFlag nat={p.nationality} height={14} />{nationName(p.nationality)}</span>
          </div>
          <div className="pc-meta">
            <span className="pc-club">{club && <ClubCrest club={club} size={20} />}{clubName}</span>
            <span><span className="pc-dim">Rolle</span> <b>{roleOf(g, p)}</b></span>
            {p.transferListed && <span className="pc-tag">Transferliste</span>}
            {p.loan && <span className="pc-tag">{p.loan.fromClubId === g?.managedClubId ? 'Verliehen' : 'Leihe'}</span>}
          </div>
        </div>
        <div className="pc-keys">
          <div className="pc-ovr"><span>Stärke</span><b style={{ color: vColor(p.overall) }}>{p.overall}</b></div>
          <div className="pc-money">
            <Fact label="Marktwert">{fmtPrice(c.transferValue)}</Fact>
            <Fact label="Gehalt">{fmtWage(c.weeklyWage)}</Fact>
            <Fact label="Vertrag bis">{utcDate(c.expiryDate)}</Fact>
          </div>
        </div>
      </header>

      <div className="pc-body">
        <CardAttributes p={p} pos={pos} />
        <aside className="pc-side">
          <div className="pc-sh">Info</div>
          <Fact label="Größe · Gewicht">{p.height} cm · {p.weight} kg</Fact>
          <Fact label="Starker Fuß">{foot.strong}{foot.weak && <em> · {foot.weak}</em>}</Fact>
          <Fact label="Charakter"><span className={known ? '' : 'pc-dim'}>{g ? (known ? personaTitle(personaOf(p)) : 'noch unbekannt') : '—'}</span></Fact>
          <Fact label="Ansehen">{standing(p)}</Fact>
          <Fact label="Länderspiele">{caps ? `${caps} ${caps === 1 ? 'Spiel' : 'Spiele'} · ${p.intl?.goals ?? 0} ${p.intl?.goals === 1 ? 'Tor' : 'Tore'}` : 'keine'}</Fact>
          <CardPositions p={p} best={best.map((b) => b.pos)} />
        </aside>
      </div>

      <footer className="pc-foot">
        <div className="pc-fk"><span>Potenzial</span><ScoutStarBar p={p} g={g} size={19} /></div>
        <div className="pc-fk"><span>Moral</span><b><MoraleIcon value={mor} size={20} />{statusWord('moral', statusLevel('moral', mor))}</b></div>
        <div className="pc-fk"><span>Form</span><b><FormIcon value={frm} size={20} />{statusWord('form', statusLevel('form', frm))}</b></div>
        <div className="pc-fk"><span>Zufriedenheit</span><b><i className="pc-sat" style={{ color: condColor(sat) }}>{sat}</i>mit dem Vertrag</b></div>
      </footer>
    </div>
  );
}
