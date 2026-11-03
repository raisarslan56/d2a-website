# Windows installation recovery

The screenshots show that package installation is unfinished: `next@16.3.4` had downloaded 15.85 MB of 41.73 MB. The missing React, `react/jsx-runtime`, `lucide-react`, Node types and Cloudflare types are consistent with that incomplete install. These packages are already declared in `package.json`; leave `tsconfig.json` and those declarations in place.

## Recover the existing folder while keeping edits

1. Stop the current installer with Ctrl+C. Use only one installer in the project at a time.
2. In VS Code open the inner folder containing `package.json`. Your screenshot shows `F:\D2A_VSCode_Full_Source (1)\D2A_VSCode_Source`.
3. Run the following in PowerShell and wait until it reports successful completion:

```powershell
npx --yes pnpm@11.25.0 install --frozen-lockfile --prod=false --network-concurrency=1 --fetch-timeout=600000
```

Previously downloaded packages can be reused. A warning followed by progress is a retry, not a completed installation. For this pnpm version the timeout must cover an entire package download; ten minutes gives large packages more time. Check free space on C: and F: if writes still fail. Do not disable antivirus or certificate validation.

4. Verify the TypeScript dependencies after successful installation:

```powershell
npx --yes pnpm@11.25.0 run typecheck
```

5. Set up the local database, then start the site. Run separately:

```powershell
npx --yes pnpm@11.25.0 run db:setup
```

```powershell
npx --yes pnpm@11.25.0 run dev
```

6. Open the URL printed by the development server, normally `http://localhost:5173`.
7. If VS Code still shows old errors but typecheck passed, use Ctrl+Shift+P → **TypeScript: Select TypeScript Version** → **Use Workspace Version**, then **TypeScript: Restart TS Server**.

## Windows ERR_UNSUPPORTED_ESM_URL_SCHEME fix

If database setup reports `Received protocol f:`, open `scripts/local-db.mjs`. Replace:

```js
'--import', path.join(projectRoot, 'scripts/sites-env.mjs'),
```

with:

```js
'--import', new URL('./sites-env.mjs', import.meta.url).href,
```

Save the file, then rerun `npx --yes pnpm@11.25.0 run db:setup`. The Node ESM loader requires a URL for an absolute Windows import path. This uses the current script URL, so spaces and drive letters are handled automatically. The updated ZIP already includes this correction. No dependency reinstall is required for this correction.

## Updated ZIP helpers

- `.\setup.cmd`: installs packages with slower-network defaults, checks dependencies and types, and sets up the database.
- `.\start-dev.cmd`: checks dependencies, then starts the development server.
- `npx --yes pnpm@11.25.0 run doctor`: verifies the Node version and required installed files.

These Windows wrappers have been reviewed in Linux; Windows execution itself has not been tested here. The underlying dependency install, dependency check, TypeScript check, migrations and application build are verified in the available environment.

## If the download still fails

Keep the full final error block after retries. Share that output with the results of `node --version` and `npx --yes pnpm@11.25.0 --version`. This distinguishes a slow connection from disk, permission, proxy or registry failures. The numeric warning alone does not prove the cause.

## Connect a domain after local verification

A domain needs an internet-hosted deployment. The existing private Sites deployment can be the hosting destination. Confirm the exact hostname, the DNS provider and the desired audience before making changes. Domain attachment and public website access are separate settings; the current site stays private until a public access change is explicitly authorized. Use the actual records returned by the hosting provider, then verify DNS and HTTPS. Preserve existing email MX and TXT records for `@d2a.pro` email.

If you choose another host, this app needs a compatible Cloudflare Worker runtime and its D1 database, or a deliberate backend adaptation. Uploading the source folder to static-only hosting will not run its database APIs.
