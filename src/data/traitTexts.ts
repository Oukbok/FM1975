// Namen und Erklärungen der Merkmale (engine/playerTraits.ts). Ohne Zahlen (Wunsch Pascal 12/2026):
// der Tooltip erscheint nach dem Ladekreis über dem Merkmal (components/player/TraitChips.tsx).
import type { TraitKey } from '../engine/playerTraits';

export const TRAIT_TEXT: Record<TraitKey, { label: string; text: string }> = {
  gierig: { label: 'Gierig', text: 'Geld steht für ihn an erster Stelle. Er verlangt mehr Gehalt, verzichtet kaum und wechselt für ein besseres Angebot auch zu einem kleineren Verein.' },
  genuegsam: { label: 'Genügsam', text: 'Das Gehalt ist ihm nicht so wichtig. Er gibt sich mit weniger zufrieden und verzichtet in schweren Zeiten eher.' },
  legionaer: { label: 'Legionär', text: 'Er zieht gern weiter. Kurze Verträge sind ihm lieber, nach ein paar Jahren am selben Ort wird er unruhig, und das Ausland reizt ihn.' },
  vereinstreu: { label: 'Vereinstreu', text: 'Er hängt an seinem Verein. Bei Vertragsverlängerungen kommt er dir entgegen und wechselt nie zum Erzrivalen.' },
  identifikationsfigur: { label: 'Identifikationsfigur', text: 'Seit vielen Jahren im Verein, mit großen Verdiensten, und den Fans ans Herz gewachsen. Ein Verkauf würde die Anhänger verärgern.' },
  heimatverbunden: { label: 'Heimatverbunden', text: 'Er fühlt sich in seiner Region zu Hause. Das Ausland reizt ihn kaum, und gegen Karriereende zieht es ihn zurück.' },
  karrierist: { label: 'Karrierist', text: 'Er will ganz nach oben. Er trainiert härter, wird auf der Bank schneller unzufrieden und schaut sich nach größeren Vereinen um.' },
  familienmensch: { label: 'Familienmensch', text: 'Die Familie geht vor. Weite Umzüge kommen kaum in Frage, dafür ist er ausgeglichen.' },
  grossesSpiel: { label: 'Großes-Spiel-Typ', text: 'Je größer die Bühne, desto besser. In Derbys, Endspielen und im Europapokal wächst er über sich hinaus.' },
  trainingsweltmeister: { label: 'Trainingsweltmeister', text: 'Unter der Woche glänzt er und lernt schneller. Wenn es am Spieltag darauf ankommt, wird er nervös.' },
  kaempfer: { label: 'Kämpfer', text: 'Er gibt nie auf. Liegt seine Mannschaft in der Schlussphase zurück, legt er noch einmal zu.' },
  schoenwetter: { label: 'Schönwetterfußballer', text: 'Bei Sonnenschein und Führung ein Genuss. Bei Regen, Schnee oder Rückstand taucht er ab.' },
  edeljoker: { label: 'Edeljoker', text: 'Von der Bank kommend sofort im Spiel und in den ersten Minuten besonders gefährlich. In der Startelf etwas schwächer, mit der Rolle auf der Bank zufrieden.' },
  mentalitaetsmonster: { label: 'Mentalitätsmonster', text: 'Liegt die Mannschaft zurück, reißt er seine Mitspieler mit.' },
  spezialist: { label: 'Spezialist', text: 'Er kann eine Position richtig, andere kaum. Neue Positionen lernt er langsamer.' },
  allrounder: { label: 'Allrounder', text: 'Er ist auf vielen Positionen zu gebrauchen und lernt neue schneller.' },
  standardspezialist: { label: 'Standardspezialist', text: 'Freistöße, Ecken oder Elfmeter sind seine Stärke – ein natürlicher Schütze.' },
  hitzkopf: { label: 'Hitzkopf', text: 'Ihm brennen schnell die Sicherungen durch. Er sieht deutlich öfter Rot.' },
  lebemann: { label: 'Lebemann', text: 'Er genießt das Leben neben dem Platz. Für junge Spieler ist er kein gutes Vorbild.' },
  vorzeigeprofi: { label: 'Vorzeigeprofi', text: 'Ein Profi durch und durch: Er zieht jede Reha konsequent durch und ist für junge Spieler ein starkes Vorbild.' },
  mentor: { label: 'Mentor', text: 'Ein erfahrener Spieler, der sich gern um junge Mitspieler kümmert. Eignet sich besonders als Mentor.' },
  unruhestifter: { label: 'Unruhestifter', text: 'Er sagt offen, was ihm nicht passt, und steckt andere mit seiner Unzufriedenheit an.' },
  sprachtalent: { label: 'Sprachtalent', text: 'Er lernt fremde Sprachen schnell und findet sich im Ausland rasch zurecht.' },
  medienliebling: { label: 'Medienliebling', text: 'Er sucht das Rampenlicht und gibt gern Interviews. Nach schwachen Spielen reagiert er empfindlich auf Kritik.' },
};
