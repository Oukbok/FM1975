// Umzug des Desktop-Benutzerordners „1975 A Football Manager“/„Legacy FC“/„Pitchside“ → „Pitchside Legacy“ (desktop/userdir.cjs), ohne Electron.
// Aufruf: npm run test:userdir
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const { prepareUserDir, USER_DIR, MARKER } = createRequire(import.meta.url)('../desktop/userdir.cjs');
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'OK  ' : 'FEHL'} ${msg}`); if (!ok) fails++; };
const fresh = () => mkdtempSync(join(tmpdir(), 'userdir-'));

// 1) Alter Ordner mit Spielständen, localStorage und IndexedDB → wird kopiert, alter bleibt.
{
  const root = fresh();
  const old = join(root, '1975 A Football Manager');
  mkdirSync(join(old, 'saves'), { recursive: true });
  mkdirSync(join(old, 'Local Storage', 'leveldb'), { recursive: true });
  mkdirSync(join(old, 'IndexedDB', 'app_fm1975_0.indexeddb.leveldb'), { recursive: true });
  mkdirSync(join(old, 'Cache'), { recursive: true });
  writeFileSync(join(old, 'saves', 'slot1.pitchsidesave'), 'STAND');
  writeFileSync(join(old, 'Local Storage', 'leveldb', '000003.log'), 'EINSTELLUNGEN');
  writeFileSync(join(old, 'Local Storage', 'leveldb', 'LOCK'), '');
  writeFileSync(join(old, 'IndexedDB', 'app_fm1975_0.indexeddb.leveldb', '000005.ldb'), 'WAPPEN');
  writeFileSync(join(old, 'Cache', 'x'), 'egal');
  const r = prepareUserDir(root);
  const dir = join(root, USER_DIR);
  check(r.dir === dir && r.migratedFrom === old && !r.error, 'Umzug meldet neuen Ordner');
  check(readFileSync(join(dir, 'saves', 'slot1.pitchsidesave'), 'utf8') === 'STAND', 'Spielstand kopiert');
  check(readFileSync(join(dir, 'Local Storage', 'leveldb', '000003.log'), 'utf8') === 'EINSTELLUNGEN', 'localStorage kopiert');
  check(readFileSync(join(dir, 'IndexedDB', 'app_fm1975_0.indexeddb.leveldb', '000005.ldb'), 'utf8') === 'WAPPEN', 'IndexedDB kopiert');
  check(!existsSync(join(dir, 'Cache')) && !existsSync(join(dir, 'Local Storage', 'leveldb', 'LOCK')), 'Cache und Sperrdateien nicht kopiert');
  check(existsSync(join(dir, MARKER)), 'Hinweisdatei im neuen Ordner');
  check(readFileSync(join(old, 'saves', 'slot1.pitchsidesave'), 'utf8') === 'STAND', 'alter Ordner unverändert');
  check(!existsSync(`${dir}.umzug`), 'kein Zwischenordner übrig');
  // 2) Zweiter Start: nichts passiert, neuer Ordner wird nicht überschrieben.
  writeFileSync(join(dir, 'saves', 'slot1.pitchsidesave'), 'NEUER');
  const r2 = prepareUserDir(root);
  check(r2.dir === dir && r2.migratedFrom === null, 'zweiter Start zieht nicht erneut um');
  check(readFileSync(join(dir, 'saves', 'slot1.pitchsidesave'), 'utf8') === 'NEUER', 'neuer Stand bleibt');
  rmSync(root, { recursive: true, force: true });
}

// 3) Neuinstallation ohne alten Ordner: neuer Ordner, kein Umzug.
{
  const root = fresh();
  const r = prepareUserDir(root);
  check(r.dir === join(root, USER_DIR) && r.migratedFrom === null && readdirSync(root).length === 0, 'Neuinstallation ohne Umzug');
  rmSync(root, { recursive: true, force: true });
}

// 4) Abgebrochene frühere Kopie (Zwischenordner liegt noch) → wird verworfen und neu kopiert.
{
  const root = fresh();
  mkdirSync(join(root, '1975 A Football Manager', 'saves'), { recursive: true });
  writeFileSync(join(root, '1975 A Football Manager', 'saves', 'a.pitchsidesave'), 'A');
  mkdirSync(join(root, `${USER_DIR}.umzug`, 'halb'), { recursive: true });
  const r = prepareUserDir(root);
  check(r.migratedFrom && !existsSync(join(r.dir, 'halb')) && existsSync(join(r.dir, 'saves', 'a.pitchsidesave')), 'halbe Kopie verworfen, sauber neu kopiert');
  rmSync(root, { recursive: true, force: true });
}

// 5) Ordner „Legacy FC“ (Name bis 6.12.2026) und der noch ältere liegen beide da → der jüngere wird kopiert.
{
  const root = fresh();
  mkdirSync(join(root, '1975 A Football Manager', 'saves'), { recursive: true });
  writeFileSync(join(root, '1975 A Football Manager', 'saves', 'a.pitchsidesave'), 'ALT');
  mkdirSync(join(root, 'Legacy FC', 'saves'), { recursive: true });
  writeFileSync(join(root, 'Legacy FC', 'saves', 'a.pitchsidesave'), 'LEGACY');
  const r = prepareUserDir(root);
  check(r.dir === join(root, USER_DIR) && r.migratedFrom === join(root, 'Legacy FC'), 'Umzug aus „Legacy FC“');
  check(readFileSync(join(r.dir, 'saves', 'a.pitchsidesave'), 'utf8') === 'LEGACY', 'jüngster Stand übernommen');
  check(readFileSync(join(root, 'Legacy FC', 'saves', 'a.pitchsidesave'), 'utf8') === 'LEGACY', '„Legacy FC“ bleibt als Sicherung');
  rmSync(root, { recursive: true, force: true });
}

// 6) Ordner „Pitchside“ (Name nur am 6.12.2026) liegt neben „Legacy FC“ → „Pitchside“ wird kopiert.
{
  const root = fresh();
  mkdirSync(join(root, 'Legacy FC', 'saves'), { recursive: true });
  writeFileSync(join(root, 'Legacy FC', 'saves', 'a.pitchsidesave'), 'LEGACY');
  mkdirSync(join(root, 'Pitchside', 'saves'), { recursive: true });
  writeFileSync(join(root, 'Pitchside', 'saves', 'a.pitchsidesave'), 'PITCH');
  const r = prepareUserDir(root);
  check(r.dir === join(root, USER_DIR) && r.migratedFrom === join(root, 'Pitchside'), 'Umzug aus „Pitchside“');
  check(readFileSync(join(r.dir, 'saves', 'a.pitchsidesave'), 'utf8') === 'PITCH', 'Stand aus „Pitchside“ übernommen');
  rmSync(root, { recursive: true, force: true });
}

console.log(fails ? `${fails} Fehler` : 'Benutzerordner-Umzug: alles in Ordnung');
process.exit(fails ? 1 : 0);
