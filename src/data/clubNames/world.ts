// =============================================================================
// Vereinsnamen: Arabische Welt, Maghreb, Iran/Afghanistan, Japan, China/Taiwan, Vietnam,
// Indonesien, Nordkorea. Umschrift lateinisch, wie sie Vereine dort selbst benutzen.
// =============================================================================
import { cap, fill, pick, pickV, specOrd, wordProfile, type Colour, type Profile } from './core';
import { IT } from './romance';

const II = { reserve: '{N} II' };
export const AR_P = wordProfile(['Al-Shabab', 'Al-Wahda', 'Al-Nasr', 'Al-Jazira', 'Al-Ittifaq', 'Al-Taawon', 'Al-Najma', 'Al-Fajr', 'Al-Nahda',
  'Al-Salam', 'Al-Karama', 'Al-Jaish', 'Al-Shorta', 'Al-Talaba', 'Al-Ansar', 'Al-Riyadi', 'Al-Sinaa', 'Al-Fatah', 'Al-Qadisiya', 'Al-Tadamon',
  'Al-Urooba', 'Al-Khaleej', 'Al-Hazm', 'Al-Raed', 'Al-Amal', 'Al-Wefaq', 'Al-Majd', 'Al-Hurriya', 'Al-Shaab', 'Al-Sahel'], { extra: II });
export const MAG_P = wordProfile(['Chabab', 'Mouloudia', 'Ittihad', 'Kawkab', 'Hilal', 'Nasr', 'Fath', 'Chabiba', 'Widad', 'Najm', 'Nadi',
  'Jeunesse Sportive {D}', 'Étoile Sportive {D}', 'Union Sportive {D}', 'Club Sportif {D}', 'Avenir Sportif {D}', 'Espoir Sportif {D}', 'Stade {D}'],
  { extra: II });

const FA_PUSH: Partial<Record<string, string>> = { red: 'Sorkhpushan', blue: 'Abipushan', green: 'Sabzpushan', yellow: 'Zardpushan',
  white: 'Sepidpushan', black: 'Siahpushan', violet: 'Banafshpushan', orange: 'Narenjipushan', sky: 'Asemanipushan', claret: 'Zereshkipushan' };
export const FA_P = wordProfile(['Shahrdari', 'Foolad', 'Naft', 'Sanat', 'Shahin', 'Paykan', 'Mes', 'Pars', 'Bargh', 'Rah Ahan', 'Daraei', 'Etka',
  'Pas', 'Damash', 'Sanat Naft', 'Kaveh', 'Homa', 'Oghab'], { colourWords: FA_PUSH, extra: II });

// Japan: Ort mit italienischem Farb- bzw. Fantasiewort, wie viele Vereine der dortigen Profiliga.
const JA_COL: Partial<Record<Colour, string>> = { red: 'Rosso', blue: 'Blu', green: 'Verde', yellow: 'Giallo', white: 'Bianco', black: 'Nero',
  violet: 'Viola', lilac: 'Lilla', orange: 'Arancio', sky: 'Celeste', claret: 'Amaranto', garnet: 'Granata', crimson: 'Cremisi', gold: 'Oro',
  silver: 'Argento', grey: 'Grigio', pink: 'Rosa', cream: 'Crema', navy: 'Notte', teal: 'Turchese' };
export const JA_P: Profile = {
  plain: (c, h, v) => fill(pickV(['Stella {C}', 'Fenice {C}', 'Vento {C}', 'Avanti {C}', 'Vittoria {C}', 'Sporting {C}', '{C} United', 'Tempesta {C}'], h, v, 3), { C: c }),
  colour: (c, spec, h, v) => {
    const x = spec.length === 1 ? JA_COL[spec[0]] ?? cap(spec[0]) : IT.colour('', spec, 0, 0).replace(/a$/, 'o').replace(/ù$/, 'ù').trim();
    return v === 0 ? `${x} ${c}` : `${x} ${pick(['Stella', 'Fenice', 'Vento', 'Avanti'], h + v)} ${c}`;
  },
  reserve: '{N} II',
};

