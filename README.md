# D2A — Data to Actions

Private, working company website prototype based on the supplied D2A company portfolio.

## Stack and structure

React 19, TypeScript, Next.js App Router conventions via Vinext, Tailwind CSS 4 and a custom responsive design system. Server route handlers use Zod validation. Drizzle manages a Cloudflare D1 database for inquiries. Lucide provides the interface icons. Motion uses CSS and respects `prefers-reduced-motion`. All graphics are local SVG/CSS; the site has no external font or image dependencies.

- `app/`: home, services, work, project detail, company, contact and private inquiry inbox pages.
- `components/site/`: shared layout, project previews, interactive data visualization, three-step inquiry form.
- `lib/content.ts`: portfolio-grounded content for services, projects and delivery process.
- `lib/inquiry.ts`: server/client validation schema.
- `app/api/inquiries/route.ts`: same-origin POST handler; commits before returning a saved reference.
- `db/`, `drizzle/`: inquiry table and versioned schema migration.
- `app/globals.css`: responsive design and reduced-motion support.

Native page links provide dependable direct navigation and work without a client router. Browser-session storage holds only the in-progress form draft. Completed inquiries live in D1 and appear at `/inquiries`. The receipt can be downloaded as text. The form does not send email, promise a response, or connect to a CRM.

## Development

Use Node >=22.13.0 and pnpm 11.25.0. Install with `node /absolute/path/to/sites-plugin/scripts/install-dependencies.mjs` in the supported Sites environment, or `pnpm install --frozen-lockfile` on a normal machine. Start with `pnpm dev`. The managed preview uses the Sites preview daemon.

The `.openai/hosting.json` identity must be preserved. Sites provisions the logical `DB` binding. To create future schema changes, edit `db/schema.ts`, run `pnpm db:generate`, inspect the SQL and commit it. Never edit an applied migration.

For a fresh local database, build once, then apply the migration:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_calm_micromax.sql
```

## Validation

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit`.
- Production build: supported Sites `scripts/build-site.mjs` helper.
- Browser QA: desktop, 390px and 360px phone layouts, tablet layout; menu, page navigation, filters, project detail, FAQ, field validation, back/edit controls, brief submission, persisted inbox and downloadable receipt.
- Local test data stays in the preview database and is not packaged or deployed.

## Content and privacy

Company identity, services, founder/contact channels and portfolio examples come from `D2A_Data_to_Actions_Company_Portfolio.pdf`. No client endorsements, commercial metrics or registered-company claims are invented. Project mock interfaces are labelled concept visuals.

Keep Sites access owner-private. Do not enable public access, attach a production domain or share the inbox without explicit owner approval. The private prototype relies on Sites access control for its inbox; a future public launch requires separate administrator authorization for inbox access and a reviewed contact-data policy.

## Later hosting

The frontend follows Next.js/React conventions and keeps content separate from presentation. The current server runtime is Cloudflare Workers. For a Node.js host such as Hostinger, replace the Vinext build adapter with Next.js tooling and migrate the small database access layer from D1 to a supported SQL store. Verify the host supports the chosen runtime before migration.


## Admin panel

Sign in at `/admin` with the administrator email or username. The dashboard, project uploads (any file type), inquiries, email notifications to info@d2a.pro, the WeChat button and the GitHub deploy workflow are described in [docs/ADMIN.md](docs/ADMIN.md).

## Brand and portfolio update

See `docs/PORTFOLIO_STUDIO.md` for content publishing, admin access, local development, charts, typography, and Galaxy V3 controls. See `docs/VALIDATION.md` for verification and its limits. 

## Original dashboard uploads

The portfolio now displays the finished files uploaded in `/admin`, rather than generated example charts. Save a draft, upload HTML/PDF/images, choose the primary dashboard and publish. Other supported project files can be attached for download. See [Portfolio studio](docs/PORTFOLIO_STUDIO.md).

After updating the local source, run `pnpm install --frozen-lockfile`, `pnpm db:setup`, then `pnpm dev`. Keep `.wrangler/state` to preserve local data and uploaded files. The source package never includes hosted uploads.
