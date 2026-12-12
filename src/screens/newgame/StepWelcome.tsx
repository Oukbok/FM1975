import { seasonLabelOf } from '../../data/world/countries';
import ClubCrest from '../../components/ClubCrest';
import PlayerAvatar from '../../components/PlayerAvatar';
import { expectedPosition } from '../../engine/environment';
import { ensureEnvironment } from '../../game/environmentGame';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { ageAtStart, clubBandVars, draftFaceImage, fullName, managerFace, type NewGameDraft } from './draft';
import PosBadge from '../../components/PosBadge';
import { NatFlag } from '../../components/competition/CountryFlag';
import KitImage from '../../components/kit/KitImage';
import { WelcomeNation } from './WelcomeNation';
import { InfoTip } from '../../ui/InfoTip';
import type { InfoKey } from '../../data/infoTexts';

// Schritt 6: Willkommen bei deinem Verein — echte Werte aus der eben erzeugten Spielwelt
const elf = (g: Game, ids: string[]) => ids.map((id) => g.players[id]).filter(Boolean).sort((a, b) => b.overall - a.overall);
const xiSum = (ps: Player[]) => ps.slice(0, 11).reduce((a, p) => a + p.overall, 0);

function Status({ title, value, text, invert, tip }: { title: string; value: number; text: string; invert?: boolean; tip: InfoKey }) {
  const v = Math.round(value);
  // Farbe nach Bedeutung: gut grün, mittel bernstein, kritisch rot (Mediendruck umgekehrt).
  const good = invert ? 100 - v : v;
  const tone = good >= 60 ? 'on' : good >= 35 ? 'warm' : 'hot';
  return (
    <div className="ng-status" data-tone={tone}>
      <div className="ng-status-head"><span>{title} <InfoTip k={tip} /></span><b>{v}<small> / 100</small></b></div>
      <div className="ng-meter"><i style={{ width: `${v}%` }} /></div>
      <p>{text}</p>
    </div>
  );
}

