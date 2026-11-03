# Edit and extend D2A manually

## Change the website content

Edit `lib/content.ts` to update service descriptions, portfolio examples and the delivery process. Add a project object to the `projects` array with a unique `slug`; the portfolio and detail route will use it automatically.

Edit `app/about/page.tsx` for founder information and FAQs. Shared email and LinkedIn links are in `components/site/shared.tsx` and `app/contact/page.tsx`. The form's receipt contact is in `components/site/inquiry-form.tsx`.

Edit the CSS custom properties at the top of `app/globals.css` to change brand colors. The media queries near the end control tablet and mobile layouts. Preserve the reduced-motion rules when changing animations.

## Add a page

For a new page at `/team`, create `app/team/page.tsx`:

```tsx
export default function TeamPage() {
  return (
    <section className="section">
      <div className="container">
        <h1>Our team</h1>
        <p>Add verified team information here.</p>
      </div>
    </section>
  );
}
```

Add its navigation link in the `Nav` component in `components/site/shared.tsx`. The root layout already provides the shared header and footer.

## Add a backend endpoint

The project uses integrated server route handlers. For a new read-only endpoint at `/api/project-status`, create `app/api/project-status/route.ts`:

```ts
export async function GET() {
  return Response.json({ message: 'D2A local backend is running.' });
}
```

While `pnpm dev` is running, open `/api/project-status` on the printed local address. A real feature can then use database queries inside its handler.

For requests that accept input, validate the request body, limit its size, return useful error status codes, and confirm the database write before showing a success message. The inquiry handler and `lib/inquiry.ts` show the current pattern.

## Change the database

1. Edit `db/schema.ts`.
2. Update `lib/inquiry.ts`, the API handler, form and inbox if the field affects them.
3. Run `pnpm db:generate`.
4. Review the new SQL under `drizzle/`.
5. Stop the development server and run `pnpm db:migrate`.
6. Start the server and test the change.

Do not edit a migration that has already been applied. Add a new migration. Local and hosted databases have separate migration histories and data.

## Keep secrets on the server

Never put email-provider keys, database passwords, or API credentials in browser components, the `public` folder, or Git. Configure server secrets through the selected deployment environment and access them only from backend code.

The current form saves inquiries only. To add email notifications, connect an email provider from the server handler after storage succeeds, handle delivery failures separately, and update the success message to match the actual behavior.

## Validate your edits

Run `pnpm typecheck` and `pnpm build`. Then check the affected pages in the browser, including a narrow mobile layout. For backend edits, verify validation failures as well as successful database writes.

## Hosting later

This source currently uses Vinext and Cloudflare Workers, with D1 for hosted storage. It uses familiar React and Next.js App Router conventions but is not an unchanged standard Next.js Node deployment.

For Hostinger or another Node host, review the available Node runtime, replace the build adapter with an appropriate Next.js setup, and migrate the small D1 database access layer to a database supported by that host. A public launch also needs separate administrator authorization for the inquiry inbox and an appropriate contact-data policy.

The extracted copy has no hosted Site project ID or deployment credentials. Running it locally does not modify the existing private Site. Publishing or connecting a domain is a separate action.

## Portfolio uploads update

Use `/admin` to manage original dashboard/report files. The client portfolio no longer reads the starter chart examples. See `docs/PORTFOLIO_STUDIO.md`. Edit footer layout in `components/site/brand-details.css`, contact content in `app/contact/page.tsx`, and shared navigation/footer content in `components/site/shared.tsx`.
