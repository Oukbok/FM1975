// Schritt „Anpfiff“ im Modus „nur Nationaltrainer“ (Wunsch Pascal 30.11.2026): gleiche Bühne wie beim
// Verein (StepWelcome.tsx), aber Nation statt Verein – Flagge groß, Weltrangliste/Ziel/Vertrag, die
// besten Kandidaten des Landes und Vertrauen des Verbands. Werte aus der eben erzeugten Spielwelt.
import { seasonLabelOf } from '../../data/world/countries';
import PlayerAvatar from '../../components/PlayerAvatar';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { countryOfNat } from '../../data/countryFlags';
import { activeJob } from '../../game/national/nationalJob';
import { natName } from '../../game/national/nationalGame';
import { jobCalendar } from '../../game/national/nationalJobView';
import { allStrengths, pickSquad, startingXI } from '../../game/national/pool';
import { worldRank } from '../../game/national/ranking';
import { nationAccent } from '../../views/national/natColors';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { ageAtStart, clubBandVars, draftFaceImage, fullName, managerFace, type NewGameDraft } from './draft';

const fmtDate = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;

export function WelcomeNation({ d, game }: { d: NewGameDraft; game: Game }) {
  const job = activeJob(game);
  const nat = job?.nat ?? d.nationalTeam;
  const today = game.calendar.currentDate;
  const acc = nationAccent(nat);
  const squad = pickSquad(game, nat, today);
  const xi = startingXI(squad);
  const best = [...squad].sort((a, b) => b.ov - a.ov);
  const strengths = [...allStrengths(game, today).entries()].sort((a, b) => b[1] - a[1]);
  // Rang wie beim Ziel des Verbands (goalFor), sonst nach der Stärke aller Nationen.
  const sRank = job?.goal?.rank ?? strengths.findIndex(([c]) => c === nat) + 1;
  const sOf = job?.goal?.of ?? strengths.length;
  const wr = worldRank(game, nat);
  const next = jobCalendar(game).filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const face = managerFace(d.avatarSeed, fullName(d)) as unknown as Player;
  const key = countryOfNat(nat);
  const trust = job?.trust ?? 60;
  const sTone = sRank <= 6 ? 'on' : sRank <= 16 ? 'warm' : 'hot';
  const avgAge = squad.length ? Math.round(squad.reduce((a, c) => a + c.age, 0) / squad.length * 10) / 10 : 0;
  return (
    <div className="ng-cols ng-cols-welcome ng-welcome" style={clubBandVars(acc.primary, acc.secondary)}>
      <section className="ng-panel ng-welcome-hero ng-clubband ng-wh-nation" style={clubBandVars(acc.primary, acc.secondary)}>
        <div className="ng-wh-bg" aria-hidden />
        <div className="ng-welcome-mgr">
          <PlayerAvatar player={{ ...face, age: ageAtStart(d) }} image={draftFaceImage(d)} size={64} staff year={d.startYear} />
          <span><b>{fullName(d)}</b><small>{ageAtStart(d)} Jahre · {d.nationality}</small></span>
        </div>
        <span className="ng-wh-crest ng-wh-flag">{key ? <CountryFlag country={key} height={128} noLink /> : null}</span>
        <h2 className="ng-welcome-title">Nationaltrainer<br /><span>{natName(nat)}</span></h2>
        <div className="ng-welcome-sub">Saison {seasonLabelOf(d.startYear)} · ohne Verein, ganz für das Nationalteam</div>
        <div className="ng-wh-facts">
          <div><span>Weltrangliste</span><b>{wr ? `Rang ${wr.rank}` : '–'}</b></div>
          <div className="goal"><span>Ziel des Verbands</span><b>{job?.goal?.label ?? '–'}</b></div>
          <div><span>Vertrag bis</span><b>{job?.untilKey ?? '–'}</b></div>
        </div>
      </section>

      <section className="ng-panel ng-wl-squad">
        <h3 className="ng-h">Dein Kandidatenkreis</h3>
        <div className="ng-kpis">
          <div className="ng-kpi k1"><b>{squad.length}</b><span>Im Aufgebot</span></div>
          <div className="ng-kpi k2"><b>{xi.length ? Math.round(xi.reduce((a, c) => a + c.ov, 0) / xi.length) : '–'}</b><span>Ø Stärke 1. Elf</span></div>
          <div className="ng-kpi k3"><b>{avgAge.toLocaleString('de-DE')}</b><span>Ø Alter</span></div>
        </div>
        {best[0] && <>
          <h3 className="ng-h">Dein bester Spieler</h3>
          <div className="ng-best" data-pid={best[0].full ? best[0].id : undefined}>
            {best[0].full && game.players[best[0].id] ? <PlayerAvatar player={game.players[best[0].id]} size={120} /> : null}
            <div>
              <b>{best[0].name}</b>
              <small>{[best[0].pos, `${best[0].age} Jahre`, game.clubs[best[0].clubId]?.name].filter(Boolean).join(' · ')}</small>
              <div className="ng-best-ovr">{best[0].ov}<span>Stärke</span></div>
            </div>
          </div>
          <div className="rl rl-sm rl-players ng-keyplayers">
            {best.slice(1, 5).map((c) => (
              <div key={c.id} className="rl-row">
                <span className="rl-rank ng-wl-pos">{c.pos}</span>
                <span className="rl-name">{c.name}</span>
                <span className="rl-num">{c.age} J.</span>
                <span className="rl-main">{c.ov}</span>
              </div>
            ))}
          </div>
        </>}
        <div className="ng-kv ng-push ng-wl-rank"><span>Stärke-Rang für das nächste Turnier</span><b>{sRank ? `${sRank}. von ${sOf}` : '–'}</b></div>
      </section>

      <section className="ng-panel ng-wl-mood">
        <h3 className="ng-h">Erste Eindrücke</h3>
        <div className="ng-status" data-tone={trust >= 60 ? 'on' : trust >= 35 ? 'warm' : 'hot'}>
          <div className="ng-status-head"><span>Vertrauen des Verbands</span><b>{trust}<small> / 100</small></b></div>
          <div className="ng-meter"><i style={{ width: `${trust}%` }} /></div>
          <p>{job?.goal ? `Der Verband erwartet: ${job.goal.label}. Nach Stärke liegt ${natName(nat)} auf Rang ${job.goal.rank} von ${job.goal.of}.` : 'Der Verband gibt dir Zeit.'}</p>
        </div>
        <div className="ng-status" data-tone={sTone}>
          <div className="ng-status-head"><span>Erwartung der Öffentlichkeit</span><b>{sRank <= 6 ? 'Hoch' : sRank <= 16 ? 'Mittel' : 'Gering'}</b></div>
          <div className="ng-meter"><i style={{ width: `${Math.max(6, 100 - ((sRank - 1) / Math.max(1, sOf - 1)) * 94)}%` }} /></div>
          <p>{sRank <= 6 ? 'Das Land will Titel sehen – jede Nominierung wird diskutiert.' : sRank <= 16 ? 'Die Fans hoffen auf ein Turnier mit Überraschungen.' : 'Niemand erwartet viel – jede Überraschung zählt doppelt.'}</p>
        </div>
        <div className="ng-status" data-tone="on">
          <div className="ng-status-head"><span>Nächster Termin</span><b>{next ? fmtDate(next.date) : '–'}</b></div>
          <p>{next ? next.line.replace(/^Nationalteam: /, '') : 'Der Verband meldet sich mit den nächsten Länderspielen.'}</p>
        </div>
        <p className="ng-note ng-hint ng-push">Ohne Verein siehst du Nationalteam, Spielerpool, Wettbewerbe und Privat – der Vereinsfußball läuft ohne dich weiter.</p>
      </section>
    </div>
  );
}
