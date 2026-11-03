import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const wrangler = path.join(projectRoot, 'node_modules/wrangler/bin/wrangler.js');
if (!existsSync(wrangler)) {
  console.error('Dependencies are missing. Run pnpm install --frozen-lockfile first.');
  process.exit(1);
}
// Local SQLite only. This command never logs in or changes the hosted database.
const result = spawnSync(process.execPath, [
  '--import', new URL('./sites-env.mjs', import.meta.url).href,
  wrangler, 'd1', 'migrations', 'apply', 'DB', '--local',
  '--config', path.join(projectRoot, 'wrangler.local.jsonc'),
  '--persist-to', path.join(projectRoot, '.wrangler/state'),
], { cwd: projectRoot, stdio: 'inherit' });
if (result.error) { console.error(result.error.message); process.exit(1); }
process.exit(result.status ?? 1);
