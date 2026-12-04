// =============================================================================
// ALLE ÜBRIGEN NATIONALMANNSCHAFTEN DER WELT (Wunsch Pascal 12/2026: „Integriere
// alle Wettbewerbe für Nationalmannschaften der Welt“). Ergänzt data/nationalTeams.ts
// `NATIONS` um jedes Mitglied des Weltverbands, das dort noch fehlt.
// -----------------------------------------------------------------------------
// Je Nation: Kürzel, Verband, Stärke als Elo-Punkte am 1.7. von 1975/85/95/2005/15/25
// (grobe Einordnung nach den öffentlichen Elo-Verläufen, keine Messung – die
// Grundstärke ergibt sich daraus über `eloFromBase` rückwärts), Bestehen bzw.
// Aufnahme in den Weltverband (`from`/`to`), Verbandswechsel und die Namensliste
// der erzeugten Nationalspieler (data/nationNames.ts bzw. eine Herkunft aus
// data/origins.ts). Spieler dieser Länder gibt es in der Spielwelt kaum – das
// Aufgebot füllt game/national/fill.ts mit Spielern aus der heimischen Liga.
// =============================================================================
import type { Conf, NationDef } from './nationalTeams';

type Elo6 = [number, number, number, number, number, number];
interface Row { code: string; conf: Conf; elo: Elo6; names: string; from?: number; to?: number; confFrom?: [number, Conf]; emFrom?: number }

const r = (code: string, conf: Conf, elo: Elo6, names: string, more: Partial<Row> = {}): Row => ({ code, conf, elo, names, ...more });

/** Elo → Grundstärke (Umkehrung von data/eloAnchors.ts `eloFromBase`), auf eine Stelle gerundet. */
const toBase = (elo: number) => Math.round(((elo - 450) / 17.8) * 10) / 10;

