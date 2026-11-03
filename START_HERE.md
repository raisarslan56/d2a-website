# Run D2A in VS Code

## Windows quick start

1. Extract the ZIP. Open the inner `D2A_VSCode_Source` folder in VS Code. This folder contains `package.json`, `setup.cmd` and `start-dev.cmd`.
2. Select **Terminal → New Terminal**.
3. Run `node --version`. The project requires Node.js 22.13.0 or newer. If necessary, install Node.js LTS and reopen VS Code.
4. Run `.\setup.cmd`. It installs the pinned dependencies, checks the installation and TypeScript, then applies local database migrations. Wait for **Setup completed successfully**.
5. Run `.\start-dev.cmd`. Open the URL printed by the terminal, normally `http://localhost:5173`. Keep the terminal running.

The first download may take several minutes. Request timeout is now ten minutes, with two simultaneous requests and five retries. If the command fails, it stops before database setup or startup and prints a clear message. It does not delete source, project edits, the lockfile or your local database.

If you are using an earlier extracted copy, you can keep your edits and run the recovery command from `docs/WINDOWS_RECOVERY.md` without downloading the source again. Do not overwrite your changed files with this ZIP unless you have saved a copy.

## 1. Install the prerequisites

1. Install Node.js, version 22.13.0 or newer. Use the official Node.js installer and include npm.
2. Install Visual Studio Code.
3. Extract this ZIP to a normal folder, for example `C:\Projects\D2A_VSCode_Source`. Do not run the project from inside the ZIP.
4. In VS Code select **File → Open Folder** and open `D2A_VSCode_Source` itself. You should see `package.json` in the Explorer.
5. Select **Terminal → New Terminal**.

On Windows, Command Prompt is the easiest terminal option. If PowerShell blocks `pnpm.ps1`, use the terminal dropdown to choose **Command Prompt**, or use `pnpm.cmd` instead of `pnpm` in the following commands. No PowerShell policy change is necessary.

## 2. Check Node and install pnpm

Run:

```sh
node --version
npm --version
npm install --global pnpm@11.25.0
pnpm --version
```

The Node version must be at least 22.13.0. Reopen VS Code if you installed Node while it was running.

## 3. Install the project packages

In the folder containing `package.json`:

```sh
pnpm install --frozen-lockfile
```

Wait until the command completes successfully. Internet access is needed for the first installation. Do not run `npm install` as well; the provided lockfile is for pnpm.

## 4. Set up the local backend database

```sh
pnpm db:setup
```

If prompted to apply migrations, confirm. This creates the local inquiry and portfolio tables. The command uses a local SQLite database, does not need a Cloudflare account, and does not touch the deployed website's data. Running it again applies only migrations that have not been applied already.

The database lives under `.wrangler/state`. Keep that folder if you want to retain your local inquiries and portfolio projects.

## 5. Start the website and API

```sh
pnpm dev
```

Open the address shown by the terminal, normally:

http://localhost:5173

The frontend and backend run together. You do not need a second Python or Django server.

Leave this terminal running. Most code edits appear automatically. Restart with **Ctrl+C**, then `pnpm dev`, if you change runtime or build configuration.

## 6. Try the backend

1. Open **Let's talk**.
2. Choose a capability and click **Continue**.
3. Add a project description of at least 30 characters.
4. Continue and enter sample contact details.
5. Tick the storage consent box and save the inquiry.
6. Check the saved reference and download the brief.
7. Open the private inbox link on the saved receipt, or visit `/inquiries`, to view the stored inquiry.

The backend stores records in your local database. It does not send emails. Local records and hosted records are separate.

## Where the code is

| Folder or file | Purpose |
| --- | --- |
| `app/page.tsx` | Homepage |
| `app/services/page.tsx` | Service page |
| `app/work/page.tsx` | Portfolio listing |
| `app/work/[slug]/page.tsx` | Individual project pages |
| `app/about/page.tsx` | Company information and FAQs |
| `app/contact/page.tsx` | Contact page layout |
| `components/site/inquiry-form.tsx` | Interactive form and backend submission |
| `app/api/inquiries/route.ts` | Backend POST endpoint |
| `lib/inquiry.ts` | Input validation rules |
| `db/index.ts` | Database connection |
| `db/schema.ts` | Inquiry and portfolio database tables |
| `drizzle/` | Versioned SQL migrations |
| `app/inquiries/page.tsx` | Inbox that reads saved records |
| `lib/content.ts` | Services, portfolio and process content |
| `components/site/` | Navigation, footer and other shared components |
| `app/globals.css` | Colors, spacing, responsive layout and animations |
| `public/` | Public assets |
| `wrangler.local.jsonc` | Local database configuration |
| `.vscode/` | Suggested extensions and terminal tasks |

## Useful commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start development server and API |
| `pnpm typecheck` | Check TypeScript code |
| `pnpm build` | Build the application |
| `pnpm start` | Preview a completed build locally using Wrangler |
| `pnpm db:generate` | Generate migrations after schema changes |
| `pnpm db:migrate` | Apply pending migrations to the local database |

## Common problems

**`node` or `pnpm` is not recognized:** install the prerequisite and reopen VS Code. Confirm that Node was added to PATH.

**`package.json` cannot be found:** your terminal is in the wrong folder. Open the folder containing that file.

**The inbox or form reports a database error:** stop the development server, run `pnpm db:setup`, and start it again.

**The port is already in use:** stop another running copy, or use `pnpm dev -- --port 5174` and open the printed URL.

**Changes are not visible:** confirm you are editing this extracted folder and visiting the local URL. Refresh the browser or restart the server for configuration changes.

**Installation fails on a slow connection:** retry `pnpm install --frozen-lockfile` after the connection is available. Do not delete the lockfile to fix a network failure.

This package was checked in the available Linux environment. The instructions and helper scripts avoid a Bash requirement for normal local development, but this package has not been tested on a Windows machine.


## Upload original dashboards and reports

After dependency installation, run `pnpm db:setup` to apply all migrations, then `pnpm dev`. Open `/admin`, create a project and select **Save draft**. Choose and upload your final HTML, PDF or image, select the primary deliverable, complete the project description and select **Publish project**. See `docs/PORTFOLIO_STUDIO.md` for the full workflow and supported formats.

New files remain private until the project is published. Client pages display only the original uploaded work; the old example charts are no longer shown. To make the homepage card use an actual dashboard screenshot, upload the image and select it as the cover.

If upgrading an existing folder, back up your manual source edits and merge the updated source. Keep `.wrangler/state` to preserve local projects, inquiries and uploaded files. Then run `pnpm install --frozen-lockfile`, `pnpm db:setup`, and `pnpm dev`. Do not copy another installation's `.wrangler/state` over your own.

The font, logo, Galaxy and icons are local assets. Contact and service icons are in `public/assets/objects`; social brand logos are in `public/assets/brands`. Footer column alignment is in `components/site/brand-details.css`.
