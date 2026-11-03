import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`Node.js ${process.versions.node} is too old. This project requires Node.js 22.13.0 or newer. Install a supported Node.js LTS release, then reopen VS Code.`);
  process.exit(1);
}
if (process.argv.includes('--runtime-only')) {
  console.log(`Node.js ${process.versions.node} is compatible.`);
} else {
  const require = createRequire(new URL('../package.json', import.meta.url));
  const modules = [
    'react', 'react/jsx-runtime', 'react-dom/client', 'next/link',
    'lucide-react', 'typescript', '@types/node/package.json',
    '@types/react/package.json', '@cloudflare/workers-types/package.json',
    'wrangler/package.json', 'drizzle-orm', 'zod',
    '@fontsource/poppins/latin-400.css',
  ];
  const missing = modules.filter(name => {
    try { require.resolve(name); return false; } catch { return true; }
  });
  for (const file of ['vinext/dist/cli.js', 'wrangler/bin/wrangler.js', 'typescript/lib/tsserver.js']) {
    if (!existsSync(new URL(`../node_modules/${file}`, import.meta.url))) missing.push(file);
  }
  if (missing.length) {
    console.error('The dependency installation is missing or incomplete:');
    for (const name of missing) console.error(`  - ${name}`);
    console.error('\nOn Windows, run .\\setup.cmd from this project folder.');
    console.error('Or run: npx --yes pnpm@11.25.0 install --frozen-lockfile --prod=false --network-concurrency=2 --fetch-timeout=600000');
    console.error('Wait for successful completion before starting the site.');
    process.exit(1);
  }
  console.log(`Dependency check passed (Node.js ${process.versions.node}).`);
}