export const WORLD_NATION_ROWS: Row[] = [
  // ---- Europa ---------------------------------------------------------------
  r('LUX', 'UEFA', [1150, 1150, 1200, 1100, 1300, 1450], 'lux'),
  r('MLT', 'UEFA', [1250, 1250, 1300, 1250, 1250, 1250], 'mlt'),
  r('CYP', 'UEFA', [1250, 1300, 1400, 1450, 1400, 1300], 'gre'),
  r('FRO', 'UEFA', [1150, 1150, 1250, 1200, 1300, 1350], 'fro', { from: 1988 }),
  r('LIE', 'UEFA', [1000, 1000, 1050, 1150, 1100, 1050], 'sui', { from: 1994 }),
  r('SMR', 'UEFA', [900, 900, 850, 800, 750, 800], 'ita', { from: 1988 }),
  r('AND', 'UEFA', [1000, 1000, 1000, 1000, 1000, 1050], 'esp', { from: 1996 }),
  r('GIB', 'UEFA', [950, 950, 950, 950, 950, 950], 'eng', { from: 2014 }),
  r('KOS', 'UEFA', [1450, 1450, 1450, 1450, 1450, 1500], 'alb', { from: 2016 }),
  r('MNE', 'UEFA', [1550, 1550, 1550, 1550, 1600, 1500], 'srb', { from: 2007 }),
  r('BLR', 'UEFA', [1500, 1500, 1500, 1550, 1550, 1450], 'rus', { from: 1992 }),
  r('MDA', 'UEFA', [1350, 1350, 1350, 1350, 1350, 1300], 'rou', { from: 1992 }),
  r('EST', 'UEFA', [1300, 1300, 1300, 1350, 1350, 1350], 'est', { from: 1992 }),
  r('LVA', 'UEFA', [1350, 1350, 1350, 1450, 1300, 1250], 'lva', { from: 1992 }),
  r('LTU', 'UEFA', [1450, 1450, 1450, 1450, 1400, 1300], 'ltu', { from: 1992 }),
  r('GEO', 'UEFA', [1500, 1500, 1500, 1500, 1550, 1650], 'geo', { from: 1992 }),
  r('ARM', 'UEFA', [1300, 1300, 1300, 1450, 1500, 1400], 'arm', { from: 1992 }),
  r('AZE', 'UEFA', [1300, 1300, 1300, 1350, 1400, 1400], 'aze', { from: 1992 }),
  r('KAZ', 'AFC', [1400, 1400, 1400, 1350, 1450, 1450], 'kaz', { from: 1994, confFrom: [2002, 'UEFA'] }),
  // ---- Südamerika -----------------------------------------------------------
  r('BOL', 'CONMEBOL', [1600, 1600, 1700, 1550, 1500, 1500], 'per'),
  r('VEN', 'CONMEBOL', [1300, 1300, 1350, 1600, 1650, 1700], 'col'),
  // ---- Nord- und Mittelamerika, Karibik ---------------------------------------
  r('JAM', 'CONCACAF', [1450, 1350, 1550, 1600, 1600, 1600], 'carib_en'),
  r('HON', 'CONCACAF', [1500, 1600, 1600, 1650, 1650, 1550], 'crc'),
  r('SLV', 'CONCACAF', [1500, 1550, 1550, 1450, 1450, 1400], 'crc'),
  r('GUA', 'CONCACAF', [1450, 1500, 1500, 1550, 1450, 1500], 'mex'),
  r('PAN', 'CONCACAF', [1250, 1300, 1400, 1600, 1700, 1700], 'col'),
  r('HAI', 'CONCACAF', [1550, 1450, 1350, 1400, 1500, 1500], 'hai'),
  r('TRI', 'CONCACAF', [1500, 1500, 1550, 1600, 1550, 1450], 'carib_en'),
  r('CUB', 'CONCACAF', [1450, 1400, 1350, 1400, 1350, 1300], 'mex'),
  r('NCA', 'CONCACAF', [1100, 1100, 1100, 1150, 1300, 1400], 'crc'),
  r('SUR', 'CONCACAF', [1350, 1400, 1300, 1250, 1300, 1450], 'carib_nl'),
  r('GUY', 'CONCACAF', [1150, 1200, 1150, 1300, 1300, 1300], 'carib_en'),
  r('BLZ', 'CONCACAF', [1000, 1000, 1050, 1050, 1150, 1050], 'carib_en', { from: 1986 }),
  r('ANT', 'CONCACAF', [1300, 1250, 1200, 1200, 1200, 1200], 'carib_nl', { to: 2010 }),
  r('CUW', 'CONCACAF', [1350, 1350, 1350, 1350, 1350, 1550], 'carib_nl', { from: 2011 }),
  r('ARU', 'CONCACAF', [1000, 1000, 1000, 1000, 1000, 1000], 'carib_nl', { from: 1988 }),
  r('BER', 'CONCACAF', [1200, 1250, 1200, 1250, 1200, 1200], 'carib_en'),
  r('BAH', 'CONCACAF', [950, 950, 950, 900, 900, 850], 'carib_en'),
  r('BRB', 'CONCACAF', [1150, 1150, 1200, 1150, 1100, 1050], 'carib_en'),
  r('ATG', 'CONCACAF', [1050, 1100, 1150, 1150, 1200, 1100], 'carib_en'),
  r('DMA', 'CONCACAF', [1000, 1000, 1050, 1050, 1050, 1050], 'carib_en'),
  r('GRN', 'CONCACAF', [1050, 1100, 1150, 1250, 1150, 1150], 'carib_en'),
  r('LCA', 'CONCACAF', [1000, 1050, 1100, 1100, 1050, 1000], 'carib_en'),
  r('VIN', 'CONCACAF', [1050, 1100, 1200, 1150, 1050, 1100], 'carib_en'),
  r('SKN', 'CONCACAF', [1000, 1050, 1150, 1250, 1200, 1150], 'carib_en', { from: 1992 }),
  r('DOM', 'CONCACAF', [1000, 1000, 1050, 1150, 1300, 1300], 'mex'),
  r('PUR', 'CONCACAF', [1000, 1000, 1000, 1050, 1150, 1200], 'mex'),
  r('CAY', 'CONCACAF', [900, 900, 900, 900, 850, 850], 'carib_en', { from: 1992 }),
  r('TCA', 'CONCACAF', [750, 750, 750, 750, 700, 700], 'carib_en', { from: 1998 }),
  r('VGB', 'CONCACAF', [800, 800, 800, 800, 750, 750], 'carib_en', { from: 1996 }),
  r('VIR', 'CONCACAF', [750, 750, 750, 750, 750, 750], 'carib_en', { from: 1998 }),
  r('AIA', 'CONCACAF', [700, 700, 700, 700, 650, 650], 'carib_en', { from: 1996 }),
  r('MSR', 'CONCACAF', [800, 800, 800, 750, 800, 850], 'carib_en', { from: 1996 }),
  // ---- Afrika ---------------------------------------------------------------
  r('COD', 'CAF', [1550, 1450, 1500, 1550, 1650, 1700], 'cod'),
  r('MLI', 'CAF', [1450, 1400, 1450, 1650, 1650, 1700], 'sahel'),
  r('GAB', 'CAF', [1300, 1400, 1550, 1500, 1550, 1550], 'cmr'),
  r('TOG', 'CAF', [1450, 1400, 1400, 1550, 1450, 1400], 'civ'),
  r('ZAM', 'CAF', [1550, 1600, 1700, 1600, 1600, 1550], 'south_af'),
  r('LBR', 'CAF', [1250, 1250, 1400, 1400, 1250, 1300], 'gha'),
  r('GUI', 'CAF', [1550, 1500, 1500, 1600, 1550, 1550], 'sahel'),
  r('BFA', 'CAF', [1250, 1300, 1400, 1500, 1650, 1650], 'sahel'),
  r('BEN', 'CAF', [1150, 1150, 1200, 1450, 1450, 1500], 'civ'),
  r('NIG', 'CAF', [1150, 1150, 1200, 1250, 1400, 1350], 'sahel'),
  r('CPV', 'CAF', [1200, 1200, 1250, 1350, 1650, 1650], 'luso_af', { from: 1986 }),
  r('GNB', 'CAF', [1150, 1150, 1150, 1150, 1350, 1400], 'luso_af', { from: 1986 }),
  r('GAM', 'CAF', [1250, 1300, 1250, 1350, 1350, 1450], 'sahel'),
  r('SLE', 'CAF', [1300, 1300, 1450, 1350, 1350, 1400], 'gha'),
  r('MTN', 'CAF', [1150, 1150, 1150, 1150, 1400, 1450], 'sahel'),
  r('CGO', 'CAF', [1500, 1450, 1450, 1400, 1450, 1400], 'cmr'),
  r('CTA', 'CAF', [1150, 1150, 1150, 1150, 1300, 1300], 'cmr'),
  r('CHA', 'CAF', [1150, 1150, 1150, 1250, 1250, 1150], 'sahel'),
  r('EQG', 'CAF', [1100, 1100, 1100, 1150, 1450, 1450], 'cmr', { from: 1986 }),
  r('STP', 'CAF', [1000, 1000, 1000, 1000, 1050, 1000], 'luso_af', { from: 1986 }),
  r('ANG', 'CAF', [1300, 1350, 1450, 1550, 1450, 1450], 'luso_af', { from: 1980 }),
  r('MOZ', 'CAF', [1250, 1300, 1300, 1400, 1400, 1450], 'luso_af', { from: 1980 }),
  r('ZIM', 'CAF', [1350, 1450, 1500, 1550, 1450, 1450], 'south_af', { from: 1980 }),
  r('MWI', 'CAF', [1350, 1450, 1400, 1400, 1400, 1350], 'south_af'),
  r('TAN', 'CAF', [1300, 1300, 1300, 1300, 1350, 1400], 'east_af'),
  r('KEN', 'CAF', [1400, 1400, 1450, 1450, 1400, 1450], 'east_af'),
  r('UGA', 'CAF', [1550, 1450, 1350, 1350, 1450, 1450], 'east_af'),
  r('ETH', 'CAF', [1350, 1300, 1250, 1250, 1350, 1250], 'eth'),
  r('SUD', 'CAF', [1450, 1350, 1250, 1400, 1300, 1350], 'sud'),
  r('SSD', 'CAF', [1100, 1100, 1100, 1100, 1100, 1150], 'ssd', { from: 2012 }),
  r('ERI', 'CAF', [1150, 1150, 1150, 1150, 1050, 1050], 'eth', { from: 1994 }),
  r('DJI', 'CAF', [900, 900, 900, 900, 850, 900], 'som', { from: 1994 }),
  r('SOM', 'CAF', [1000, 1000, 1000, 950, 950, 950], 'som'),
  r('RWA', 'CAF', [1150, 1200, 1250, 1450, 1350, 1350], 'east_af'),
  r('BDI', 'CAF', [1200, 1250, 1350, 1350, 1400, 1400], 'east_af'),
  r('MAD', 'CAF', [1300, 1350, 1300, 1350, 1350, 1450], 'ind_ocean'),
  r('MRI', 'CAF', [1200, 1200, 1200, 1200, 1150, 1050], 'ind_ocean'),
  r('SEY', 'CAF', [1000, 1000, 1000, 1000, 950, 900], 'ind_ocean', { from: 1986 }),
  r('COM', 'CAF', [1000, 1000, 1000, 1000, 1150, 1350], 'ind_ocean', { from: 2005 }),
  r('NAM', 'CAF', [1300, 1300, 1300, 1350, 1400, 1400], 'south_af', { from: 1992 }),
  r('BOT', 'CAF', [1100, 1100, 1150, 1300, 1350, 1350], 'south_af'),
  r('LES', 'CAF', [1100, 1100, 1150, 1150, 1250, 1250], 'south_af'),
  r('SWZ', 'CAF', [1050, 1050, 1150, 1200, 1250, 1200], 'south_af'),
  r('LBY', 'CAF', [1300, 1450, 1300, 1400, 1450, 1450], 'egy'),
  // ---- Asien ----------------------------------------------------------------
  r('UAE', 'AFC', [1250, 1450, 1500, 1550, 1650, 1550], 'uae'),
  r('IRQ', 'AFC', [1500, 1650, 1550, 1600, 1650, 1650], 'levant'),
  r('KUW', 'AFC', [1450, 1650, 1500, 1500, 1450, 1400], 'ksa'),
  r('BHR', 'AFC', [1300, 1400, 1350, 1550, 1450, 1500], 'ksa'),
  r('OMA', 'AFC', [1150, 1250, 1350, 1550, 1500, 1500], 'ksa'),
  r('YAR', 'AFC', [1100, 1100, 1100, 1100, 1100, 1100], 'ksa', { to: 1989 }),
  r('YMD', 'AFC', [1100, 1100, 1100, 1100, 1100, 1100], 'ksa', { to: 1989 }),
  r('YEM', 'AFC', [1100, 1100, 1150, 1200, 1250, 1250], 'ksa', { from: 1990 }),
  r('JOR', 'AFC', [1250, 1300, 1350, 1550, 1600, 1650], 'levant'),
  r('SYR', 'AFC', [1400, 1500, 1450, 1450, 1550, 1450], 'levant'),
  r('LIB', 'AFC', [1200, 1250, 1300, 1350, 1450, 1400], 'levant'),
  r('PLE', 'AFC', [1200, 1200, 1200, 1250, 1400, 1500], 'levant', { from: 1998 }),
  r('IND', 'AFC', [1350, 1300, 1200, 1200, 1150, 1250], 'south_asia'),
  r('PAK', 'AFC', [1050, 1050, 1000, 1000, 950, 950], 'pak'),
  r('BAN', 'AFC', [1150, 1150, 1100, 1050, 1000, 1000], 'south_asia'),
  r('SRI', 'AFC', [1000, 1000, 1000, 1000, 950, 900], 'south_asia'),
  r('NEP', 'AFC', [1000, 1050, 1000, 1000, 1050, 1000], 'south_asia'),
  r('BHU', 'AFC', [700, 700, 700, 700, 750, 800], 'south_asia', { from: 2000 }),
  r('MDV', 'AFC', [1000, 1000, 1050, 1150, 1100, 1000], 'south_asia', { from: 1986 }),
  r('AFG', 'AFC', [900, 900, 900, 900, 1100, 1050], 'pak'),
  r('PRK', 'AFC', [1600, 1550, 1450, 1550, 1550, 1450], 'kor'),
  r('HKG', 'AFC', [1350, 1400, 1300, 1250, 1250, 1200], 'chn'),
  r('MAC', 'AFC', [900, 900, 900, 900, 850, 850], 'chn'),
  r('TPE', 'AFC', [1150, 1100, 1050, 1000, 1050, 1100], 'chn'),
  r('MNG', 'AFC', [900, 900, 900, 900, 950, 1000], 'mng'),
  r('THA', 'AFC', [1350, 1350, 1400, 1450, 1450, 1500], 'tha'),
  r('MAS', 'AFC', [1500, 1450, 1350, 1300, 1250, 1350], 'malay'),
  r('SIN', 'AFC', [1300, 1300, 1300, 1350, 1250, 1250], 'malay'),
  r('IDN', 'AFC', [1400, 1350, 1350, 1350, 1250, 1350], 'malay'),
  r('PHI', 'AFC', [1000, 1000, 1000, 1050, 1350, 1300], 'phi'),
  r('VIE', 'AFC', [1300, 1250, 1300, 1400, 1450, 1500], 'vie', { from: 1976 }),
  r('LAO', 'AFC', [1000, 1000, 1000, 1000, 1000, 950], 'indochina'),
  r('CAM', 'AFC', [1000, 1000, 1000, 950, 950, 950], 'indochina'),
  r('MYA', 'AFC', [1450, 1350, 1300, 1200, 1250, 1200], 'indochina'),
  r('BRU', 'AFC', [900, 900, 900, 900, 850, 850], 'malay'),
  r('TLS', 'AFC', [800, 800, 800, 800, 900, 900], 'luso_af', { from: 2005 }),
  r('GUM', 'AFC', [800, 800, 800, 800, 950, 850], 'pacific', { from: 1996 }),
  r('UZB', 'AFC', [1550, 1550, 1550, 1600, 1650, 1650], 'central_asia', { from: 1994 }),
  r('TJK', 'AFC', [1350, 1350, 1350, 1300, 1350, 1450], 'central_asia', { from: 1994 }),
  r('TKM', 'AFC', [1350, 1350, 1350, 1350, 1300, 1300], 'central_asia', { from: 1994 }),
  r('KGZ', 'AFC', [1200, 1200, 1200, 1200, 1300, 1350], 'central_asia', { from: 1994 }),
  // ---- Ozeanien -------------------------------------------------------------
  r('FIJ', 'OFC', [1250, 1250, 1250, 1300, 1300, 1300], 'pacific'),
  r('TAH', 'OFC', [1250, 1250, 1200, 1200, 1200, 1200], 'pacific_fr'),
  r('NCL', 'OFC', [1300, 1300, 1300, 1300, 1250, 1250], 'pacific_fr', { from: 2004 }),
  r('PNG', 'OFC', [1050, 1050, 1050, 1050, 1150, 1150], 'pacific'),
  r('SOL', 'OFC', [1150, 1150, 1200, 1300, 1300, 1250], 'pacific', { from: 1988 }),
  r('VAN', 'OFC', [1150, 1150, 1150, 1150, 1200, 1200], 'pacific_fr', { from: 1988 }),
  r('SAM', 'OFC', [900, 900, 900, 900, 950, 900], 'pacific', { from: 1986 }),
  r('TGA', 'OFC', [900, 900, 900, 900, 900, 900], 'pacific', { from: 1994 }),
  r('ASA', 'OFC', [600, 600, 600, 600, 650, 700], 'pacific', { from: 1998 }),
  r('COK', 'OFC', [900, 900, 900, 900, 900, 850], 'pacific', { from: 1994 }),
];