export function StepWelcome({ d, game }: { d: NewGameDraft; game: Game | null }) {
  if (!game) {
    return <div className="ng-wait"><div className="ng-wait-card"><span className="ng-spinner" /><b>Die Spielwelt wird aufgebaut</b><small>Kader, Spielpläne und Ligen für {seasonLabelOf(d.startYear)} …</small></div></div>;
  }
  if (d.nationalOnly) return <WelcomeNation d={d} game={game} />;
  const club = game.clubs[game.managedClubId];
  const squad = elf(game, club.playerIds);
  const best = squad[0];
  const leagueIds = game.table.rows.map((r) => r.clubId);
  const ranking = leagueIds.map((id) => ({ id, s: xiSum(elf(game, game.clubs[id]?.playerIds ?? [])) })).sort((a, b) => b.s - a.s);
  const realRank = ranking.findIndex((x) => x.id === club.id) + 1;
  const size = leagueIds.length;
  const target = expectedPosition(club.boardExpectation, size);
  const env = ensureEnvironment(game);
  const rep = club.reputation;
  const div = game.leagues.playerDivision.name;
  const press = rep >= 80 ? 'Ein großes Aufgebot an Reportern und Kameras begleitet deinen ersten Arbeitstag. Hier wird jedes Wort gedruckt.'
    : rep >= 65 ? 'Die Zeitungen der Region sind gespannt, wie du die Mannschaft aufstellst.'
      : 'Ein Lokalreporter schreibt ein paar Zeilen über den neuen Trainer – noch hast du Ruhe.';
  const board = `Der Vorstand erwartet: ${club.boardExpectation} (etwa Platz ${target}). Nach Kaderstärke liegt ihr realistisch auf Platz ${realRank} von ${size}.`;
  const fans = d.favoriteClubId === club.id ? 'Es ist dein Herzensverein – das hat sich in der Kurve schnell herumgesprochen.'
    : d.avoidClubId === club.id ? 'Ausgerechnet der Verein, den du nie trainieren wolltest. Die Fans wissen es zum Glück nicht.'
      : env.fanMood >= 60 ? 'Die Fans freuen sich auf die neue Saison.' : 'Die Fans sind abwartend – überzeuge sie auf dem Platz.';
  const face = managerFace(d.avatarSeed, fullName(d)) as unknown as Player;
  const cap = club.stadium?.capacity;
  return (
    <div className="ng-cols ng-cols-welcome ng-welcome" style={clubBandVars(club.colors.primary, club.colors.secondary)}>
      {/* Bühne in Vereinsfarben (Wunsch Pascal 30.11.: mehr Abwechslung, AAA): Farbschein, Streifen, Wappen als Wasserzeichen,
          großes Wappen mit Schein, Trikots und drei Kennzahlen-Kacheln. Farben aus clubBandVars (--club/--club-2). */}
      <section className="ng-panel ng-welcome-hero ng-clubband" style={clubBandVars(club.colors.primary, club.colors.secondary)}>
        <div className="ng-wh-bg" aria-hidden><span className="ng-wh-mark"><ClubCrest club={club} size={560} /></span></div>
        <div className="ng-welcome-mgr">
          <PlayerAvatar player={{ ...face, age: ageAtStart(d) }} image={draftFaceImage(d)} size={64} staff year={d.startYear} />
          <span><b>{fullName(d)}</b><small>{ageAtStart(d)} Jahre · {d.nationality}</small></span>
        </div>
        <span className="ng-wh-crest"><ClubCrest club={club} size={190} /></span>
        <h2 className="ng-welcome-title">Willkommen bei<br /><span>{club.name}</span></h2>
        <div className="ng-welcome-sub">Saison {seasonLabelOf(d.startYear)}</div>
        <div className="ng-wh-kits">
          <div><KitImage club={club} which="home" size={78} /><small>Heim</small></div>
          <div><KitImage club={club} which="away" size={78} /><small>Auswärts</small></div>
        </div>
        <div className="ng-wh-facts">
          <div><span>Liga</span><b>{div}</b></div>
          <div className="goal"><span>Saisonziel</span><b>{club.boardExpectation}</b></div>
          <div><span>{club.stadium?.name ?? 'Stadion'}</span><b>{cap ? `${cap.toLocaleString('de-DE')} Plätze` : '–'}</b></div>
        </div>
      </section>

      <section className="ng-panel ng-wl-squad">
        <h3 className="ng-h">Spielerkader</h3>
        <div className="ng-kpis">
          <div className="ng-kpi k1"><b>{squad.length}</b><span>Spieler</span></div>
          <div className="ng-kpi k2"><b>{Math.round(xiSum(squad) / Math.max(1, Math.min(11, squad.length)))}</b><span>Stärke 1. Elf</span></div>
          <div className="ng-kpi k3"><b>{Math.round(squad.reduce((a, p) => a + p.overall, 0) / Math.max(1, squad.length))}</b><span>Stärke Kader</span></div>
        </div>
        {best && <>
          <h3 className="ng-h">Bester Spieler</h3>
          <div className="ng-best" data-pid={best.id}>
            <PlayerAvatar player={best} club={club} size={120} />
            <div>
              <b>{best.fullName}</b>
              <small><PosBadge p={best} single /> {best.age} Jahre · <NatFlag nat={best.nationality} height={12} /></small>
              <div className="ng-best-ovr">{best.overall}<span>Stärke</span></div>
            </div>
          </div>
          <div className="rl rl-sm rl-players ng-keyplayers">
            {squad.slice(1, 5).map((p) => (
              <div key={p.id} className="rl-row" data-pid={p.id}>
                <span className="rl-rank"><PosBadge p={p} single /></span>
                <span className="rl-name">{p.fullName}</span>
                <span className="rl-num">{p.age} J.</span>
                <span className="rl-main">{p.overall}</span>
              </div>
            ))}
          </div>
        </>}
        <div className="ng-kv ng-push ng-wl-rank"><span>Realistischer Platz nach Stärke</span><b>{realRank}. von {size}</b></div>
      </section>

      <section className="ng-panel ng-wl-mood">
        <h3 className="ng-h">Erste Eindrücke</h3>
        <Status title="Mediendruck" tip="medienDruck" value={env.mediaPressure} text={press} invert />
        <Status title="Vertrauen des Vorstands" tip="vorstandVertrauen" value={club.boardConfidence ?? 60} text={board} />
        <Status title="Stimmung der Fans" tip="fanStimmung" value={env.fanMood} text={fans} />
        <p className="ng-note ng-hint ng-push">Danach folgt das Saison-Briefing mit deinen ersten Aufgaben.</p>
      </section>
    </div>
  );
}
