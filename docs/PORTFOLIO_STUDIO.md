# D2A Portfolio studio — original deliverables

## Add a project

1. Sign in at `/admin` (see `docs/ADMIN.md`) and open **Projects**. Local development on localhost opens the developer workspace without signing in.
2. Select **New**, enter a project title and URL, then choose **Save draft**.
3. In **Upload finished work**, choose your final file and select **Upload file**. Uploads are saved to file storage and remain private.
4. Choose **Primary client dashboard**. Optionally upload a real dashboard screenshot and choose it as the portfolio cover.
5. Add the summary, overview, tools, outcome and any context or limitations. Select **Feature on the homepage** if desired.
6. Use **Preview** to inspect the uploaded file.
7. Select **Publish project**. Only published projects with a valid uploaded primary file appear in the client portfolio. Publishing also releases that project's pending attachments.
8. Select **Save draft** to hide the project and all its files again.

Uploading a new file to an already published project keeps that new file private until the next **Publish project** action. Selecting a primary or cover file is saved with the project. Uploaded files survive a page refresh; unsaved text edits require Save draft or Publish project.

## Supported formats

| Format | Client presentation |
| --- | --- |
| HTML / HTM | Original interactive dashboard in an isolated viewer |
| PDF | Original report in the browser PDF viewer, with Open and Download alternatives |
| PNG / JPG / JPEG / WebP | Original image displayed directly; can be a cover image |
| CSV / XLSX / PPTX / PBIX / ZIP | Download attachment; choose HTML/PDF/image as the primary preview |

Any other file type is accepted as a download. Maximum 25 MB per file and 30 files per project. Files are validated by extension and basic content signatures. HTML and CSV exports must use UTF-8.

For HTML, embed the data, styles and images in one exported file. Script CDNs for Plotly, jsDelivr, unpkg, cdnjs and Bokeh are supported. File contents cannot access the surrounding site's storage or administration. Live API requests, local file paths, nested frames and server-side Python code are not supported inside an uploaded dashboard. A Streamlit app or Power BI project should be exported to a client-viewable HTML/PDF/image; its source can be attached separately.

The main portfolio uses the original HTML/PDF file or selected image as its preview. PDF preview availability varies by browser; Open and Download remain available. No sample charts are substituted. No actual deliverables were preloaded on behalf of the owner. Existing stored project records are retained, but need a primary upload before appearing to clients.

## Administration and privacy

- Local development: `pnpm dev` on localhost.
- Hosted access: administrator email/username and password (see `docs/ADMIN.md`).
- Draft and pending-upload requests return 404 to visitors.
- Removing a saved primary or cover is blocked until a replacement is chosen and saved. Other removals require confirmation in the editor.
- Portfolio publication does not change the Site's private audience or connect a domain.

## Data and source

- D1 tables: `portfolio_projects` and `portfolio_assets`; existing inquiry data is retained.
- R2 binding: `BUCKET`; files are served through authorization-aware application endpoints.
- Migrations are under `drizzle/`. Run `pnpm db:setup` after updating a local checkout.
- Main UI: `components/site/admin-portfolio.tsx`, `project-assets-editor.tsx`, `project-deliverable.tsx`.
- File rules: `lib/upload-types.ts`, `lib/portfolio-assets.ts`.
- Backend: `app/api/admin/projects/`, `app/api/admin/assets/`, `app/api/portfolio-assets/`.

## Validation

`pnpm test:backend` runs isolated integration checks against a local D1/R2 worker. Its temporary test projects and files are not uploaded to the hosted website or included in the source package. `pnpm typecheck` and `pnpm build` validate the source. Windows-specific setup wrappers are included; the Windows operating system itself is not available for testing here.
