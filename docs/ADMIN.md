# D2A admin panel

## Sign in

Open **https://d2a.pro/admin** (or the **Admin** link in the footer). Sign in with the email **info@d2a.pro** or the username **admin**, plus the password. Change the initial password under **Account** after the first sign-in.

- Sessions last 7 days per device (HttpOnly, Secure, SameSite=Lax cookie; only a SHA-256 of the session token is stored).
- Passwords are stored as PBKDF2-SHA256 (100,000 iterations) hashes.
- 8 failed attempts from one IP address or for one account pause sign-in for 15 minutes.
- Changing the password signs out every other device.

## Sections

| Page | What it does |
| --- | --- |
| `/admin` | Live dashboard: KPIs, projects by service, files by type, inquiries over time, requested services, a project gallery with an in-page preview of each deliverable, and the latest inquiries. Refreshes every 15 seconds. |
| `/admin/projects` | **Quick upload** (name, tech stack, problem, results, drag-and-drop files → Publish) plus the detailed editor for every project. |
| `/admin/inquiries` | Every contact-form brief, with its email delivery status. Refreshes every 30 seconds. |
| `/admin/account` | Account details, connected services, password change and a test email button. |

## Uploads

Any file type is accepted, up to 25 MB per file and 30 files per project. Quick upload picks the main file automatically (HTML dashboard → PDF → image → other) and uses an uploaded image as the card picture. The public portfolio shows each project as a live thumbnail with its title underneath. HTML, PDF, PNG, JPG, WebP and GIF preview on the website; every other format (Excel, Word, PowerPoint, CSV, ZIP, PBIX, notebooks, code…) is served only as a download. Files stay private until the project is published.

## Business email

New contact-form briefs are saved to the database first, then emailed to info@d2a.pro through the Hostinger Mail API. The worker needs the `MAIL_API_TOKEN` secret, which the deploy workflow copies from the GitHub repository secret of the same name. Optional variables: `MAIL_NOTIFY_TO` (another recipient) and `MAIL_MAILBOX_ID` (sending mailbox).

## WeChat

The green WeChat button (every public page), the footer and the contact page open a dialog with the WeChat number +86 166 9603 7595, a copy button and an "Open WeChat" link. Change the number in `lib/company.ts`.

## Deployment

`.github/workflows/deploy.yml` installs, typechecks, builds and runs `scripts/smoke-admin.mjs` (an end-to-end test on a local copy) for every push. On `main`, when the `CLOUDFLARE_API_TOKEN` repository secret exists, it applies D1 migrations, deploys the worker and sets `MAIL_API_TOKEN`.

## Galaxy hand control

On laptops and desktops the homepage galaxy has a **✋ Hand control** button (hidden on phones). It asks for camera access and tracks the hand in the browser with Google MediaPipe; video never leaves the device. Open hand moves rotate, pinch + up/down zooms, a fist pauses the orbit (open hand resumes), and two hands apart/together zoom. Code: `public/galaxy/index.html`.
