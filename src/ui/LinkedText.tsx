// Fließtext mit klickbaren Spieler-, Vereins- und Ländernamen (Wunsch Pascal; Register game/nameIndex.ts).
import { Fragment, useMemo } from 'react';
import type { Game } from '../game/state';
import type { Player } from '../types';
import { lastNameRefs, linkParts, nameIndex } from '../game/nameIndex';
import { PlayerLink } from '../components/playerMenu/PlayerLink';
import { ClubLink } from '../components/club/ClubLink';
import { CountryName } from '../components/competition/CountryFlag';
import { isGerman, lookupLines } from '../i18n';

/** Gespeicherten deutschen Meldungstext in die Spielsprache (Zeile für Zeile, siehe lookupLines). */
const localText = (s: string) => (isGerman() || !s ? s : lookupLines(s) ?? s);

export function LinkedText({ g, text, people }: { g: Game; text: string | undefined; people?: Pick<Player, 'id' | 'lastName' | 'fullName'>[] }) {
  const parts = useMemo(() => linkParts(g, localText(text ?? ''), people?.length ? lastNameRefs(people) : undefined), [g, text, people, g.calendar.currentDate]);
  return (
    <>
      {parts.map((p, i) => typeof p === 'string'
        ? <Fragment key={i}>{p}</Fragment>
        : p.ref.kind === 'player' ? <PlayerLink key={i} id={p.ref.id} className="txt-link" mark={false}>{p.text}</PlayerLink>
        : p.ref.kind === 'country' ? <CountryName key={i} country={p.ref.id} className="txt-link">{p.text}</CountryName>
        : <ClubLink key={i} id={p.ref.id} className="txt-link">{p.text}</ClubLink>)}
    </>
  );
}

/** Vereinsname, von dem nur der Text gespeichert ist (z. B. `TransferRecord.fromClub`): über das
 *  Namensregister klickbar, unbekannt oder mehrdeutig = einfacher Text. */
export function ClubByName({ g, name }: { g: Game; name: string | undefined }) {
  const ref = name ? nameIndex(g).get(name.trim()) : undefined;
  return ref?.kind === 'club' ? <ClubLink id={ref.id}>{name}</ClubLink> : <>{name}</>;
}
