// Baut tests/shoutbench.ts und misst die Wirkung der Zurufe:  node scripts/shoutbench.mjs [spiele]  (YEAR=1995)
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
await esbuild.build({ entryPoints: ['tests/shoutbench.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'test-output/shoutbench.mjs', logLevel: 'error', jsx: 'automatic' });
const r = spawnSync(process.execPath, ['test-output/shoutbench.mjs', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
