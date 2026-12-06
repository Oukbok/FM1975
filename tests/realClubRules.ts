// Sperrliste echter Vereinsnamen (Kurzformen, Spitznamen) – gemeinsam für tests/realnames-test.ts
// (Quelltexte) und tests/clubnames-test.ts (erzeugte Heimatnamen, data/clubNames).
// Vereine (echte Namen, Kurzformen, Spitznamen). Städte allein sind erlaubt – Spielnamen = Stadt (+ Farbe).
export const CLUBS: RegExp[] = [
  /\bFC Bayern\b/, /\bBayern München\b/, /\b(?:die|den|der|dem|des|beim|vom|zum) Bayern\b(?!-)/, /\bBayern-(?:Profis|Spieler|Trainer|Manager|Präsident|Elf)\b/,
  /\b(?<!Bergisch )Gladbach\b/, /\bBorussia\b/, /\bBVB\b/, /\bSchalke\b/, /\bS04\b/, /\bHSV\b/, /\bWerder\b/, /\bEintracht\b/,
  /\bVfB\b/, /\bVfL\b/, /\b1\. FC\b/, /\bFC [A-ZÄÖÜ]/, /\b(?!Legacy FC\b)[A-ZÄÖÜ][a-zäöü]+ FC\b/, // Spieltitel „Legacy FC“ ausgenommen /\bSC Freiburg\b/, /\bSpVgg\b/, /\bTSV 1860\b/, /\bSechziger\b/,
  /\bBetze\b/, /\bFCK\b/, /\bKSC\b/, /\bHertha\b/, /\bDynamo\b/, /\bDinamo\b/, /\bCarl Zeiss\b/, /\bFortuna\b/, /\bArminia\b/,
  /\bAlemannia\b/, /\bBayer (?:0[45]|Leverkusen|Uerdingen)\b/, /\bWerkself\b/, /\bKickers\b/, /\bRot-Wei(?:ß|ss) (?:Essen|Oberhausen|Erfurt|Ahlen)\b/,
  /\bWaldhof\b/, /\bSt\. Pauli\b/, /\bHansa Rostock\b/, /\bUnion Berlin\b/, /\b(?:1\. FC )?Union\b(?= (?:Berlin|Köpenick))/, /\bLok(?:omotive)? Leipzig\b/,
  /\bChemie (?:Leipzig|Halle)\b/, /\bWismut\b/, /\bEnergie Cottbus\b/, /\bStahl (?:Brandenburg|Riesa|Eisenhüttenstadt)\b/,
  /\bVorwärts (?:Frankfurt|Berlin)\b/, /\bSachsenring\b/, /\bGreuther\b/, /\bRB Leipzig\b/, /\bRasenBallsport\b/, /\bTSG\b/,
  /\bKleeblatt\b/, /\bGeißböcke\b/, /\bFohlen(?:elf)?\b/, /\bKnappen\b/, /\bKönigsblau(?:en)?\b/, /\bRothosen\b/, /\bDie Roten Teufel\b/,
  /\bReal (?:Madrid|Sociedad|Betis|Saragossa|Valladolid|Mallorca|Oviedo)\b/, /\bBarça\b/, /\bJuventus\b/, /\bJuve\b/,
  /\bInter (?:Mailand|Milan)\b/, /\bAC (?:Mailand|Milan)\b/, /\bAjax\b/, /\bPSV\b/, /\bFeyenoord\b/, /\bLiverpool FC\b/,
  /\bManchester (?:United|City)\b/, /\bManU\b/, /\bChelsea\b/, /\bArsenal\b/, /\bTottenham\b/, /\bEverton\b/, /\bAston Villa\b/,
  /\bNottingham Forest\b/, /\bLeeds United\b/, /\bCeltic\b/, /\bRangers\b/, /\bBenfica\b/, /\bSporting (?:Lissabon|CP)\b/,
  /\bAnderlecht\b/, /\bSteaua\b/, /\bOlympique\b/, /\bParis Saint-Germain\b/, /\bPSG\b/, /\bAS Monaco\b/, /\bGalatasaray\b/,
  /\bFenerbah/, /\bBe[sş]ikta[sş]\b/, /\bRoter Stern\b/, /\bCrvena\b/, /\bPartizan\b/, /\bHajduk\b/, /\bDukla\b/, /\bSparta Prag\b/,
  /\bSlavia\b/, /\bFerencváros\b/, /\bHonvéd\b/, /\bÚjpest\b/, /\bRapid Wien\b/, /\bAustria Wien\b/, /\bClub Brügge\b/,
  /\bStandard Lüttich\b/, /\bMalmö FF\b/, /\bIFK\b/, /\bNapoli\b/, /\bSSC Neapel\b/, /\bLazio\b/, /\bAS Rom(?:a)?\b/, /\bFiorentina\b/,
  /\bAtlético\b/, /\bAtletico\b/, /\bAthletic Bilbao\b/, /\bBetis\b/, /\bSpartak\b/, /\b[CZ]SKA\b/, /\bZenit (?:St\.|Sankt)/, /\bSchachtar\b/,
  /\bShakhtar\b/, /\bRed Bull\b/, /\bFC Basel\b/, /\bGrasshopper\b/, /\bYoung Boys\b/, /\bOlympiakos\b/, /\bPanathinaikos\b/,
  /\b[A-ZÄÖÜ][a-zäöü]+er (?:SC|SV|FC|TSV|SpVgg)\b/, /\b(?:SC|SV|TSV|FSV|TuS|SSV|VfR|BSC|KFC|MSV|SpVgg) [A-ZÄÖÜ]/, /\bCosmos\b/, /\bBoca Juniors\b/,
  /\bAtalanta\b/, /\bSampdoria\b/, /\bGenoa\b/, /\bUdinese\b/, /\bTriestina\b/, /\bCremonese\b/, /\bReggina\b/, /\bSalernitana\b/,
  /\bTernana\b/, /\bCasertana\b/, /\bEspanyol\b/, /\bCelta\b/, /\bAlavés\b/, /\bRayo Vallecano\b/, /\bRecreativo\b/, /\bCastilla\b(?! y)/,
  /\bMarítimo\b/, /\bSalgueiros\b/, /\bFarense\b/, /\bFeirense\b/, /\bTirsense\b/, /\bBoavista\b/, /\bBelenenses\b/, /\bGil Vicente\b/,
  /\bRiver Plate\b/, /\bAl-(?:Hilal|Nassr|Ittihad|Ahly)\b/,
  // Andere Kontinente (data/world/continents/, Wunsch Pascal)
  /\bFlamengo\b/, /\bFluminense\b/, /\bCorinthians\b/, /\bPalmeiras\b/, /\bGrêmio\b/, /\bCruzeiro\b/, /\bPeñarol\b/,
  /\bColo-Colo\b/, /\bEstudiantes\b/, /\bIndependiente\b/, /\bVélez\b/, /\bCruz Azul\b/, /\bChivas\b/, /\bZamalek\b/,
  /\bMazembe\b/, /\bWydad\b/, /\bEspérance\b/, /\bKaizer Chiefs\b/, /\bSundowns\b/, /\bKashima Antlers\b/, /\bAuckland City\b/,
];
