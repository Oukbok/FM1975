import { useMemo, useState } from 'react';
import ClubCrest from '../../components/ClubCrest';
import Icon from '../../components/Icon';
import PlayerAvatar from '../../components/PlayerAvatar';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { NATIONALITIES } from '../../data/countryFlags';
import { CHARACTER_BG_FILE, newGameImage } from '../../data/newgameImages';
import { ManagerBackground, ManagerStyle, Player } from '../../types';
import Select from '../../ui/Select';
import {
  BG_DE, birthYearsFor, MONTHS, NewGameDraft, STYLE_DE, ageAtStart, allPreviewClubs, daysInMonth, fullName, managerFace,
} from './draft';

// Schritt 2: Charakter (nach dem Startjahr: Geburtsjahre und Vereinslisten richten sich danach) — Porträt mit „Aussehen“ (Platzhalter für den späteren Editor wie beim Trikot-Editor),
// Persönliches + Herkunft, Werdegang (= Ruf zu Beginn) und Spielstil.
const FLAG_OF: Record<string, string> = { Österreich: 'Oesterreich', Dänemark: 'Daenemark', Türkei: 'Tuerkei', Rumänien: 'Rumaenien' };

/** Ruf zu Beginn und Stärken je Werdegang (game/careerState.ts BG_BONUS, game/private/privateState.ts). */
const BG_FACTS: Record<ManagerBackground, { rep: string; perks: string[] }> = {
  legend: { rep: '+8', perks: ['Medien lieben dich', 'Großes Netzwerk'] },
  ex_pro: { rep: '+3', perks: ['Draht zur Mannschaft', 'Kennt die Kabine'] },
  tactician: { rep: '±0', perks: ['Taktik-Wissen', 'Gut vorbereitet'] },
  rookie: { rep: '−5', perks: ['Niemand erwartet etwas', 'Viel Luft nach oben'] },
};