// China/Taiwan: Pinyin-Kompositum aus Farbe und Sinnbild („Dalian Lanxing“).
const ZH_COL: Partial<Record<Colour, string>> = { red: 'Hong', blue: 'Lan', green: 'Lü', yellow: 'Huang', white: 'Bai', black: 'Hei', violet: 'Zi',
  lilac: 'Dingxiang', orange: 'Cheng', sky: 'Tianlan', claret: 'Zaohong', garnet: 'Shiliu', crimson: 'Feihong', gold: 'Jin', silver: 'Yin',
  grey: 'Hui', brown: 'He', pink: 'Fen', cream: 'Mi', navy: 'Zang', teal: 'Qing' };
const ZH_N = ['xing', 'long', 'ying', 'hu', 'shi', 'feng', 'ma', 'jian', 'hai', 'shan', 'he', 'yun'];
export const ZH_P: Profile = {
  plain: (c, h, v) => `${c} ${pickV(['Tianma', 'Huaxia', 'Yuanda', 'Weilai', 'Jianye', 'Xinghui', 'Tieren', 'Kaixuan', 'Changcheng', 'Shenzhou', 'Fengyun', 'Hengtong'], h, v, 3)}`,
  colour: (c, spec, h, v) => `${c} ${ZH_COL[spec[0]] ?? cap(spec[0])}${pickV(ZH_N, h + specOrd(spec), v, 5)}`,
  reserve: '{N} II',
};

// Vietnam: Betriebs- und Behördenvereine („Cảng Hải Phòng“) bzw. Ort + Farbe.
const VI_COL: Partial<Record<Colour, string>> = { red: 'Đỏ', blue: 'Xanh Lam', green: 'Xanh Lá', yellow: 'Vàng', white: 'Trắng', black: 'Đen',
  violet: 'Tím', orange: 'Cam', sky: 'Xanh Trời', claret: 'Đỏ Rượu', gold: 'Vàng Kim', pink: 'Hồng', silver: 'Bạc', grey: 'Xám' };
export const VI_P: Profile = {
  plain: (c, h, v) => `${pickV(['CLB', 'Công An', 'Cảng', 'Than', 'Xi Măng', 'Thép', 'Đường Sắt', 'Bưu Điện', 'Ngân Hàng', 'Hải Quan'], h, v, 3)} ${c}`,
  colour: (c, spec, h, v) => (v === 0 ? `${c} ${spec.map((s) => VI_COL[s] ?? s).join('-')}` : `${pick(['CLB', 'Thép', 'Cảng'], h + v)} ${c} ${spec.map((s) => VI_COL[s] ?? s).join('-')}`),
  reserve: '{N} II',
};

// Indonesien: „Persatuan …“/„PS …“, Farben auf Indonesisch („Merah Putih“).
const ID_COL: Partial<Record<Colour, string>> = { red: 'Merah', blue: 'Biru', green: 'Hijau', yellow: 'Kuning', white: 'Putih', black: 'Hitam',
  violet: 'Ungu', orange: 'Jingga', sky: 'Biru Langit', claret: 'Merah Marun', gold: 'Emas', pink: 'Merah Muda', silver: 'Perak', grey: 'Abu-Abu' };
export const ID_P: Profile = {
  plain: (c, h, v) => fill(pickV(['PS {C}', 'Persatuan Sepak Bola {C}', 'Persatuan {C}', 'Putra {C}', 'Laskar {C}', 'Bintang {C}', 'Garuda {C}', '{C} United'], h, v, 3), { C: c }),
  colour: (c, spec, h, v) => fill(pick(['PS {C} {X}', '{C} {X}', 'Persatuan {C} {X}'], h + v), { C: c, X: spec.map((s) => ID_COL[s] ?? s).join(' ') }),
  reserve: '{N} II',
};

export const KO_N_P = wordProfile(['Kigwancha', 'Rimyongsu', 'Amrokgang', 'Sobaeksu', 'Wolmido', 'Ryomyong', 'Hwaebul', 'Jebi', 'Sonbong', 'Kyonggongop'], { extra: II });