/** Namensliste bzw. Herkunft der erzeugten Spieler je Nation (auch für bestehende Nationen ohne Herkunft). */
export const NATION_NAMES: Record<string, string> = {
  ...Object.fromEntries(WORLD_NATION_ROWS.map((x) => [x.code, x.names])),
  SEN: 'sen', ALB: 'alb', ROU: 'rou', ISL: 'fro', FIN: 'swe', IRL: 'eng', WAL: 'eng', NIR: 'eng', BUL: 'srb', ISR: 'levant',
  SVK: 'cze', CZE: 'cze', SVN: 'cro', BIH: 'srb', MKD: 'srb', UKR: 'rus', CAN: 'usa', GDR: 'ger', TCH: 'cze', YUG: 'yug', URS: 'rus',
};

/** Nationen der Welt im Format von data/nationalTeams.ts (Grundstärke aus den Elo-Stützwerten). */
export const WORLD_NATIONS: NationDef[] = WORLD_NATION_ROWS.map((x) => ({
  code: x.code, conf: x.conf, base: x.elo.map(toBase) as NationDef['base'],
  ...(x.from != null ? { from: x.from } : {}), ...(x.to != null ? { to: x.to } : {}),
  ...(x.confFrom ? { confFrom: x.confFrom } : {}),
}));