const ClubSel = ({ value, onChange, exclude, label, year }: { value: string; onChange: (v: string) => void; exclude?: string; label: string; year: number }) => {
  const clubs = useMemo(() => allPreviewClubs(year), [year]);
  const sel = clubs.find((c) => c.id === value);
  return (
    <label className="ng-field">{label}
      <span className="ng-with-lead">
        {sel && <span className="ng-lead"><ClubCrest club={sel.club} size={26} /></span>}
        <Select className="ng-sel" size="l" value={value} onChange={(v) => onChange(v)}>
          <option value="">keiner</option>
          {clubs.filter((c) => c.id !== exclude).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </span>
    </label>
  );
};

export function StepCharacter({ d, set }: { d: NewGameDraft; set: (p: Partial<NewGameDraft>) => void }) {
  const age = ageAtStart(d);
  const face = managerFace(d.avatarSeed, fullName(d)) as unknown as Player;
  // Verlauf der gewürfelten Gesichter: zurückblättern, wenn das vorige besser gefiel.
  const [seeds, setSeeds] = useState<string[]>([d.avatarSeed]);
  const idx = Math.max(0, seeds.indexOf(d.avatarSeed));
  const reroll = () => { const s = Math.random().toString(36).slice(2, 8); setSeeds([...seeds.slice(0, idx + 1), s]); set({ avatarSeed: s }); };
  const go = (k: number) => { const s = seeds[idx + k]; if (s) set({ avatarSeed: s }); };
  const bg = newGameImage(CHARACTER_BG_FILE);
  return (
    <div className="ng-char">
      <section className="ng-panel ng-portrait-panel">
        <div className="ng-portrait-stage" style={bg ? { backgroundImage: `url(${bg})` } : undefined}>
          <PlayerAvatar player={{ ...face, age }} size={300} staff year={d.startYear} />
          <div className="ng-portrait-name">
            <b>{fullName(d) || 'Dein Name'}</b>
            <span><CountryFlag country={FLAG_OF[d.nationality] ?? d.nationality} height={16} /> {age} Jahre · {BG_DE[d.background].label}</span>
          </div>
        </div>
        <div className="ng-look">
          <h3 className="ng-h">Aussehen</h3>
          <div className="ng-look-row">
            <button type="button" className="ng-btn ghost square" aria-label="Voriges Gesicht" disabled={idx === 0} onClick={() => go(-1)}><Icon name="navPrev" size={20} /></button>
            <button type="button" className="ng-btn ghost grow" onClick={reroll}><Icon name="dice" size={20} /> Neues Gesicht</button>
            <button type="button" className="ng-btn ghost square" aria-label="Nächstes Gesicht" disabled={idx >= seeds.length - 1} onClick={() => go(1)}><Icon name="navNext" size={20} /></button>
          </div>
          <p className="ng-note">Der Charakter-Editor mit Frisur, Kleidung und Gesichtszügen folgt – bis dahin würfelst du dein Gesicht.</p>
        </div>
      </section>

      <section className="ng-panel">
        <h3 className="ng-h">Persönliches</h3>
        <div className="ng-grid2">
          <label className="ng-field">Vorname
            <input className="ng-input" autoFocus value={d.firstName} maxLength={24} placeholder="z. B. Max" onChange={(e) => set({ firstName: e.target.value })} />
          </label>
          <label className="ng-field">Nachname
            <input className="ng-input" value={d.lastName} maxLength={28} placeholder="z. B. Mustermann" onChange={(e) => set({ lastName: e.target.value })} />
          </label>
        </div>
        <div className="ng-field">Geburtsdatum
          <div className="ng-date">
            <Select className="ng-sel" size="l" value={d.birthDay} onChange={(v) => set({ birthDay: +v })}>
              {Array.from({ length: daysInMonth(d.birthYear, d.birthMonth) }, (_, i) => <option key={i} value={i + 1}>{i + 1}.</option>)}
            </Select>
            <Select className="ng-sel" size="l" value={d.birthMonth} onChange={(v) => set({ birthMonth: +v })}>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </Select>
            <Select className="ng-sel" size="l" value={d.birthYear} onChange={(v) => set({ birthYear: +v })}>
              {birthYearsFor(d.startYear).map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
        </div>
        <h3 className="ng-h ng-h-gap">Herkunft</h3>
        <div className="ng-grid2">
          <label className="ng-field">Nationalität
            <span className="ng-with-lead"><span className="ng-lead"><CountryFlag country={FLAG_OF[d.nationality] ?? d.nationality} height={16} /></span>
              <Select className="ng-sel" size="l" value={d.nationality} onChange={(v) => set({ nationality: v })}>
                {NATIONALITIES.map((n) => <option key={n} value={n}>{n}</option>)}
              </Select></span>
          </label>
          <label className="ng-field">Zweite Nationalität
            <Select className="ng-sel" size="l" value={d.nationality2} onChange={(v) => set({ nationality2: v })}>
              <option value="">keine</option>
              {NATIONALITIES.filter((n) => n !== d.nationality).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </label>
          <ClubSel year={d.startYear} label="Herzensverein" value={d.favoriteClubId} onChange={(v) => set({ favoriteClubId: v })} exclude={d.avoidClubId} />
          <ClubSel year={d.startYear} label="Niemals trainieren würde ich" value={d.avoidClubId} onChange={(v) => set({ avoidClubId: v })} exclude={d.favoriteClubId} />
        </div>
        <h3 className="ng-h ng-h-gap">Spielidee</h3>
        <div className="ng-seg">
          {(Object.keys(STYLE_DE) as ManagerStyle[]).map((s) => (
            <button key={s} type="button" className={d.style === s ? 'on' : ''} onClick={() => set({ style: s })}>{STYLE_DE[s]}</button>
          ))}
        </div>
        <p className="ng-note ng-push">Herzens- und „Niemals“-Verein stehen in deinem Profil; den „Niemals“-Verein bietet dir im Karrieremodus keiner an.</p>
      </section>

      <section className="ng-panel">
        <h3 className="ng-h">Werdegang · Ruf zu Beginn</h3>
        <div className="ng-bgcards">
          {(Object.keys(BG_DE) as ManagerBackground[]).map((b) => (
            <button key={b} type="button" data-bg={b} className={`ng-bgcard ${d.background === b ? 'on' : ''}`} onClick={() => set({ background: b })}>
              <span className="ng-bgcard-rep">{BG_FACTS[b].rep}<small>Ruf</small></span>
              <span className="ng-bgcard-txt"><b>{BG_DE[b].label}</b><small>{BG_DE[b].desc}</small>
                <em>{BG_FACTS[b].perks.join(' · ')}</em></span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
