# Eigentümer & Investoren im Weltfußball (Recherche 11/2026)

Wunsch Pascal: „Mehr Investoren als 9 – heutzutage ist die ganze Premier League mit Investoren durchsetzt, oder?“
Umsetzung: `src/data/worldInvestorsHistory.ts` (verfremdet), Ablauf `src/game/worldInvestors.ts`,
Messung `docs/research/world-economy-2026.md`.

## Lage 2023–2026 (Quellen)

- CIES Football Observatory, „Club ownership in Europe“ (06.03.2024, cies.ch): Klubs mit mindestens einem
  ausländischen Anteilseigner 2023/24 – Premier League 75 % (15), Ligue 1 61 % (11), Serie A 40 % (8),
  LaLiga 40 % (8), Bundesliga 11 % (2). In Mehrvereins-Gruppen: PL 70 %, L1 56 %, SA 45 %, LL 45 %, BL 28 %
  (gesamt 62 % der 341 untersuchten Klubs). 54 % der Auslandsinvestitionen 2019–2023 aus den USA
  (2023 fast zwei Drittel), 77 % des Private-Equity-Geldes, 51 Klubs (15 %) mit US-Mehrheitseigner.
- City A.M., „Premier League: US owners dominate over half of 20 clubs“ (Saison 2025/26): 11 der 20 Klubs mit
  US-Eigentümern (Arsenal, Aston Villa, Bournemouth, Chelsea, Crystal Palace, Everton, Fulham, Ipswich, Leeds,
  Liverpool, Manchester United), dazu Staatsfonds/Golf (Man City, Newcastle), Griechenland (Forest),
  heimische Unternehmer (Brentford, Brighton, Tottenham/ENIC).
- UEFA, „The European Club Finance and Investment Landscape“ 2024/2025 (ecfil.uefa.com): 2025 Übernahmen
  beherrschender Anteile bei 29 Erstligisten, 111 Deals in Europa, Trend zu Zweitligisten und Minderheiten.

## Übernahmen im Spiel (Vorbild → verfremdet)

| Jahr | Vorbild | Faktor | Art |
|---|---|---:|---|
| 1988 | Rangers (David Murray) | 1,6 | Unternehmer |
| 1990 | Parma (Parmalat) | 1,5 | Lebensmittelkonzern |
| 1991 | Blackburn (Jack Walker) | 1,8 | Mäzen |
| 1991 | PSG (Canal+) | 1,3 | Fernsehsender |
| 1992 | Lazio (Cragnotti/Cirio) | 1,5 | Lebensmittelunternehmer |
| 1995 | Inter (Moratti) | 1,4 | Öl-Familie |
| 1996 | Schachtar (Achmetow) | 1,8 | Bergbau |
| 1997 | Fulham (Al-Fayed) | 1,4 | Kaufhaus |
| 1997 | Wolfsburg (VW) | 1,4 | Werksverein (50+1-Ausnahme) |
| 2000 | Hoffenheim (Hopp) | 1,5 | Förderer (50+1-Ausnahme) |
| 2001 | Tottenham (ENIC) | 1,1 | Investmentgesellschaft |
| 2005 | Manchester United (Glazer) | 0,95 | fremdfinanziert |
| 2005 | Zenit (Gazprom) | 2,0 | Gaskonzern |
| 2005 | Salzburg (Red Bull) | 1,8 | Getränkekonzern |
| 2006 | Aston Villa (Lerner), Portsmouth (Gaydamak) | 1,2 / 1,4 | Unternehmer |
| 2007 | Liverpool (Hicks/Gillett), Arsenal (Kroenke) | 0,95 / 1,05 | US, fremdfinanziert |
| 2009 | Leipzig (Red Bull), Brighton (Bloom) | 1,8 / 1,2 | |
| 2010 | Liverpool (FSG), Leicester (King Power), West Ham, Málaga (Al-Thani), Olympiakos (Marinakis) | 1,15–1,7 | |
| 2011 | Monaco (Rybolowlew), QPR (Fernandes), Bournemouth (Demin), Roma (US), Anschi (Kerimow) | 1,1–2,2 | |
| 2013–2019 | Fulham (Khan), Valencia (Lim), Atlético (Wanda), Espanyol, Mallorca, Wolves (Fosun), Inter (Suning), Everton (Moshiri), Forest (Marinakis), Southampton (Gao), Girona (City-Gruppe), Milan (Elliott), Marseille (McCourt), Fiorentina (Commisso), Nizza (Ineos), Hertha (Windhorst), Başakşehir | 1,0–1,5 | |
| 2020–2024 | Burnley (ALK), Roma (Friedkin), West Ham (Křetínský), Chelsea (Clearlake/Boehly), Bournemouth (Foley), Southampton (Sport Republic), Milan (RedBird), Atalanta (Pagliuca), Como (Hartono), Lyon (Eagle), Leeds (49ers), Strasbourg (BlueCo), Manchester United (Ratcliffe), Everton (Friedkin), Inter (Oaktree) | 1,0–1,6 | |

Große Geldschübe (bereits vorher im Spiel, `data/worldInvestors.ts`): NASL/Cosmos 1975, AC Mailand 1986,
J.League 1993, Chelsea 2003, Man City 2008, PSG 2011, China 2015, Newcastle 2021, Saudi-Arabien 2023.

## Ab 2026 (Hintergrundprozess)

Erwartete neue Übernahmen je Saison (`GEN_RATE`): England 1,3, Italien 0,8, Frankreich 0,7, Spanien 0,45,
USA 0,4, Brasilien 0,35, Portugal/Belgien 0,3, Niederlande/Türkei 0,25, Deutschland 0,12 (50+1) usw.;
Arten (`GEN_KINDS`): US-Sportgruppe 38 % (Faktor 0,95–1,12), Finanzinvestor 20 % (1,0–1,15),
Mehrvereins-Gruppe 20 % (1,05–1,25), Milliardär 15 % (1,25–1,7), Staatsfonds 7 % (1,8–2,4); Laufzeit 4–15 Jahre;
höchstens 75 % der Erstligisten einer Liga gleichzeitig.
